'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Coins,
  ExternalLink,
  Loader2,
  Power,
  RefreshCw,
  SearchX,
  ShieldCheck,
  Users,
  Zap,
} from 'lucide-react';
import {
  Plan,
  Subscription,
  billingProgress,
  formatPeriod,
  formatUnits,
} from '@stanza/sdk';
import {
  api,
  planFromRecord,
  shortAddress,
  subscriptionFromRecord,
} from '@/lib/api';
import { APPROVAL_CYCLES, ALLOWANCE_LEDGER_WINDOW, CONFIG } from '@/lib/config';
import { getStanzaClient, submitSignedTransaction } from '@/lib/stellar';
import { useFreighter } from '@/hooks/useFreighter';
import StatusBadge from '@/components/StatusBadge';
import CopyButton from '@/components/CopyButton';
import { Skeleton } from '@/components/Skeleton';

export default function PlanDetailPage() {
  const params = useParams();
  const router = useRouter();
  const planId = params?.id as string;

  const { isConnected, address, connect, signTx } = useFreighter();

  const [plan, setPlan] = useState<Plan | null>(null);
  const [subs, setSubs] = useState<Subscription[]>([]);
  const [allowance, setAllowance] = useState<bigint>(0n);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));

  useEffect(() => {
    const timer = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 1000);
    return () => clearInterval(timer);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const client = getStanzaClient();

      let loadedPlan: Plan | null = null;
      const cachedPlan = await api.plan(planId);
      if (cachedPlan?.plan) loadedPlan = planFromRecord(cachedPlan.plan);
      if (!loadedPlan) loadedPlan = await client.getPlan(BigInt(planId));
      setPlan(loadedPlan);

      let loadedSubs: Subscription[] = [];
      const cachedSubs = await api.subscriptionsByPlan(planId);
      if (cachedSubs?.subscriptions.length) {
        loadedSubs = cachedSubs.subscriptions.map(subscriptionFromRecord);
      } else {
        const ids = await client.subsOfPlan(BigInt(planId));
        for (const id of ids) {
          try {
            loadedSubs.push(await client.getSubscription(id));
          } catch {
            // skip unreadable ids
          }
        }
      }
      setSubs(loadedSubs);

      if (address) {
        try {
          setAllowance(
            await client.allowance(loadedPlan.token, address, CONFIG.contractId),
          );
        } catch {
          setAllowance(0n);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load this plan');
    } finally {
      setLoading(false);
    }
  }, [planId, address]);

  useEffect(() => {
    void load();
  }, [load]);

  const subscribe = async () => {
    if (!plan) return;
    if (!isConnected || !address) {
      await connect();
      return;
    }

    setBusy('subscribe');
    setNotice(null);
    setError(null);
    try {
      const client = getStanzaClient();
      const latest = await client.server.getLatestLedger();

      // Step 1: grant a capped allowance to the Stanza contract.
      const approveTx = await client.approveAllowanceTx({
        token: plan.token,
        owner: address,
        spender: CONFIG.contractId,
        amount: plan.amount * BigInt(APPROVAL_CYCLES),
        expirationLedger: latest.sequence + ALLOWANCE_LEDGER_WINDOW,
      });
      const signedApprove = await signTx(approveTx.toXDR());
      await submitSignedTransaction(signedApprove);

      // Step 2: enrol. The contract records the schedule; no funds move yet.
      const subscribeTx = await client.subscribeTx({
        subscriber: address,
        planId: plan.id,
      });
      const signedSubscribe = await signTx(subscribeTx.toXDR());
      await submitSignedTransaction(signedSubscribe);

      const ids = await client.subsOf(address);
      const newSub = ids[ids.length - 1];
      if (newSub !== undefined) {
        router.push(`/subscriptions/${newSub.toString()}`);
        return;
      }
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Subscribe failed');
    } finally {
      setBusy(null);
    }
  };

  const togglePlan = async () => {
    if (!plan || !address) return;
    setBusy('plan');
    setError(null);
    try {
      const client = getStanzaClient();
      const tx = await client.setPlanActiveTx({
        planId: plan.id,
        merchant: address,
        active: !plan.active,
      });
      const signed = await signTx(tx.toXDR());
      await submitSignedTransaction(signed);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update the plan');
    } finally {
      setBusy(null);
    }
  };

  const charge = async (sub: Subscription) => {
    if (!address) {
      await connect();
      return;
    }
    setBusy(`charge-${sub.id.toString()}`);
    setError(null);
    setNotice(null);
    try {
      const client = getStanzaClient();
      const tx = await client.chargeTx({ subscriptionId: sub.id }, address);
      const signed = await signTx(tx.toXDR());
      const result = await submitSignedTransaction(signed);
      setNotice(`Cycle settled · ${result.hash.slice(0, 8)}…`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Charge failed');
    } finally {
      setBusy(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading plan">
        <div className="flex items-center justify-between">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-8 w-24 rounded-full" />
        </div>
        <div className="glass-panel space-y-5 rounded-[32px] p-6 sm:p-8">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-3 w-44" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-16 rounded-2xl" />
            ))}
          </div>
        </div>
        <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
          <Skeleton className="h-72 rounded-[26px]" />
          <Skeleton className="h-72 rounded-[26px]" />
        </div>
      </div>
    );
  }

  if (!plan) {
    return (
      <div className="glass-panel scale-in mx-auto max-w-lg rounded-[28px] p-8 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-300/20 bg-rose-300/10 text-rose-300">
          <SearchX className="h-6 w-6" />
        </div>
        <h1 className="text-lg font-bold text-white">Plan not found</h1>
        <p className="mt-2 text-xs text-slate-400">
          {error ?? `Plan #${planId} is not readable on this network.`}
        </p>
        <Link href="/" className="btn-secondary mt-6 px-4 py-2.5 text-xs">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to dashboard
        </Link>
      </div>
    );
  }

  const isMerchant = address === plan.merchant;
  const approvedCycles = plan.amount > 0n ? allowance / plan.amount : 0n;
  const isXlm = plan.token === CONFIG.defaultToken;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-400 transition-colors hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" /> Dashboard
        </Link>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="btn-secondary px-3.5 py-2 text-[11px]"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      <section className="glass-panel reveal relative overflow-hidden rounded-[32px] p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-cyan-400/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 left-1/4 h-56 w-56 rounded-full bg-emerald-400/[0.06] blur-3xl" />

        <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="eyebrow">Plan #{plan.id.toString()}</span>
            <h1 className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-white">
              <span className="font-mono-numeric text-4xl font-extrabold tracking-tightest sm:text-5xl">
                {formatUnits(plan.amount, CONFIG.decimals)}
              </span>
              <span className="text-base font-semibold text-stellar-cyan">
                / {formatPeriod(plan.period)}
              </span>
            </h1>
            <p className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <Coins className="h-3.5 w-3.5 text-stellar-emerald" /> Merchant{' '}
              <span className="font-mono text-slate-200">{shortAddress(plan.merchant)}</span>
              {isMerchant && (
                <span className="rounded-full border border-cyan-300/30 bg-cyan-300/10 px-2 py-0.5 text-[10px] font-bold text-cyan-200">
                  you
                </span>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={
                plan.active
                  ? 'inline-flex items-center gap-1.5 rounded-full border border-emerald-300/25 bg-emerald-300/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-emerald-200'
                  : 'inline-flex items-center gap-1.5 rounded-full border border-slate-500/30 bg-slate-500/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400'
              }
            >
              <span
                className={
                  plan.active
                    ? 'h-1.5 w-1.5 rounded-full bg-emerald-300 pulse-dot'
                    : 'h-1.5 w-1.5 rounded-full bg-slate-500'
                }
              />
              {plan.active ? 'Accepting subscribers' : 'Retired'}
            </span>
            <CopyButton value={`/plans/${plan.id.toString()}`} label="Copy link" />
          </div>
        </div>

        <div className="relative z-10 mt-6 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
          <Stat label="Trial" value={Number(plan.trialPeriod) ? formatPeriod(plan.trialPeriod) : 'None'} />
          <Stat
            label="Cycle cap"
            value={plan.maxCycles === 0 ? 'Open-ended' : `${plan.maxCycles} cycles`}
          />
          <Stat label="Subscribers" value={String(subs.length)} />
          <Stat label="Token" value={isXlm ? 'XLM (SAC)' : shortAddress(plan.token)} />
        </div>
      </section>

      {error && (
        <div className="alert alert-error fade-in" role="alert">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div className="alert alert-success fade-in" role="status">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> <span>{notice}</span>
        </div>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[1.35fr_1fr]">
        <section className="glass-panel reveal space-y-4 rounded-[26px] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-bold text-white">
              <Users className="h-4 w-4 text-stellar-cyan" /> Subscribers
              <span className="rounded-full border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 font-mono text-[10px] text-slate-300">
                {subs.length}
              </span>
            </h2>
            <span className="text-[10px] text-slate-500">
              the contract clock decides what is due
            </span>
          </div>

          {subs.length === 0 ? (
            <div className="surface-inset flex flex-col items-center rounded-2xl border-dashed px-6 py-10 text-center">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl border border-white/[0.08] bg-white/[0.03] text-slate-400">
                <Users className="h-5 w-5" />
              </div>
              <p className="text-xs font-semibold text-slate-200">No subscribers yet</p>
              <p className="mt-1 max-w-xs text-[11px] leading-relaxed text-slate-500">
                Share this plan so someone can approve an allowance and enrol.
              </p>
              <div className="mt-4">
                <CopyButton value={`/plans/${plan.id.toString()}`} label="Copy share link" />
              </div>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {subs.map((sub, index) => {
                const progress = billingProgress(plan, sub, now);
                const isBusy = busy === `charge-${sub.id.toString()}`;
                return (
                  <li
                    key={sub.id.toString()}
                    className="surface-inset reveal rounded-2xl p-3.5 transition-colors duration-200 hover:border-white/[0.18]"
                    style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/subscriptions/${sub.id.toString()}`}
                            className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-slate-200 transition-colors hover:text-stellar-cyan"
                          >
                            #{sub.id.toString()} · {shortAddress(sub.subscriber)}
                          </Link>
                          <StatusBadge status={sub.status} />
                        </div>
                        <div className="mt-2 flex items-center gap-3">
                          <div className="h-1 w-24 overflow-hidden rounded-full bg-white/[0.07] sm:w-36">
                            <div
                              className="progress-fill h-full rounded-full bg-gradient-to-r from-stellar-cyan to-stellar-emerald"
                              style={{ width: `${Math.round(progress.cycleProgress * 100)}%` }}
                            />
                          </div>
                          <span className="text-[10px] text-slate-500">
                            {sub.cyclesCharged} cycles ·{' '}
                            {formatUnits(sub.totalPaid, CONFIG.decimals)} settled
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void charge(sub)}
                        disabled={progress.dueCycles === 0 || isBusy}
                        className={
                          progress.dueCycles > 0
                            ? 'btn-primary px-3.5 py-2 text-[11px]'
                            : 'btn-secondary cursor-not-allowed px-3.5 py-2 text-[11px] text-slate-500 opacity-60'
                        }
                      >
                        {isBusy ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Zap className="h-3 w-3" />
                        )}
                        {progress.dueCycles > 0
                          ? `Charge ${progress.dueCycles} due`
                          : 'Not due'}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <aside className="reveal space-y-5" style={{ animationDelay: '80ms' }}>
          <section className="glass-panel space-y-4 rounded-[26px] p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-sm font-bold text-white">
              <ShieldCheck className="h-4 w-4 text-stellar-cyan" /> Subscribe
            </h2>
            <p className="text-xs leading-relaxed text-slate-400">
              You approve {APPROVAL_CYCLES} cycles of allowance to the Stanza contract.
              It can only pull one cycle per charge, and you can cancel or revoke at
              any time.
            </p>

            <div className="surface-inset space-y-2.5 rounded-2xl p-4 text-[11px]">
              <div className="flex justify-between gap-3">
                <span className="text-slate-400">Cycle price</span>
                <span className="font-mono text-slate-200">
                  {formatUnits(plan.amount, CONFIG.decimals)} {isXlm ? 'XLM' : ''}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-400">Allowance</span>
                <span className="font-mono text-slate-200">
                  {formatUnits(allowance, CONFIG.decimals)} ({approvedCycles.toString()} cycles)
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-400">First charge</span>
                <span className="font-mono text-slate-200">
                  {Number(plan.trialPeriod) > 0
                    ? `after ${formatPeriod(plan.trialPeriod)} trial`
                    : 'immediately'}
                </span>
              </div>
            </div>

            {isMerchant ? (
              <button
                type="button"
                onClick={() => void togglePlan()}
                disabled={busy === 'plan'}
                className={plan.active ? 'btn-danger w-full py-3 text-xs' : 'btn-primary w-full py-3 text-xs'}
              >
                {busy === 'plan' ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Power className="h-4 w-4" />
                )}
                {plan.active ? 'Retire this plan' : 'Re-enable this plan'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void subscribe()}
                disabled={!plan.active || busy === 'subscribe'}
                className="btn-primary w-full py-3 text-xs"
              >
                {busy === 'subscribe' ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Zap className="h-4 w-4" />
                )}
                {plan.active ? 'Approve & subscribe' : 'Plan retired'}
              </button>
            )}

            {!isConnected && (
              <p className="text-center text-[11px] text-slate-500">
                Connect Freighter to continue.
              </p>
            )}
            {isMerchant && (
              <p className="text-center text-[11px] text-slate-500">
                You publish this plan. Retiring it stops new charges but never edits
                existing subscriptions.
              </p>
            )}
          </section>

          <section className="glass-panel space-y-3 rounded-[26px] p-5 text-[11px] leading-relaxed text-slate-400 sm:p-6">
            <h3 className="text-xs font-bold text-white">Verify independently</h3>
            <a
              href={`${CONFIG.explorerBase}/contract/${CONFIG.contractId}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 font-semibold text-stellar-cyan transition-colors hover:text-cyan-100"
            >
              Contract on Stellar.Expert <ExternalLink className="h-3 w-3" />
            </a>
            <p>
              Plan state is stored in the contract&apos;s persistent storage, not in a
              database. Retiring a plan never edits existing subscriptions.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="surface-inset rounded-2xl p-3.5">
      <span className="eyebrow text-[9px]">{label}</span>
      <span className="mt-1 block truncate text-xs font-semibold text-slate-200">
        {value}
      </span>
    </div>
  );
}

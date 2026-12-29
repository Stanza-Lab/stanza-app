'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  CircleSlash,
  ExternalLink,
  History,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  SearchX,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import {
  Plan,
  Subscription,
  billingProgress,
  formatCountdown,
  formatPeriod,
  formatUnits,
} from '@stanza/sdk';
import {
  ChargeRecord,
  EventRecord,
  api,
  planFromRecord,
  shortAddress,
  subscriptionFromRecord,
} from '@/lib/api';
import { APPROVAL_CYCLES, ALLOWANCE_LEDGER_WINDOW, CONFIG } from '@/lib/config';
import {
  explorerTx,
  getStanzaClient,
  submitSignedTransaction,
} from '@/lib/stellar';
import { useFreighter } from '@/hooks/useFreighter';
import StatusBadge from '@/components/StatusBadge';
import ProgressRing from '@/components/ProgressRing';
import { Skeleton } from '@/components/Skeleton';

export default function SubscriptionDetailPage() {
  const params = useParams();
  const subId = params?.id as string;

  const { isConnected, address, connect, signTx } = useFreighter();

  const [sub, setSub] = useState<Subscription | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [charges, setCharges] = useState<ChargeRecord[]>([]);
  const [allowance, setAllowance] = useState<bigint>(0n);
  const [now, setNow] = useState(Math.floor(Date.now() / 1000));

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const client = getStanzaClient();

      let loadedSub: Subscription | null = null;
      const cached = await api.subscription(subId);
      if (cached?.subscription) loadedSub = subscriptionFromRecord(cached.subscription);
      if (!loadedSub) loadedSub = await client.getSubscription(BigInt(subId));
      setSub(loadedSub);

      let loadedPlan: Plan | null = null;
      const cachedPlan = await api.plan(loadedSub.planId.toString());
      if (cachedPlan?.plan) loadedPlan = planFromRecord(cachedPlan.plan);
      if (!loadedPlan) loadedPlan = await client.getPlan(loadedSub.planId);
      setPlan(loadedPlan);

      if (address) {
        try {
          setAllowance(
            await client.allowance(loadedPlan.token, address, CONFIG.contractId),
          );
        } catch {
          setAllowance(0n);
        }
      }

      const cachedEvents = await api.events(subId);
      setEvents(cachedEvents?.events ?? []);
      const cachedCharges = await api.charges(subId);
      setCharges(cachedCharges?.charges ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load this subscription');
    } finally {
      setLoading(false);
    }
  }, [subId, address]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 1000);
    return () => clearInterval(timer);
  }, []);

  const progress = useMemo(
    () =>
      plan && sub
        ? billingProgress(plan, sub, now)
        : { dueCycles: 0, cycleProgress: 0, secondsUntilNext: 0, cyclesRemaining: null },
    [plan, sub, now],
  );

  const runAction = async (
    label: string,
    build: () => Promise<{ toXDR(): string }>,
    successMessage: string,
  ) => {
    if (!isConnected || !address) {
      await connect();
      return;
    }
    setBusy(label);
    setError(null);
    setNotice(null);
    try {
      const tx = await build();
      const signed = await signTx(tx.toXDR());
      const result = await submitSignedTransaction(signed);
      setNotice(`${successMessage} · ${result.hash.slice(0, 8)}…`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setBusy(null);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl space-y-6" aria-busy="true" aria-label="Loading subscription">
        <div className="flex items-center justify-between">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-8 w-24 rounded-full" />
        </div>
        <div className="glass-panel space-y-5 rounded-[32px] p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-6">
            <div className="space-y-3">
              <Skeleton className="h-3 w-36" />
              <Skeleton className="h-10 w-56" />
              <Skeleton className="h-3 w-44" />
            </div>
            <Skeleton className="h-32 w-32 rounded-full" />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-16 rounded-2xl" />
            ))}
          </div>
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-72 rounded-[26px]" />
          <Skeleton className="h-72 rounded-[26px]" />
        </div>
      </div>
    );
  }

  if (!sub || !plan) {
    return (
      <div className="glass-panel scale-in mx-auto max-w-lg rounded-[28px] p-8 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-300/20 bg-rose-300/10 text-rose-300">
          <SearchX className="h-6 w-6" />
        </div>
        <h1 className="text-lg font-bold text-white">Subscription not found</h1>
        <p className="mt-2 text-xs text-slate-400">
          {error ?? `Subscription #${subId} is not readable on this network.`}
        </p>
        <Link href="/" className="btn-secondary mt-6 px-4 py-2.5 text-xs">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to dashboard
        </Link>
      </div>
    );
  }

  const isSubscriber = address === sub.subscriber;
  const isMerchant = address === plan.merchant;
  const client = getStanzaClient();
  const approvedCycles = plan.amount > 0n ? allowance / plan.amount : 0n;
  const lifetime = plan.maxCycles === 0 ? null : plan.amount * BigInt(plan.maxCycles);
  const isXlm = plan.token === CONFIG.defaultToken;
  const terminal = sub.status === 'canceled' || sub.status === 'completed';
  const paused = sub.status === 'paused';
  const dueNow = !terminal && !paused && progress.dueCycles > 0;
  const allowancePct = Math.min(100, Math.round((Number(approvedCycles) / APPROVAL_CYCLES) * 100));

  return (
    <div className="mx-auto max-w-5xl space-y-6">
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

        <div className="relative z-10 flex flex-col items-start justify-between gap-7 md:flex-row md:items-center">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="eyebrow">Subscription #{sub.id.toString()}</span>
              <span className="text-slate-700">·</span>
              <Link
                href={`/plans/${plan.id.toString()}`}
                className="text-[10px] font-bold uppercase tracking-[0.16em] text-stellar-cyan transition-colors hover:text-cyan-100"
              >
                Plan #{plan.id.toString()}
              </Link>
            </div>

            <h1 className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-white">
              <span className="font-mono-numeric text-4xl font-extrabold tracking-tightest sm:text-5xl">
                {formatUnits(plan.amount, CONFIG.decimals)}
              </span>
              <span className="text-sm font-semibold text-stellar-cyan sm:text-base">
                every {formatPeriod(plan.period)}
              </span>
            </h1>

            <p className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span className="font-mono text-slate-200">{shortAddress(sub.subscriber)}</span>
              <span className="text-slate-600">→</span>
              <span className="font-mono text-slate-200">{shortAddress(plan.merchant)}</span>
              {isSubscriber && (
                <span className="rounded-full border border-cyan-300/30 bg-cyan-300/10 px-2 py-0.5 text-[10px] font-bold text-cyan-200">
                  you
                </span>
              )}
              {isMerchant && (
                <span className="rounded-full border border-emerald-300/30 bg-emerald-300/10 px-2 py-0.5 text-[10px] font-bold text-emerald-200">
                  merchant
                </span>
              )}
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <StatusBadge status={sub.status} />
              <span
                className={
                  dueNow
                    ? 'inline-flex items-center gap-1.5 rounded-full border border-amber-300/25 bg-amber-300/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-amber-200'
                    : 'inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-[10px] font-semibold text-slate-300'
                }
              >
                {terminal
                  ? 'No further charges'
                  : paused
                    ? 'Paused by subscriber'
                    : dueNow
                      ? `${progress.dueCycles} cycle${progress.dueCycles > 1 ? 's' : ''} due`
                      : `Next in ${formatCountdown(progress.secondsUntilNext)}`}
              </span>
            </div>
          </div>

          <div className="mx-auto shrink-0 md:mx-0">
            <ProgressRing
              value={progress.cycleProgress}
              size={136}
              stroke={10}
              tone={terminal ? 'muted' : dueNow ? 'amber' : paused ? 'muted' : 'mint'}
              caption={terminal ? 'closed' : paused ? 'paused' : dueNow ? 'due now' : 'next charge'}
              label={
                terminal ? (
                  <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-300">
                    {sub.status}
                  </span>
                ) : paused ? (
                  <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-amber-200">
                    Paused
                  </span>
                ) : dueNow ? (
                  <span className="font-mono-numeric text-2xl font-extrabold leading-none text-amber-200">
                    {progress.dueCycles}
                  </span>
                ) : (
                  <span className="font-mono-numeric text-[15px] font-extrabold leading-tight text-white">
                    {formatCountdown(progress.secondsUntilNext)}
                  </span>
                )
              }
            />
          </div>
        </div>

        <div className="relative z-10 mt-7 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
          <Stat
            label="Paid to date"
            value={`${formatUnits(sub.totalPaid, CONFIG.decimals)}${isXlm ? ' XLM' : ''}`}
          />
          <Stat
            label="Next charge"
            value={
              terminal
                ? 'None'
                : paused
                  ? 'Paused'
                  : new Date(Number(sub.nextChargeAt) * 1000).toLocaleDateString()
            }
          />
          <Stat
            label="Remaining"
            value={
              progress.cyclesRemaining === null
                ? 'Open-ended'
                : `${progress.cyclesRemaining} cycles`
            }
          />
          <Stat
            label="Lifetime cap"
            value={
              lifetime === null
                ? 'None'
                : `${formatUnits(lifetime, CONFIG.decimals)}${isXlm ? ' XLM' : ''}`
            }
          />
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

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <section className="glass-panel reveal space-y-4 rounded-[26px] p-5 sm:p-6">
          <h2 className="flex items-center gap-2 text-sm font-bold text-white">
            <CalendarClock className="h-4 w-4 text-stellar-cyan" /> Billing
          </h2>
          <div className="surface-inset space-y-2.5 rounded-2xl p-4 text-[11px]">
            <Row label="Started" value={new Date(Number(sub.startedAt) * 1000).toLocaleString()} />
            <Row
              label="Next billable"
              value={new Date(Number(sub.nextChargeAt) * 1000).toLocaleString()}
            />
            <Row label="Cycles charged" value={String(sub.cyclesCharged)} />
            <Row
              label="Allowance left"
              value={`${formatUnits(allowance, CONFIG.decimals)} (${approvedCycles.toString()} cycles)`}
            />
            <Row
              label="First cycle"
              value={
                Number(plan.trialPeriod)
                  ? `after ${formatPeriod(plan.trialPeriod)} trial`
                  : 'on subscribe'
              }
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                void runAction(
                  'charge',
                  () => client.chargeTx({ subscriptionId: sub.id }, address ?? sub.subscriber),
                  'Cycle settled',
                )
              }
              disabled={progress.dueCycles === 0 || busy !== null}
              className="btn-primary min-w-[9rem] flex-1 py-2.5 text-[11px]"
            >
              {busy === 'charge' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Zap className="h-3.5 w-3.5" />
              )}
              {progress.dueCycles > 0 ? 'Charge now' : 'Nothing due'}
            </button>

            {isSubscriber && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    void runAction(
                      sub.status === 'paused' ? 'resume' : 'pause',
                      () =>
                        sub.status === 'paused'
                          ? client.resumeTx({ subscriptionId: sub.id, subscriber: sub.subscriber })
                          : client.pauseTx({ subscriptionId: sub.id, subscriber: sub.subscriber }),
                      sub.status === 'paused' ? 'Resumed' : 'Paused',
                    )
                  }
                  disabled={busy !== null || (sub.status !== 'active' && sub.status !== 'paused')}
                  className="btn-secondary flex-1 py-2.5 text-[11px]"
                >
                  {busy === 'pause' || busy === 'resume' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : sub.status === 'paused' ? (
                    <Play className="h-3.5 w-3.5" />
                  ) : (
                    <Pause className="h-3.5 w-3.5" />
                  )}
                  {sub.status === 'paused' ? 'Resume' : 'Pause'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmCancel(true)}
                  disabled={busy !== null || terminal}
                  className="btn-danger flex-1 py-2.5 text-[11px]"
                >
                  {busy === 'cancel' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <CircleSlash className="h-3.5 w-3.5" />
                  )}
                  Cancel
                </button>
              </>
            )}
          </div>

          {confirmCancel && isSubscriber && !terminal && (
            <div className="alert alert-error fade-in flex-col items-stretch gap-3" role="alert">
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Cancel this subscription? Future charges stop immediately. This cannot be
                  undone.
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmCancel(false);
                    void runAction(
                      'cancel',
                      () => client.cancelTx({ subscriptionId: sub.id, subscriber: sub.subscriber }),
                      'Subscription canceled',
                    );
                  }}
                  disabled={busy !== null}
                  className="btn-danger flex-1 py-2 text-[11px]"
                >
                  {busy === 'cancel' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <CircleSlash className="h-3.5 w-3.5" />
                  )}
                  Yes, cancel
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmCancel(false)}
                  disabled={busy !== null}
                  className="btn-secondary flex-1 py-2 text-[11px]"
                >
                  Keep subscription
                </button>
              </div>
            </div>
          )}

          {!isConnected && (
            <p className="text-[11px] text-slate-500">
              Connect Freighter to manage this subscription.
            </p>
          )}
        </section>

        <section className="glass-panel reveal space-y-4 rounded-[26px] p-5 sm:p-6" style={{ animationDelay: '80ms' }}>
          <h2 className="flex items-center gap-2 text-sm font-bold text-white">
            <ShieldCheck className="h-4 w-4 text-stellar-cyan" /> Allowance
          </h2>
          <p className="text-xs leading-relaxed text-slate-400">
            The contract can only pull one cycle per charge, up to the allowance you
            approved. Funds stay in your wallet until a charge happens.
          </p>

          <div className="surface-inset space-y-3 rounded-2xl p-4 text-[11px]">
            <div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-400">Approved</span>
                <span className="font-mono text-slate-200">
                  {formatUnits(allowance, CONFIG.decimals)} {isXlm ? 'XLM' : ''}
                </span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
                <div
                  className="progress-fill h-full rounded-full bg-gradient-to-r from-stellar-cyan to-stellar-emerald"
                  style={{ width: `${allowancePct}%` }}
                />
              </div>
              <span className="mt-1.5 block text-[10px] text-slate-500">
                {approvedCycles.toString()} cycle{approvedCycles === 1n ? '' : 's'} covered
                of {APPROVAL_CYCLES}-cycle top-up
              </span>
            </div>
            <div className="flex justify-between gap-3 border-t border-white/[0.06] pt-2.5">
              <span className="text-slate-400">Price per cycle</span>
              <span className="font-mono text-slate-200">
                {formatUnits(plan.amount, CONFIG.decimals)} {isXlm ? 'XLM' : ''}
              </span>
            </div>
          </div>

          {isSubscriber ? (
            <button
              type="button"
              onClick={() =>
                void runAction(
                  'approve',
                  async () => {
                    const latest = await client.server.getLatestLedger();
                    return client.approveAllowanceTx({
                      token: plan.token,
                      owner: sub.subscriber,
                      spender: CONFIG.contractId,
                      amount: plan.amount * BigInt(APPROVAL_CYCLES),
                      expirationLedger: latest.sequence + ALLOWANCE_LEDGER_WINDOW,
                    });
                  },
                  'Allowance updated',
                )
              }
              disabled={busy !== null || sub.status !== 'active'}
              className="btn-primary w-full py-3 text-xs"
            >
              {busy === 'approve' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ShieldCheck className="h-4 w-4" />
              )}
              Approve {APPROVAL_CYCLES} more cycles
            </button>
          ) : (
            <p className="text-[11px] text-slate-500">
              Only the subscriber can change the allowance.
            </p>
          )}
        </section>
      </div>

      <section className="glass-panel reveal space-y-4 rounded-[26px] p-5 sm:p-6" style={{ animationDelay: '140ms' }}>
        <h2 className="flex items-center gap-2 text-sm font-bold text-white">
          <History className="h-4 w-4 text-stellar-cyan" /> Settlement history
        </h2>

        {charges.length === 0 && events.length === 0 ? (
          <div className="surface-inset flex flex-col items-center rounded-2xl border-dashed px-6 py-9 text-center">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl border border-white/[0.08] bg-white/[0.03] text-slate-400">
              <History className="h-5 w-5" />
            </div>
            <p className="text-xs font-semibold text-slate-200">No charges yet</p>
            <p className="mt-1 max-w-sm text-[11px] leading-relaxed text-slate-500">
              Each settlement emits a <span className="font-mono text-slate-400">charged</span>{' '}
              event with the amount, cycle number, and next due timestamp.
            </p>
          </div>
        ) : (
          <ol className="relative space-y-2.5">
            {charges.map((charge, index) => (
              <li
                key={`charge-${charge.id}`}
                className="reveal relative pl-6"
                style={{ animationDelay: `${Math.min(index, 8) * 50}ms` }}
              >
                <span className="absolute left-0 top-4 flex h-3.5 w-3.5 items-center justify-center rounded-full border border-emerald-300/40 bg-stellar-dark">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                </span>
                {index < charges.length - 1 && (
                  <span className="absolute left-[6px] top-6 h-[calc(100%-0.5rem)] w-px bg-white/[0.07]" />
                )}
                <div className="surface-inset flex flex-wrap items-center justify-between gap-2 rounded-2xl p-3.5 transition-colors duration-200 hover:border-white/[0.18]">
                  <div>
                    <span className="flex flex-wrap items-center gap-2 text-xs font-bold text-emerald-200">
                      Cycle {charge.cycles_charged}
                      <span className="font-mono font-semibold text-slate-100">
                        {formatUnits(BigInt(charge.amount), CONFIG.decimals)}
                        {isXlm ? ' XLM' : ''}
                      </span>
                    </span>
                    <span className="mt-0.5 block text-[10px] text-slate-500">
                      {charge.ledger_closed_at
                        ? new Date(charge.ledger_closed_at).toLocaleString()
                        : `ledger ${charge.ledger}`}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-[10px] text-slate-500">
                    <span className="font-mono">ledger {charge.ledger}</span>
                    {charge.tx_hash && (
                      <a
                        href={explorerTx(charge.tx_hash)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-stellar-cyan transition-colors hover:text-cyan-100"
                      >
                        tx <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    )}
                  </div>
                </div>
              </li>
            ))}

            {charges.length === 0 &&
              events.map((event, index) => (
                <li
                  key={`event-${event.id}`}
                  className="reveal relative pl-6"
                  style={{ animationDelay: `${Math.min(index, 8) * 50}ms` }}
                >
                  <span className="absolute left-0 top-4 flex h-3.5 w-3.5 items-center justify-center rounded-full border border-slate-500/40 bg-stellar-dark">
                    <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                  </span>
                  <div className="surface-inset flex flex-wrap items-center justify-between gap-2 rounded-2xl p-3.5">
                    <span className="text-xs font-semibold text-slate-200">{event.event_type}</span>
                    <span className="text-[10px] text-slate-500">
                      ledger {event.ledger}
                      {event.ledger_closed_at ? ` · ${new Date(event.ledger_closed_at).toLocaleString()}` : ''}
                    </span>
                  </div>
                </li>
              ))}
          </ol>
        )}
      </section>

      <p className="text-center text-[11px] text-slate-500">
        Every number on this page is derived from contract state; the indexer only
        caches the event history.
      </p>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="surface-inset rounded-2xl p-3.5">
      <span className="eyebrow text-[9px]">{label}</span>
      <span className="mt-1 block truncate font-mono text-xs font-semibold text-slate-200">
        {value}
      </span>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <span className="shrink-0 text-slate-400">{label}</span>
      <span className="truncate text-right font-mono text-slate-200">{value}</span>
    </div>
  );
}

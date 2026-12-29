'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  Layers,
  PlusCircle,
  RefreshCw,
  ShieldCheck,
  Store,
  Users,
  Wallet,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { Plan, Subscription, formatUnits } from '@stanza/sdk';
import {
  Stats,
  api,
  planFromRecord,
  shortAddress,
  subscriptionFromRecord,
} from '@/lib/api';
import { getStanzaClient } from '@/lib/stellar';
import { useFreighter } from '@/hooks/useFreighter';
import { CONFIG } from '@/lib/config';
import PlanCard from '@/components/PlanCard';
import SubscriptionCard from '@/components/SubscriptionCard';
import { CardSkeleton } from '@/components/Skeleton';

type Tab = 'plans' | 'subscriptions' | 'explore' | 'keeper';

const TABS: { id: Tab; label: string; icon: LucideIcon }[] = [
  { id: 'plans', label: 'My plans', icon: Store },
  { id: 'subscriptions', label: 'My subscriptions', icon: CalendarClock },
  { id: 'explore', label: 'Explore', icon: Layers },
  { id: 'keeper', label: 'Keeper queue', icon: Zap },
];

async function loadPlansById(ids: bigint[]): Promise<Plan[]> {
  const client = getStanzaClient();
  const plans: Plan[] = [];
  for (const id of ids) {
    try {
      plans.push(await client.getPlan(id));
    } catch {
      // Skip ids that are not readable on this network.
    }
  }
  return plans;
}

async function loadSubsById(ids: bigint[]): Promise<Subscription[]> {
  const client = getStanzaClient();
  const subs: Subscription[] = [];
  for (const id of ids) {
    try {
      subs.push(await client.getSubscription(id));
    } catch {
      // Skip unreadable ids.
    }
  }
  return subs;
}

export default function DashboardPage() {
  const { isConnected, address, connect } = useFreighter();

  const [tab, setTab] = useState<Tab>('plans');
  const [plans, setPlans] = useState<Plan[]>([]);
  const [subs, setSubs] = useState<Subscription[]>([]);
  const [planLookup, setPlanLookup] = useState<Record<string, Plan>>({});
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));

  const requiresWallet = tab === 'plans' || tab === 'subscriptions' || tab === 'keeper';

  useEffect(() => {
    const timer = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 1000);
    return () => clearInterval(timer);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const lookup: Record<string, Plan> = {};

    try {
      const client = getStanzaClient();

      if (tab === 'explore') {
        const cached = await api.plans();
        let items = cached?.plans.map(planFromRecord) ?? [];
        if (items.length === 0) {
          const count = await client.planCount();
          const ids: bigint[] = [];
          for (let id = count - 1n; id >= 0n && ids.length < 24; id -= 1n) ids.push(id);
          items = await loadPlansById(ids);
        }
        setPlans(items);
        setSubs([]);
        items.forEach((p) => {
          lookup[p.id.toString()] = p;
        });
      } else if (tab === 'plans') {
        if (!address) {
          setPlans([]);
          setSubs([]);
          setLoading(false);
          return;
        }
        const cached = await api.plansByMerchant(address);
        let items = cached?.plans.map(planFromRecord) ?? [];
        if (items.length === 0) {
          items = await loadPlansById(await client.plansOf(address));
        }
        setPlans(items);
        setSubs([]);
      } else if (tab === 'subscriptions') {
        if (!address) {
          setPlans([]);
          setSubs([]);
          setLoading(false);
          return;
        }
        const cached = await api.subscriptionsBySubscriber(address);
        let items = cached?.subscriptions.map(subscriptionFromRecord) ?? [];
        if (items.length === 0) {
          items = await loadSubsById(await client.subsOf(address));
        }
        setSubs(items);
        setPlans([]);
        for (const sub of items) {
          try {
            lookup[sub.planId.toString()] = await client.getPlan(sub.planId);
          } catch {
            // Plan may have been created on another network.
          }
        }
      } else {
        const cached = await api.due();
        const items = cached?.subscriptions.map(subscriptionFromRecord) ?? [];
        setSubs(items);
        setPlans([]);
        for (const sub of items) {
          try {
            lookup[sub.planId.toString()] = await client.getPlan(sub.planId);
          } catch {
            // ignore
          }
        }
      }

      setPlanLookup(lookup);
      setStats(await api.stats());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load on-chain data');
      setPlans([]);
      setSubs([]);
    } finally {
      setLoading(false);
    }
  }, [tab, address]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPlans = stats?.plans ?? plans.length;
  const totalSubs = stats?.subscriptions ?? subs.length;
  const volume = stats ? formatUnits(BigInt(stats.volume), CONFIG.decimals) : '—';

  const heroStats: { label: string; value: string; icon: LucideIcon; suffix?: string }[] = [
    { label: 'Plans live', value: String(totalPlans), icon: Store },
    { label: 'Subscriptions', value: String(totalSubs), icon: CalendarClock },
    { label: 'Merchants', value: String(stats?.merchants ?? '—'), icon: Users },
    { label: 'Settled volume', value: volume, icon: Activity, suffix: 'XLM' },
  ];

  return (
    <div className="space-y-8">
      <section className="glass-panel hover-sheen relative overflow-hidden rounded-[32px] p-6 sm:p-9">
        <div className="pointer-events-none absolute -right-24 -top-28 h-72 w-72 rounded-full bg-cyan-400/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 left-1/3 h-64 w-64 rounded-full bg-emerald-400/[0.07] blur-3xl" />

        <div className="relative z-10 grid gap-9 lg:grid-cols-[1.12fr_0.88fr] lg:items-center">
          <div>
            <span className="reveal inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-300/[0.06] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-200">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-300 pulse-dot" />
              Live on Stellar testnet
            </span>

            <h1
              className="reveal balance-text mt-5 text-[34px] font-extrabold leading-[1.04] tracking-tightest text-white sm:text-5xl lg:text-[54px]"
              style={{ animationDelay: '70ms' }}
            >
              Recurring billing that{' '}
              <span className="text-gradient-cyan">never takes custody.</span>
            </h1>

            <p
              className="reveal mt-4 max-w-xl text-sm leading-relaxed text-slate-400"
              style={{ animationDelay: '140ms' }}
            >
              Merchants publish a plan once. Subscribers grant a capped SEP-41 allowance,
              and anyone can settle a due cycle. Funds move straight from the subscriber&apos;s
              wallet to the merchant — the contract never holds a balance.
            </p>

            <div
              className="reveal mt-7 flex flex-wrap items-center gap-3"
              style={{ animationDelay: '210ms' }}
            >
              <Link href="/plans/new" className="btn-primary px-5 py-3 text-[13px]">
                <PlusCircle className="h-4 w-4" />
                Create a plan
              </Link>
              <button
                type="button"
                onClick={() => setTab('explore')}
                className="btn-secondary px-5 py-3 text-[13px]"
              >
                Browse plans
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div
              className="reveal mt-7 flex flex-wrap gap-x-5 gap-y-2 text-[11px] text-slate-500"
              style={{ animationDelay: '280ms' }}
            >
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-stellar-emerald" />
                SEP-41 allowance
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CalendarClock className="h-3.5 w-3.5 text-stellar-cyan" />
                Ledger-timed charges
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-stellar-amber" />
                No admin key
              </span>
            </div>
          </div>

          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              {heroStats.map((item, index) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className="reveal surface-inset hover-sheen group rounded-2xl p-4 transition-colors duration-300 hover:border-white/[0.18]"
                    style={{ animationDelay: `${180 + index * 70}ms` }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="eyebrow text-[9px]">{item.label}</span>
                      <Icon className="h-3.5 w-3.5 text-slate-500 transition-colors group-hover:text-stellar-cyan" />
                    </div>
                    <div className="mt-2 flex items-baseline gap-1">
                      <span className="font-mono-numeric text-2xl font-extrabold text-white">
                        {item.value}
                      </span>
                      {item.suffix && (
                        <span className="text-[10px] font-semibold text-stellar-cyan">
                          {item.suffix}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div
              className="reveal surface-inset flex items-center justify-between gap-3 rounded-2xl px-4 py-3 text-[11px]"
              style={{ animationDelay: '480ms' }}
            >
              <span className="flex items-center gap-2 text-slate-400">
                <span className="h-1.5 w-1.5 rounded-full bg-stellar-emerald pulse-dot" />
                Contract
              </span>
              <a
                href={`${CONFIG.explorerBase}/contract/${CONFIG.contractId}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-mono text-slate-200 transition-colors hover:text-stellar-cyan"
              >
                {CONFIG.contractId ? shortAddress(CONFIG.contractId) : 'not configured'}
                <ArrowUpRight className="h-3 w-3" />
              </a>
            </div>
          </div>
        </div>
      </section>

      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div
          className="no-scrollbar flex max-w-full gap-1 overflow-x-auto rounded-full border border-white/[0.07] bg-stellar-card/70 p-1 backdrop-blur"
          role="group"
          aria-label="Dashboard views"
        >
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              aria-pressed={tab === id}
              onClick={() => setTab(id)}
              className={`tab-pill flex shrink-0 items-center gap-1.5 px-3.5 py-2 text-[11px] font-semibold ${
                tab === id ? 'tab-pill-active' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="btn-secondary self-start px-3.5 py-2 text-[11px] sm:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {requiresWallet && !isConnected && (
        <div className="glass-panel fade-in flex flex-col items-start justify-between gap-4 rounded-[26px] border-cyan-300/15 p-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-cyan-300/20 bg-cyan-300/10 text-stellar-cyan">
              <Wallet className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Connect your wallet</h3>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Your plans and subscriptions are read straight from the chain by address.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void connect()}
            className="btn-primary px-4 py-2.5 text-[11px]"
          >
            Connect Freighter
          </button>
        </div>
      )}

      {error && (
        <div className="alert alert-error fade-in">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div
          className="grid gap-5 md:grid-cols-2 lg:grid-cols-3"
          aria-busy="true"
          aria-label="Loading plans and subscriptions"
        >
          {Array.from({ length: 6 }).map((_, index) => (
            <CardSkeleton key={index} />
          ))}
        </div>
      ) : tab === 'keeper' ? (
        subs.length === 0 ? (
          <EmptyState
            icon={Zap}
            title="Nothing to settle"
            body="No subscription is due right now. The keeper queue is derived from the contract clock, not a scheduler."
          />
        ) : (
          <div className="space-y-4">
            <p className="text-[11px] text-slate-400">
              These subscriptions are due. Anyone can charge one; the contract only
              pulls the approved cycle price.
            </p>
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {subs.map((sub, index) => (
                <SubscriptionCard
                  key={sub.id.toString()}
                  subscription={sub}
                  plan={planLookup[sub.planId.toString()]}
                  perspective="merchant"
                  index={index}
                  now={now}
                />
              ))}
            </div>
          </div>
        )
      ) : (tab === 'plans' || tab === 'explore') && plans.length > 0 ? (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {plans.map((plan, index) => (
            <PlanCard key={plan.id.toString()} plan={plan} index={index} />
          ))}
        </div>
      ) : tab === 'subscriptions' && subs.length > 0 ? (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {subs.map((sub, index) => (
            <SubscriptionCard
              key={sub.id.toString()}
              subscription={sub}
              plan={planLookup[sub.planId.toString()]}
              perspective="subscriber"
              index={index}
              now={now}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={tab === 'subscriptions' ? CalendarClock : tab === 'plans' ? Store : Layers}
          title={
            tab === 'subscriptions'
              ? 'No subscriptions yet'
              : tab === 'plans'
                ? 'No plans yet'
                : 'No plans on this network'
          }
          body={
            tab === 'subscriptions'
              ? 'Browse plans and subscribe with a capped SEP-41 allowance. You can pause or cancel at any time.'
              : tab === 'plans'
                ? 'Publish your first plan. Merchants only pay network fees; there is no protocol fee.'
                : 'Nothing has been published to this Stanza contract yet.'
          }
          action={
            tab === 'subscriptions' ? (
              <button
                type="button"
                onClick={() => setTab('explore')}
                className="btn-primary px-4 py-2.5 text-[11px]"
              >
                <Layers className="h-4 w-4" />
                Browse plans
              </button>
            ) : (
              <Link href="/plans/new" className="btn-primary px-4 py-2.5 text-[11px]">
                <PlusCircle className="h-4 w-4" />
                Create a plan
              </Link>
            )
          }
        />
      )}

      <p className="text-center text-[10px] text-slate-500">
        Contract{' '}
        <span className="font-mono text-slate-400">
          {CONFIG.contractId ? shortAddress(CONFIG.contractId) : 'not configured'}
        </span>{' '}
        · reads fall back to direct Soroban RPC queries when the indexer is offline.
      </p>
    </div>
  );
}

function EmptyState({
  icon: Icon,
  title,
  body,
  action,
}: {
  icon: LucideIcon;
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="glass-panel scale-in mx-auto max-w-lg rounded-[28px] p-10 text-center">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/[0.08] bg-gradient-to-br from-cyan-400/10 to-emerald-400/10 text-stellar-cyan">
        <Icon className="h-6 w-6" />
      </div>
      <h2 className="text-base font-bold text-white">{title}</h2>
      <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-slate-400">{body}</p>
      {action && <div className="mt-6 flex justify-center">{action}</div>}
    </div>
  );
}

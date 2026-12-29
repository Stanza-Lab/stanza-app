import Link from 'next/link';
import { ArrowUpRight, CalendarClock, CircleSlash, Coins, Pause, Zap } from 'lucide-react';
import {
  Plan,
  Subscription,
  formatCountdown,
  formatUnits,
  billingProgress,
} from '@stanza/sdk';
import StatusBadge from './StatusBadge';
import { shortAddress } from '@/lib/api';
import { CONFIG } from '@/lib/config';

export default function SubscriptionCard({
  subscription,
  plan,
  perspective,
  index = 0,
  now = Math.floor(Date.now() / 1000),
}: {
  subscription: Subscription;
  plan?: Plan;
  perspective: 'subscriber' | 'merchant';
  index?: number;
  now?: number;
}) {
  const progress = plan
    ? billingProgress(plan, subscription, now)
    : { dueCycles: 0, cycleProgress: 0, secondsUntilNext: 0, cyclesRemaining: null };

  const isXlm = plan?.token === CONFIG.defaultToken;
  const terminal = subscription.status === 'canceled' || subscription.status === 'completed';
  const paused = subscription.status === 'paused';

  return (
    <Link
      href={`/subscriptions/${subscription.id}`}
      style={{ animationDelay: `${Math.min(index, 8) * 55}ms` }}
      className="glass-panel glass-panel-hover hover-sheen group reveal block rounded-[26px] p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="eyebrow">Subscription #{subscription.id.toString()}</span>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono-numeric text-[28px] font-extrabold leading-none text-white">
              {plan ? formatUnits(plan.amount, CONFIG.decimals) : '—'}
            </span>
            <span className="text-[11px] text-slate-400">
              {plan ? `/ ${formatCycle(plan)}` : ''}
            </span>
          </div>
        </div>
        <StatusBadge status={subscription.status} />
      </div>

      <div className="mt-4 space-y-2 text-[11px] text-slate-400">
        <div className="flex items-center justify-between gap-3">
          <span>Plan</span>
          <span className="font-mono text-slate-200">#{subscription.planId.toString()}</span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span>{perspective === 'subscriber' ? 'Merchant' : 'Subscriber'}</span>
          <span className="truncate font-mono text-slate-200">
            {shortAddress(
              perspective === 'subscriber' ? plan?.merchant ?? '—' : subscription.subscriber,
            )}
          </span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span>Charged</span>
          <span className="font-mono text-slate-200">
            {subscription.cyclesCharged} cycles ·{' '}
            {formatUnits(subscription.totalPaid, CONFIG.decimals)} {isXlm ? 'XLM' : ''}
          </span>
        </div>
      </div>

      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
        <div
          className="progress-fill h-full rounded-full bg-gradient-to-r from-stellar-cyan to-stellar-emerald"
          style={{ width: `${Math.round(progress.cycleProgress * 100)}%` }}
        />
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 text-[11px]">
        <span
          className={
            !terminal && !paused && progress.dueCycles > 0
              ? 'inline-flex items-center gap-1.5 font-semibold text-amber-200'
              : 'inline-flex items-center gap-1.5 text-slate-400'
          }
        >
          {terminal ? (
            <>
              <CircleSlash className="h-3 w-3" />
              No next charge
            </>
          ) : paused ? (
            <>
              <Pause className="h-3 w-3" />
              Paused
            </>
          ) : progress.dueCycles > 0 ? (
            <>
              <Zap className="h-3 w-3" />
              {progress.dueCycles} cycle{progress.dueCycles > 1 ? 's' : ''} due now
            </>
          ) : (
            <>
              <CalendarClock className="h-3 w-3" />
              Next in {formatCountdown(progress.secondsUntilNext)}
            </>
          )}
        </span>
        <span className="flex items-center gap-1 font-semibold text-stellar-cyan">
          <Coins className="h-3 w-3" />
          Manage
          <ArrowUpRight className="arrow-shift h-3 w-3" />
        </span>
      </div>
    </Link>
  );
}

function formatCycle(plan: Plan): string {
  const seconds = Number(plan.period);
  if (seconds % 86400 === 0) return `${seconds / 86400}d`;
  if (seconds % 3600 === 0) return `${seconds / 3600}h`;
  return `${seconds}s`;
}

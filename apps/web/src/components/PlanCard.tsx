import Link from 'next/link';
import { ArrowUpRight, Coins, Repeat, ShieldCheck } from 'lucide-react';
import { Plan, formatPeriod, formatUnits } from '@stanza/sdk';
import { shortAddress } from '@/lib/api';
import { CONFIG } from '@/lib/config';

export default function PlanCard({ plan, index = 0 }: { plan: Plan; index?: number }) {
  const isXlm = plan.token === CONFIG.defaultToken;

  return (
    <Link
      href={`/plans/${plan.id}`}
      style={{ animationDelay: `${Math.min(index, 8) * 55}ms` }}
      className="glass-panel glass-panel-hover hover-sheen group reveal flex flex-col justify-between rounded-[26px] p-5"
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="eyebrow">Plan #{plan.id.toString()}</span>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="font-mono-numeric text-[28px] font-extrabold leading-none text-white">
                {formatUnits(plan.amount, CONFIG.decimals)}
              </span>
              <span className="text-[11px] font-semibold text-stellar-cyan">
                / {formatPeriod(plan.period)}
              </span>
            </div>
          </div>
          <span
            className={
              plan.active
                ? 'inline-flex items-center gap-1.5 rounded-full border border-emerald-300/25 bg-emerald-300/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-emerald-200'
                : 'inline-flex items-center gap-1.5 rounded-full border border-slate-500/30 bg-slate-500/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400'
            }
          >
            <span
              className={
                plan.active
                  ? 'h-1.5 w-1.5 rounded-full bg-emerald-300 pulse-dot'
                  : 'h-1.5 w-1.5 rounded-full bg-slate-500'
              }
            />
            {plan.active ? 'Live' : 'Retired'}
          </span>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.07] bg-white/[0.03] px-2.5 py-1 text-[10px] font-semibold text-slate-300">
            <Coins className="h-3 w-3 text-stellar-emerald" />
            {isXlm ? 'XLM (SAC)' : shortAddress(plan.token)}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.07] bg-white/[0.03] px-2.5 py-1 text-[10px] font-semibold text-slate-300">
            <ShieldCheck className="h-3 w-3 text-stellar-cyan" />
            {plan.maxCycles === 0 ? 'Open-ended' : `${plan.maxCycles}-cycle cap`}
          </span>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2 text-xs">
          <div className="surface-inset rounded-2xl p-3">
            <span className="eyebrow text-[9px]">Trial</span>
            <span className="mt-1 block font-semibold text-slate-100">
              {Number(plan.trialPeriod) > 0 ? formatPeriod(plan.trialPeriod) : 'None'}
            </span>
          </div>
          <div className="surface-inset rounded-2xl p-3">
            <span className="eyebrow text-[9px]">Bills</span>
            <span className="mt-1 block font-semibold text-slate-100">
              {plan.maxCycles === 0 ? 'Until cancelled' : `${plan.maxCycles} times max`}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-white/[0.07] pt-3.5 text-[11px] text-slate-400">
        <span className="flex min-w-0 items-center gap-1.5 font-mono">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-stellar-cyan/70" />
          <span className="truncate">{shortAddress(plan.merchant)}</span>
        </span>
        <span className="flex shrink-0 items-center gap-1.5 font-semibold text-stellar-cyan">
          <Repeat className="h-3 w-3" />
          View plan
          <ArrowUpRight className="arrow-shift h-3 w-3" />
        </span>
      </div>
    </Link>
  );
}

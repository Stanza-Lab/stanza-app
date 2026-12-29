import clsx from 'clsx';
import { SubStatus } from '@stanza/sdk';

const styles: Record<SubStatus, string> = {
  active: 'border-emerald-300/30 bg-emerald-300/10 text-emerald-200',
  paused: 'border-amber-300/30 bg-amber-300/10 text-amber-200',
  canceled: 'border-rose-300/30 bg-rose-300/10 text-rose-200',
  completed: 'border-sky-300/30 bg-sky-300/10 text-sky-200',
};

const dots: Record<SubStatus, string> = {
  active: 'bg-emerald-300',
  paused: 'bg-amber-300',
  canceled: 'bg-rose-300',
  completed: 'bg-sky-300',
};

export default function StatusBadge({ status }: { status: SubStatus }) {
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em]',
        styles[status],
      )}
    >
      <span
        className={clsx(
          'h-1.5 w-1.5 rounded-full',
          dots[status],
          status === 'active' && 'pulse-dot',
        )}
      />
      {status}
    </span>
  );
}

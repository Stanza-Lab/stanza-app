import type { ReactNode } from 'react';

const TONES = {
  mint: '#8CF5C4',
  sky: '#7CE8FF',
  amber: '#FFC46B',
  muted: '#93A0B8',
} as const;

export default function ProgressRing({
  value,
  size = 128,
  stroke = 9,
  label,
  caption,
  tone = 'mint',
}: {
  /** Progress from 0 to 1. */
  value: number;
  size?: number;
  stroke?: number;
  label?: ReactNode;
  caption?: string;
  tone?: keyof typeof TONES;
}) {
  const clamped = Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped);

  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        role="img"
        aria-label={caption ? `${Math.round(clamped * 100)}% — ${caption}` : `${Math.round(clamped * 100)}%`}
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(148, 163, 184, 0.14)"
          strokeWidth={stroke}
        />
        <circle
          className="ring-progress"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={TONES[tone]}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ filter: `drop-shadow(0 0 6px ${TONES[tone]}55)` }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center px-3 text-center">
        {label}
        {caption && (
          <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
            {caption}
          </span>
        )}
      </div>
    </div>
  );
}

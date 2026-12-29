'use client';

import { Fragment, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  Check,
  CheckCircle2,
  Coins,
  ExternalLink,
  Info,
  Layers,
  Loader2,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { formatPeriod, formatUnits, parseUnits } from '@stanza/sdk';
import { useFreighter } from '@/hooks/useFreighter';
import { APPROVAL_CYCLES, CONFIG } from '@/lib/config';
import {
  explorerTx,
  getStanzaClient,
  isValidContractAddress,
  isValidStellarAddress,
  submitSignedTransaction,
} from '@/lib/stellar';
import CopyButton from '@/components/CopyButton';

const PERIOD_PRESETS = [
  { label: '7 days', seconds: 7 * 86_400 },
  { label: '30 days', seconds: 30 * 86_400 },
  { label: '90 days', seconds: 90 * 86_400 },
  { label: '1 year', seconds: 365 * 86_400 },
];

const TRIAL_PRESETS = [
  { label: 'None', seconds: 0 },
  { label: '7 days', seconds: 7 * 86_400 },
  { label: '14 days', seconds: 14 * 86_400 },
  { label: '30 days', seconds: 30 * 86_400 },
];

const CYCLE_PRESETS = [
  { label: 'Open-ended', cycles: 0 },
  { label: '12 cycles', cycles: 12 },
  { label: '24 cycles', cycles: 24 },
];

const STEP_LABELS = ['Build', 'Sign', 'Submit'];

export default function CreatePlanPage() {
  const router = useRouter();
  const { isConnected, address, connect, signTx } = useFreighter();

  const [amount, setAmount] = useState('');
  const [token, setToken] = useState(CONFIG.defaultToken);
  const [customToken, setCustomToken] = useState(false);
  const [period, setPeriod] = useState(PERIOD_PRESETS[1].seconds);
  const [trial, setTrial] = useState(0);
  const [maxCycles, setMaxCycles] = useState(0);

  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<{ planId: bigint; hash: string } | null>(null);

  const parsedAmount = useMemo(() => {
    try {
      return amount ? parseUnits(amount, CONFIG.decimals) : 0n;
    } catch {
      return 0n;
    }
  }, [amount]);

  const tokenValid = isValidContractAddress(token);
  const amountValid = parsedAmount > 0n;
  const canSubmit = tokenValid && amountValid && period > 0 && !busy;

  const symbol = customToken ? 'TOKEN' : 'XLM';
  const priceDisplay = parsedAmount > 0n ? formatUnits(parsedAmount, CONFIG.decimals) : '0.00';
  const totalCommitment =
    parsedAmount > 0n && maxCycles > 0
      ? formatUnits(parsedAmount * BigInt(maxCycles), CONFIG.decimals)
      : null;

  const activeStep = step.toLowerCase().includes('build')
    ? 0
    : step.toLowerCase().includes('signature') || step.toLowerCase().includes('sign')
      ? 1
      : step
        ? 2
        : -1;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    if (!isConnected || !address) {
      await connect();
      return;
    }
    if (!tokenValid) {
      setError('Enter a valid SEP-41 token contract address (C…)');
      return;
    }
    if (!amountValid) {
      setError('Price per cycle must be greater than zero');
      return;
    }

    setBusy(true);
    try {
      const client = getStanzaClient();
      setStep('Building the plan transaction…');
      const tx = await client.createPlanTx({
        merchant: address,
        token,
        amount: parsedAmount,
        period: BigInt(period),
        trialPeriod: BigInt(trial),
        maxCycles,
      });

      setStep('Waiting for your signature…');
      const signed = await signTx(tx.toXDR());

      setStep('Submitting to Stellar testnet…');
      const result = await submitSignedTransaction(signed);
      const count = await client.planCount();
      const planId = count > 0n ? count - 1n : 0n;

      setSuccess({ planId, hash: result.hash });
      setStep('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create the plan');
    } finally {
      setBusy(false);
    }
  };

  if (success) {
    return (
      <div className="mx-auto max-w-xl">
        <div className="glass-panel scale-in relative overflow-hidden rounded-[32px] p-7 text-center sm:p-9">
          <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-emerald-400/10 blur-3xl" />
          <div className="pointer-events-none absolute -left-20 bottom-0 h-48 w-48 rounded-full bg-cyan-400/[0.08] blur-3xl" />

          <div className="pop-check relative mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-emerald-300/25 bg-emerald-300/10 text-emerald-300 shadow-[0_0_40px_-10px_rgba(140,245,196,0.5)]">
            <CheckCircle2 className="h-8 w-8" />
          </div>

          <span className="eyebrow mt-5 block">Plan published</span>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-white">
            Plan #{success.planId.toString()} is live
          </h1>
          <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-slate-400">
            Share the link with subscribers. They approve a capped allowance, then the
            contract can charge one cycle at a time.
          </p>

          <div className="mt-5 flex justify-center">
            <CopyButton value={`/plans/${success.planId}`} label="Copy plan link" />
          </div>

          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => router.push(`/plans/${success.planId}`)}
              className="btn-primary px-5 py-3 text-xs"
            >
              Open plan <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <a
              href={explorerTx(success.hash)}
              target="_blank"
              rel="noreferrer"
              className="btn-secondary px-5 py-3 text-xs"
            >
              View transaction <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="relative mt-7 rounded-2xl surface-inset p-4 text-left text-[11px] leading-relaxed text-slate-400">
            <span className="eyebrow text-[9px]">What happens next</span>
            <ol className="mt-2 space-y-1.5">
              <li>1. Subscribers open the link and approve 3 cycles of allowance.</li>
              <li>2. The first charge happens at subscribe, or after the trial ends.</li>
              <li>3. Anyone can settle each due cycle from the subscription page.</li>
            </ol>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-7">
      <header className="reveal">
        <span className="eyebrow">New plan</span>
        <h1 className="balance-text mt-1.5 text-3xl font-extrabold tracking-tightest text-white sm:text-[40px]">
          Design your <span className="text-gradient-cyan">billing plan.</span>
        </h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-400">
          A plan is a reusable billing template stored on Soroban. You only pay the
          network fee; Stanza takes no cut.
        </p>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[1.12fr_0.88fr]">
        <form onSubmit={submit} className="space-y-5">
          <section className="glass-panel reveal space-y-5 rounded-[26px] p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-cyan-300/20 bg-cyan-300/[0.08] font-mono text-[10px] font-bold text-stellar-cyan">
                01
              </span>
              <div>
                <h2 className="text-sm font-bold text-white">Price and asset</h2>
                <p className="text-[11px] text-slate-500">What subscribers pay each cycle.</p>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-xs text-slate-400">Asset</span>
              <div className="flex w-fit rounded-full border border-white/[0.08] bg-white/[0.03] p-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setCustomToken(false);
                    setToken(CONFIG.defaultToken);
                  }}
                  aria-pressed={!customToken}
                  className={`input-toggle rounded-full px-3.5 py-1.5 text-[11px] font-bold ${
                    !customToken
                      ? 'bg-gradient-to-r from-stellar-cyan to-stellar-emerald text-stellar-dark'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  XLM (SAC)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCustomToken(true);
                    setToken('');
                  }}
                  aria-pressed={customToken}
                  className={`input-toggle rounded-full px-3.5 py-1.5 text-[11px] font-bold ${
                    customToken
                      ? 'bg-gradient-to-r from-stellar-cyan to-stellar-emerald text-stellar-dark'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Custom SEP-41
                </button>
              </div>
            </div>

            {customToken && (
              <div className="fade-in space-y-1.5">
                <label htmlFor="token" className="text-xs text-slate-400">
                  Token contract (C…)
                </label>
                <input
                  id="token"
                  value={token}
                  onChange={(e) => setToken(e.target.value.trim())}
                  placeholder="C…"
                  className="field font-mono text-xs"
                />
                {token && !tokenValid && (
                  <p className="text-[11px] text-rose-300">Not a valid contract address</p>
                )}
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="amount" className="text-xs text-slate-400">
                Price per cycle
              </label>
              <div className="relative">
                <input
                  id="amount"
                  inputMode="decimal"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.0"
                  className="field py-3.5 pr-24 font-mono text-lg font-semibold"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-stellar-cyan">
                  {symbol}
                </span>
              </div>
              {parsedAmount > 0n && (
                <p className="text-[11px] text-slate-500">
                  {formatUnits(parsedAmount, CONFIG.decimals)} {symbol} per cycle ·{' '}
                  {maxCycles > 0
                    ? `${formatUnits(parsedAmount * BigInt(maxCycles), CONFIG.decimals)} ${symbol} committed`
                    : 'no cap on total billing'}
                </p>
              )}
            </div>
          </section>

          <section className="glass-panel reveal space-y-4 rounded-[26px] p-5 sm:p-6" style={{ animationDelay: '80ms' }}>
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-cyan-300/20 bg-cyan-300/[0.08] font-mono text-[10px] font-bold text-stellar-cyan">
                02
              </span>
              <div>
                <h2 className="text-sm font-bold text-white">Cycle length</h2>
                <p className="text-[11px] text-slate-500">How often a charge becomes due.</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {PERIOD_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setPeriod(preset.seconds)}
                  aria-pressed={period === preset.seconds}
                  className={`preset py-2.5 text-xs ${
                    period === preset.seconds ? 'preset-active' : ''
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <p className="text-[11px] leading-relaxed text-slate-500">
              A cycle is charged every {formatPeriod(period)}. Charges pull from a SEP-41
              allowance; nothing is prepaid to Stanza.
            </p>
          </section>

          <section className="glass-panel reveal space-y-5 rounded-[26px] p-5 sm:p-6" style={{ animationDelay: '160ms' }}>
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-cyan-300/20 bg-cyan-300/[0.08] font-mono text-[10px] font-bold text-stellar-cyan">
                03
              </span>
              <div>
                <h2 className="text-sm font-bold text-white">Trial and commitment</h2>
                <p className="text-[11px] text-slate-500">Give subscribers a reason to start.</p>
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-xs text-slate-400">Free trial before the first charge</span>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {TRIAL_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setTrial(preset.seconds)}
                    aria-pressed={trial === preset.seconds}
                    className={`preset py-2.5 text-xs ${
                      trial === preset.seconds ? 'preset-active' : ''
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-xs text-slate-400">Cycle cap</span>
              <div className="grid grid-cols-3 gap-2">
                {CYCLE_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setMaxCycles(preset.cycles)}
                    aria-pressed={maxCycles === preset.cycles}
                    className={`preset py-2.5 text-[11px] sm:text-xs ${
                      maxCycles === preset.cycles ? 'preset-active' : ''
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <p className="text-[11px] leading-relaxed text-slate-500">
                A cap lets subscribers budget: after {maxCycles || '∞'} charges the
                contract marks the subscription completed.
              </p>
            </div>
          </section>

          <div className="alert alert-info reveal" style={{ animationDelay: '240ms' }}>
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Plan parameters are immutable once published. Retire the plan to stop new
              charges, then publish a new one if the price changes.
            </span>
          </div>

          {error && (
            <div className="alert alert-error fade-in" role="alert">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {busy && (
            <div className="surface-inset fade-in flex items-center gap-2 rounded-2xl p-3 text-[10px]">
              {STEP_LABELS.map((label, index) => (
                <Fragment key={label}>
                  <span
                    className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 font-bold uppercase tracking-[0.1em] ${
                      index < activeStep
                        ? 'text-emerald-200'
                        : index === activeStep
                          ? 'bg-cyan-300/10 text-cyan-100'
                          : 'text-slate-600'
                    }`}
                  >
                    {index < activeStep ? (
                      <Check className="h-3 w-3" />
                    ) : index === activeStep ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <span>{index + 1}</span>
                    )}
                    {label}
                  </span>
                  {index < STEP_LABELS.length - 1 && (
                    <span className="h-px flex-1 bg-white/10" />
                  )}
                </Fragment>
              ))}
            </div>
          )}

          {!isConnected ? (
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => void connect()}
                className="btn-primary w-full py-3.5 text-sm"
              >
                <Wallet className="h-4 w-4" /> Connect Freighter to publish
              </button>
              <p className="text-center text-[11px] text-slate-500">
                Freighter signs locally. Stanza never sees your keys.
              </p>
            </div>
          ) : (
            <button
              type="submit"
              disabled={!canSubmit}
              className="btn-primary w-full py-3.5 text-sm"
            >
              {busy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> {step || 'Working…'}
                </>
              ) : (
                <>
                  <Layers className="h-4 w-4" /> Publish plan
                </>
              )}
            </button>
          )}

          {isStellarAddressHint(address) && (
            <p className="text-center text-[11px] text-slate-500">
              Merchant: <span className="font-mono text-slate-400">{address}</span>
            </p>
          )}
        </form>

        <aside className="reveal space-y-4 lg:sticky lg:top-24" style={{ animationDelay: '120ms' }}>
          <div className="glass-panel hover-sheen overflow-hidden rounded-[26px] p-5">
            <div className="flex items-center justify-between">
              <span className="eyebrow flex items-center gap-1.5">
                <Sparkles className="h-3 w-3 text-stellar-emerald" />
                Live preview
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-[10px] font-semibold text-slate-300">
                <Coins className="h-3 w-3 text-stellar-cyan" />
                {symbol}
              </span>
            </div>

            <div className="mt-5">
              <div className="flex items-baseline gap-2">
                <span className="font-mono-numeric text-[36px] font-extrabold leading-none text-white">
                  {priceDisplay}
                </span>
                <span className="text-xs font-semibold text-slate-400">
                  {symbol} / {formatPeriod(period)}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/25 bg-emerald-300/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-emerald-200">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-300 pulse-dot" />
                  Draft
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.07] bg-white/[0.03] px-2.5 py-1 text-[10px] font-semibold text-slate-300">
                  <CalendarClock className="h-3 w-3 text-stellar-cyan" />
                  {period % 86400 === 0 ? `${period / 86400}-day cycle` : formatPeriod(period)}
                </span>
              </div>
            </div>

            <div className="mt-5 space-y-2 text-[11px]">
              <PreviewRow label="Free trial" value={trial > 0 ? formatPeriod(trial) : 'None'} />
              <PreviewRow
                label="Cycle cap"
                value={maxCycles === 0 ? 'Open-ended' : `${maxCycles} charges`}
              />
              <PreviewRow
                label="First charge"
                value={trial > 0 ? `After ${formatPeriod(trial)}` : 'At subscribe'}
              />
              <PreviewRow
                label="Subscriber commits"
                value={totalCommitment ? `${totalCommitment} ${symbol}` : 'Until cancelled'}
                accent
              />
            </div>

            <div className="mt-5 rounded-2xl surface-inset p-3.5 text-[11px] leading-relaxed text-slate-400">
              Subscribers approve {APPROVAL_CYCLES} cycles of allowance by default. The
              merchant or anyone else can settle a due cycle, and funds move wallet to
              wallet.
            </div>
          </div>

          <div className="glass-panel rounded-[26px] p-5">
            <span className="eyebrow text-[9px]">Fee check</span>
            <div className="mt-3 flex items-center justify-between text-xs">
              <span className="text-slate-400">Protocol fee</span>
              <span className="font-mono font-semibold text-emerald-200">0%</span>
            </div>
            <div className="mt-2 flex items-center justify-between text-xs">
              <span className="text-slate-400">Custody</span>
              <span className="font-semibold text-slate-200">None</span>
            </div>
            <div className="mt-2 flex items-center justify-between text-xs">
              <span className="text-slate-400">Network fee</span>
              <span className="font-semibold text-slate-200">Testnet XLM</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function PreviewRow({
  label,
  value,
  accent = false,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-transparent px-0.5 py-1">
      <span className="text-slate-400">{label}</span>
      <span className={accent ? 'font-semibold text-stellar-emerald' : 'font-semibold text-slate-200'}>
        {value}
      </span>
    </div>
  );
}

function isStellarAddressHint(address: string | null): boolean {
  return Boolean(address && isValidStellarAddress(address));
}

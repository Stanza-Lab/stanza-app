'use client';

import { AlertTriangle, Loader2, LogOut, Wallet } from 'lucide-react';
import { formatAddress, useFreighter } from '@/hooks/useFreighter';
import { CONFIG } from '@/lib/config';

export default function WalletButton() {
  const {
    isInstalled,
    isConnected,
    address,
    networkPassphrase,
    isLoading,
    error,
    connect,
    disconnect,
  } = useFreighter();

  const wrongNetwork =
    isConnected && Boolean(networkPassphrase) && networkPassphrase !== CONFIG.networkPassphrase;

  if (isLoading) {
    return (
      <span className="btn-secondary px-3.5 py-2.5 text-xs text-slate-400">
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
        Wallet
      </span>
    );
  }

  if (!isInstalled) {
    return (
      <a
        href="https://www.freighter.app"
        target="_blank"
        rel="noreferrer"
        className="btn-secondary border-amber-300/30 bg-amber-300/5 px-3.5 py-2.5 text-xs text-amber-200"
      >
        <AlertTriangle className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Install Freighter</span>
        <span className="sm:hidden">Install</span>
      </a>
    );
  }

  if (!isConnected) {
    return (
      <button
        type="button"
        onClick={() => void connect()}
        className="btn-primary px-4 py-2.5 text-xs"
      >
        <Wallet className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Connect wallet</span>
        <span className="sm:hidden">Connect</span>
      </button>
    );
  }

  return (
    <div className="flex items-center gap-1.5">
      <span
        className="inline-flex items-center gap-2 rounded-full border border-emerald-300/25 bg-emerald-300/10 px-3 py-2 font-mono text-[11px] font-medium text-emerald-100"
        title={
          wrongNetwork
            ? `Wrong network. Switch Freighter to ${CONFIG.networkPassphrase}.`
            : (address ?? '')
        }
      >
        <span
          className={
            wrongNetwork
              ? 'h-1.5 w-1.5 rounded-full bg-amber-300 pulse-dot'
              : 'h-1.5 w-1.5 rounded-full bg-emerald-300 pulse-dot'
          }
        />
        <span className="hidden md:inline">{formatAddress(address)}</span>
        <span className="md:hidden">{formatAddress(address).replace('...', '…')}</span>
      </span>
      <button
        type="button"
        onClick={disconnect}
        title="Disconnect wallet"
        aria-label="Disconnect wallet"
        className="btn-ghost rounded-full border border-transparent p-2.5 text-slate-400"
      >
        <LogOut className="h-3.5 w-3.5" />
      </button>
      {error && <span className="hidden text-[10px] text-rose-300 xl:inline">{error}</span>}
    </div>
  );
}

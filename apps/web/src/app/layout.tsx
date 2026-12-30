import type { Metadata } from 'next';
import './globals.css';
import Navbar from '@/components/Navbar';
import { CONFIG } from '@/lib/config';

export const metadata: Metadata = {
  title: 'Stanza — non-custodial recurring billing on Stellar',
  description:
    'Recurring subscriptions on Stellar Soroban. Merchants publish plans, subscribers approve a capped SEP-41 allowance, and anyone can settle a due cycle without custody.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-stellar-dark text-slate-100 antialiased">
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <div className="relative flex min-h-screen flex-col">
          <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
            <div className="ambient-grid absolute inset-0" />
            <div className="float-slow absolute -left-40 top-[-10%] h-[420px] w-[420px] rounded-full bg-cyan-400/[0.06] blur-[110px]" />
            <div className="absolute -right-32 top-[18%] h-[380px] w-[380px] rounded-full bg-emerald-400/[0.05] blur-[110px]" />
          </div>

          <Navbar />

          <main
            id="main"
            className="relative z-10 mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8"
          >
            {children}
          </main>

          <footer className="relative z-10 border-t border-white/[0.06] py-7 text-[11px] text-slate-500">
            <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6 lg:px-8">
              <div className="flex items-center gap-2.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br from-stellar-cyan to-stellar-emerald text-stellar-dark">
                  <span className="text-[10px] font-black">S</span>
                </span>
                <span>
                  Stanza · non-custodial subscriptions settled on Stellar Soroban
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
                <a
                  href={`${CONFIG.explorerBase}/contract/${CONFIG.contractId}`}
                  target="_blank"
                  rel="noreferrer"
                  className="transition-colors hover:text-stellar-cyan"
                >
                  Contract
                </a>
                <a
                  href="https://stanza-lab.github.io/stanza-core/"
                  target="_blank"
                  rel="noreferrer"
                  className="transition-colors hover:text-stellar-cyan"
                >
                  Docs
                </a>
                <a
                  href="https://github.com/Streams-Hq/stanza-core"
                  target="_blank"
                  rel="noreferrer"
                  className="transition-colors hover:text-stellar-cyan"
                >
                  Core contract
                </a>
                <a
                  href="https://github.com/Streams-Hq/stanza-app"
                  target="_blank"
                  rel="noreferrer"
                  className="transition-colors hover:text-stellar-cyan"
                >
                  App source
                </a>
              </div>
            </div>
          </footer>
        </div>
      </body>
    </html>
  );
}

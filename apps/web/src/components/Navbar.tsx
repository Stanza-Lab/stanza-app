'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BookOpen,
  Github,
  LayoutDashboard,
  Menu,
  PlusCircle,
  Repeat,
  X,
} from 'lucide-react';
import WalletButton from './WalletButton';

const links = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard, internal: true },
  { href: '/plans/new', label: 'New plan', icon: PlusCircle, internal: true },
  { href: 'https://stanza-lab.github.io/stanza-core/', label: 'Docs', icon: BookOpen, internal: false },
  {
    href: 'https://github.com/Streams-Hq/stanza-core',
    label: 'Core protocol',
    icon: Github,
    internal: false,
  },
  { href: 'https://github.com/Streams-Hq/stanza-app', label: 'App source', icon: Github, internal: false },
];

export default function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const isActive = (href: string, internal: boolean) => {
    if (!internal) return false;
    if (href === '/') return pathname === '/';
    if (href === '/plans/new') return pathname === '/plans/new';
    return pathname?.startsWith(href) ?? false;
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#05070d]/75 backdrop-blur-2xl">
      <nav className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="group flex items-center gap-2.5" aria-label="Stanza home">
          <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-stellar-cyan to-stellar-emerald text-stellar-dark shadow-lg shadow-cyan-500/15 transition-transform duration-300 group-hover:scale-105">
            <Repeat className="h-5 w-5" strokeWidth={2.5} />
          </span>
          <span className="text-[17px] font-extrabold tracking-tight text-white">Stanza</span>
          <span className="hidden items-center gap-1.5 rounded-full border border-emerald-300/20 bg-emerald-300/5 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.14em] text-emerald-200 sm:inline-flex">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-300 pulse-dot" />
            testnet
          </span>
        </Link>

        <div className="hidden items-center gap-1 md:flex">
          {links.map(({ href, label, icon: Icon, internal }) => {
            const active = isActive(href, internal);
            return (
              <Link
                key={href}
                href={href}
                target={internal ? undefined : '_blank'}
                rel={internal ? undefined : 'noreferrer'}
                className={`rounded-full px-3 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-white/[0.06] text-white'
                    : 'text-slate-400 hover:bg-white/[0.04] hover:text-white'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </span>
              </Link>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          <WalletButton />
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="mobile-nav"
            className="btn-ghost rounded-full border border-white/10 p-2.5 md:hidden"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </nav>

      {open && (
        <div
          id="mobile-nav"
          className="scale-in origin-top border-t border-white/[0.06] bg-[#05070d]/95 px-4 py-3 md:hidden"
        >
          <div className="mx-auto flex max-w-7xl flex-col gap-1">
            {links.map(({ href, label, icon: Icon, internal }) => (
              <Link
                key={href}
                href={href}
                target={internal ? undefined : '_blank'}
                rel={internal ? undefined : 'noreferrer'}
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-300 transition-colors hover:bg-white/[0.05] hover:text-white"
              >
                <Icon className="h-4 w-4" />
                {label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}

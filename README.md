<div align="center">

# Stanza App

**The application layer for Stanza — non-custodial recurring subscriptions on Stellar.**

The web app, TypeScript SDK, and event indexer for the Stanza Soroban
subscription protocol. The smart contract lives in the companion core
repository, **[Streams-Hq/stanza-core](https://github.com/Streams-Hq/stanza-core)**.

[![CI](https://github.com/Streams-Hq/stanza-app/actions/workflows/ci.yml/badge.svg)](https://github.com/Streams-Hq/stanza-app/actions/workflows/ci.yml)
[![Docs](https://github.com/Streams-Hq/stanza-app/actions/workflows/docs.yml/badge.svg)](https://streams-hq.github.io/stanza-app/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![Stellar](https://img.shields.io/badge/Stellar-testnet-7B3FE4.svg)](https://stellar.org)
[![Soroban SDK](https://img.shields.io/badge/Soroban%20SDK-30.1.0-00E5FF.svg)](https://github.com/Streams-Hq/stanza-core)
[![Next.js](https://img.shields.io/badge/Next.js-14-black.svg)](https://nextjs.org/)

**[Documentation](https://streams-hq.github.io/stanza-app/)** ·
**[Core protocol](https://github.com/Streams-Hq/stanza-core)** ·
**[Drips Wave backlog](https://github.com/Streams-Hq/stanza-app/issues)**

</div>

## Two repositories, one protocol

| Repository | Role | Contents |
| --- | --- | --- |
| [`Streams-Hq/stanza-core`](https://github.com/Streams-Hq/stanza-core) | **Core protocol** | Soroban contract (`contracts/stanza`), 15 Rust unit tests, protocol specification, and the testnet deployment record |
| `Streams-Hq/stanza-app` (this repo) | **Application** | `@stanza/sdk`, `@stanza/indexer` REST API, the Next.js web app, and this documentation site |

The two repositories connect through one value: the deployed contract id from
[`stanza-core/deployments/testnet.json`](https://github.com/Streams-Hq/stanza-core/blob/main/deployments/testnet.json).
The core contract targets the latest Stellar build guide: Rust stable,
`wasm32v1-none`, `soroban-sdk` 30.1.0, and `stellar-cli` 30.1.0+ with
`stellar contract build`. `Streams-Hq/stanza-core` has already been rebased
with `prompt.md` and its upgraded contract is live on testnet; this app repo is
wired to that deployment through the contract id in
[`stanza-core/deployments/testnet.json`](https://github.com/Streams-Hq/stanza-core/blob/main/deployments/testnet.json).

## Live on testnet

| | |
| --- | --- |
| Contract | [`CDGIYCP56ZAC5ZVTJVHJQ5H7OLZSCDU3DFA77VWXT74N47MW6ZBV4FDP`](https://stellar.expert/explorer/testnet/contract/CDGIYCP56ZAC5ZVTJVHJQ5H7OLZSCDU3DFA77VWXT74N47MW6ZBV4FDP) |
| Contract source | [`Streams-Hq/stanza-core`](https://github.com/Streams-Hq/stanza-core/blob/main/contracts/stanza/src/lib.rs) |
| Deployment record | [`stanza-core/deployments/testnet.json`](https://github.com/Streams-Hq/stanza-core/blob/main/deployments/testnet.json) |
| Core build | Upgraded `stanza-core` contract — `soroban-sdk` 30.1.0, `#[contractevent]` events, 15 Rust tests |
| Demo plan | plan `#0` — 1 XLM / 30 days, 12-cycle cap |
| Demo subscription | subscription `#0` — 1 cycle charged (`total_paid = 10,000,000` stroops) |
| Network | Stellar testnet (`Test SDF Network ; September 2015`) |

## What this app does

A merchant publishes a plan once in the core contract. A subscriber approves a
capped SEP-41 allowance and subscribes. Every cycle, anyone can settle the
charge, and the contract pulls exactly one cycle's price from the subscriber's
wallet to the merchant's. The contract never holds customer funds.

This repository makes that protocol usable:

- **`packages/sdk`** — `@stanza/sdk`: a typed TypeScript client that builds and
  simulates transactions, encodes arguments to XDR, parses plans and
  subscriptions, reads allowances, decodes contract events, and mirrors the
  contract's billing math with `bigint` only.
- **`indexer`** — `@stanza/indexer`: a long-running service that polls Soroban
  RPC for contract events, persists a SQLite read model, and serves a REST API
  including the `/api/subscriptions/due` keeper queue. It is a cache; the chain
  is always authoritative.
- **`apps/web`** — the Next.js 14 app (Tailwind, Freighter): merchant dashboard,
  plan creation with live preview, plan and subscription pages, subscriber
  controls, the permissionless charge queue, and a dark fintech UI with
  CSS-only motion, progress rings, skeleton loaders, and reduced-motion support.

## Architecture

```
stanza-app/
├── apps/
│   └── web/                  # Next.js 14 app (Tailwind, Freighter)
│       └── src/
│           ├── app/          # dashboard, create plan, plan + subscription pages
│           ├── components/   # cards, badges, wallet, ProgressRing, Skeleton, CopyButton
│           ├── hooks/        # useFreighter
│           └── lib/          # RPC config, SDK client, indexer API
├── packages/
│   └── sdk/                  # @stanza/sdk — typed client + billing math
│       └── src/
│           ├── client.ts     # reads, writes, allowance, events
│           ├── xdr.ts        # ScVal conversion + record parsers
│           ├── math.ts       # cycle math mirrored from the core contract
│           ├── events.ts     # typed event decoding
│           └── types.ts      # Plan, Subscription, event shapes
├── indexer/                  # @stanza/indexer — events → SQLite → REST API
│   └── src/
│       ├── indexer.ts        # Soroban RPC event poller
│       ├── db.ts             # plans, subscriptions, charges, events
│       └── server.ts         # API incl. /api/subscriptions/due
├── docs/                     # MkDocs Material documentation site
├── scripts/                  # issue backlog + repository settings
└── mkdocs.yml
```

The Soroban contract, its Rust tests, and the deployment record live in
[`Streams-Hq/stanza-core`](https://github.com/Streams-Hq/stanza-core).

## Design system and motion

The web app uses a small, dependency-free design system defined in
`apps/web/tailwind.config.ts` and `apps/web/src/app/globals.css`:

- **Tokens** — deep ink surfaces, warm ivory text, mint and sky accents, amber
  for due cycles, rose for destructive actions, and pill-shaped controls.
- **Motion** — purposeful CSS keyframes only: staggered card reveals, page
  transitions, animated tabs, progress rings, skeleton shimmer, and count-up
  pulses. No animation library is added.
- **Accessibility** — visible `focus-visible` rings, a skip link, semantic
  landmarks, 360px-safe layouts, and a full `prefers-reduced-motion` reset.
- **Feedback** — skeleton loading states, live cycle countdowns, inline
  transaction steps, cancel confirmation, and copy-link actions.

## Quick start

Prerequisites:

- Node.js 20+ and pnpm 10.30.1 (pinned in `package.json`).
- A browser wallet on Stellar testnet ([Freighter](https://www.freighter.app)).

The upgraded core contract (`soroban-sdk` 30.1.0, `#[contractevent]` events)
is already deployed on testnet from `stanza-core`. To build or redeploy it you
also need Rust stable and `stellar-cli` 30.1.0+ (see
[`stanza-core`](https://github.com/Streams-Hq/stanza-core) for the latest
Stellar build guide and deployment record).

```bash
git clone https://github.com/Streams-Hq/stanza-app.git
cd stanza-app
pnpm install

cp apps/web/.env.example apps/web/.env.local
cp indexer/.env.example indexer/.env

pnpm dev               # web :3000, indexer :3001, SDK watcher
```

Open `http://localhost:3000`, connect Freighter on testnet, and publish a plan
or subscribe to the demo plan.

### Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | web app + indexer + SDK watcher |
| `pnpm build` | build SDK, indexer, and web |
| `pnpm test` | workspace tests (SDK math + event decoding) |
| `pnpm --filter @stanza/sdk test` | build and run the 16 SDK tests |
| `pnpm --filter @stanza/indexer build` | compile the indexer |
| `pnpm --filter @stanza/web build` | build the Next.js app |
| `pnpm docs:serve` / `docs:build` | docs preview / strict build |

## Deployment

- **Contract:** lives in `stanza-core`, already rebased with `prompt.md` and
  deployed on testnet; see its
  [deployment guide](https://github.com/Streams-Hq/stanza-core/blob/main/docs/developers/deployment.md).
  After a redeploy, update the contract id in `apps/web/.env.local` and
  `indexer/.env`, and in the hosting environment variables.
- **Web app:** Vercel, with **Root Directory `apps/web`** and "Include files
  outside the Root Directory" enabled; `apps/web/vercel.json` installs from the
  workspace root and builds the SDK before the app. Set the `NEXT_PUBLIC_*`
  variables **before** building. The app also runs anywhere Node 20 runs.
- **Indexer:** any host that keeps a process alive with a persistent disk
  (Render, Fly.io, Railway). It is a cache; the app falls back to Soroban RPC
  simulations when it is unavailable.

Details: [Deployment](https://streams-hq.github.io/stanza-app/developers/deployment/).

## Environment

| Variable | Purpose | Default |
| --- | --- | --- |
| `NEXT_PUBLIC_STANZA_CONTRACT_ID` | Deployed core contract | testnet deployment above |
| `NEXT_PUBLIC_SOROBAN_RPC_URL` | Soroban RPC | `https://soroban-testnet.stellar.org` |
| `NEXT_PUBLIC_STELLAR_NETWORK_PASSPHRASE` | Network | `Test SDF Network ; September 2015` |
| `NEXT_PUBLIC_INDEXER_URL` | Indexer REST base | `http://localhost:3001` |
| `NEXT_PUBLIC_DEFAULT_TOKEN_ADDRESS` | Default asset (XLM SAC) | `CDLZFC3S…GCYSC` |
| `STANZA_CONTRACT_ID` | Contract the indexer follows | testnet deployment above |

Full tables: [Environment variables](https://streams-hq.github.io/stanza-app/developers/environment/).

## Contributing

Stanza takes part in the Stellar Drips Wave program. The backlog is generated by
[`scripts/create-issues.sh`](./scripts/create-issues.sh) and labelled
`Stellar Wave`, `good first issue`, and `complexity: low|mid|high`.

Read [`CONTRIBUTING.md`](./CONTRIBUTING.md). One logical change per PR,
Conventional Commits, green CI, one maintainer review.

```bash
# TypeScript
pnpm --filter @stanza/sdk test
pnpm --filter @stanza/web build
pnpm build

# Docs
pnpm docs:build
```

Contract work (Rust, `soroban-sdk` 30.1.0) belongs in
[`Streams-Hq/stanza-core`](https://github.com/Streams-Hq/stanza-core).

## Security

The app is unaudited, testnet-only software. The SDK only prepares unsigned
transactions, the wallet holds the keys, and the indexer is a read-side cache.
The contract holds no funds and has no admin key. Read
[`SECURITY.md`](./SECURITY.md) before using anything here for real payments, and
see the core repository's security policy for contract-specific reports.

## License

MIT — see [`LICENSE`](./LICENSE).

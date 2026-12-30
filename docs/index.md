# Stanza App

**The application layer for Stanza — non-custodial recurring subscriptions on Stellar.**

Stanza lets a merchant publish a billing plan once, and lets a subscriber join it
with a capped [SEP-41](https://github.com/stellar/stellar-protocol/blob/master/ecosystem/sep-0041.md)
allowance. Every cycle, anyone can settle the charge: the Soroban contract pulls
exactly one cycle's price from the subscriber's wallet into the merchant's
wallet with `transfer_from`.

The contract never holds customer funds. There is no admin key, no withdrawal
queue, and no custodian.

## Two repositories, one protocol

| Repository | Role | Contents |
| --- | --- | --- |
| [`Streams-Hq/stanza-core`](https://github.com/Streams-Hq/stanza-core) | **Core protocol** | Soroban contract (`contracts/stanza`), 15 Rust unit tests, protocol specification, deployment record |
| `Streams-Hq/stanza-app` (this repo) | **Application** | `@stanza/sdk`, `@stanza/indexer` REST API, Next.js web app, and app documentation source |

The contract is built with the latest Stellar guide: Rust stable, target
`wasm32v1-none`, `soroban-sdk` 30.1.0, and `stellar-cli` 30.1.0+ using
`stellar contract build`. `stanza-core` has been rebased with `prompt.md` and
its upgraded contract is live on testnet; the app uses the contract id from
`stanza-core/deployments/testnet.json`.

## Live on testnet

| | |
| --- | --- |
| Network | Stellar testnet |
| Contract | [`CDGIYCP56ZAC5ZVTJVHJQ5H7OLZSCDU3DFA77VWXT74N47MW6ZBV4FDP`](https://stellar.expert/explorer/testnet/contract/CDGIYCP56ZAC5ZVTJVHJQ5H7OLZSCDU3DFA77VWXT74N47MW6ZBV4FDP) (tracks `stanza-core/deployments/testnet.json`) |
| Contract source | [`stanza-core/contracts/stanza/src/lib.rs`](https://github.com/Streams-Hq/stanza-core/blob/main/contracts/stanza/src/lib.rs) |
| Deployment record | [`stanza-core/deployments/testnet.json`](https://github.com/Streams-Hq/stanza-core/blob/main/deployments/testnet.json) |
| Demo plan | plan `#0` — 1 XLM per 30 days, 12-cycle cap |
| Demo subscription | subscription `#0` — one cycle charged on-chain |

## Where to start

<div class="grid cards" markdown>

- **New to the idea?** Read [Introduction](introduction.md) for the problem,
  the design, and why the primitives are Stellar-specific.
- **Want the mechanics?** Read [How billing works](protocol.md) for the state
  machine, the cycle arithmetic, and the invariants the core tests assert.
- **Using the app?** Jump to the guides for
  [merchants](guides/merchant.md) and [subscribers](guides/subscriber.md).
- **Building on it?** Start with [Local setup](developers/local-setup.md), then
  the [SDK reference](developers/sdk.md) and the
  [Indexer API](developers/api.md).

</div>

## At a glance

| | |
| --- | --- |
| Core contract | Rust / `soroban-sdk` 30.1.0 in [`stanza-core`](https://github.com/Streams-Hq/stanza-core), immutable once deployed |
| Payment rail | SEP-41 `approve` + `transfer_from` (works with XLM SAC and any Stellar asset) |
| Frontend | Next.js 14 App Router, Tailwind CSS, CSS-only motion system with reduced-motion support |
| SDK | [`@stanza/sdk`](developers/sdk.md) (TypeScript, bigint-only) |
| Indexer | Node.js + Express + SQLite read model |
| Wallet | [Freighter](https://www.freighter.app) |
| Audit status | **Unaudited, testnet only** — see the [security policy](https://github.com/Streams-Hq/stanza-app/blob/main/SECURITY.md) |

!!! warning "Testnet software"
    Stanza is unaudited and runs on Stellar testnet. Do not use it to bill real
    subscribers or move funds of significant value.

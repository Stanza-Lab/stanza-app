# Security Policy

## Audit status

Stanza is **unaudited testnet software**. The SDK, indexer, and web app have
been reviewed by their authors and covered by unit tests, but never by an
external security firm. Do not use Stanza to bill real subscribers or to move
funds of significant value.

The upgraded Soroban contract lives in the companion repository
[`Stanza-Lab/stanza-core`](https://github.com/Stanza-Lab/stanza-core), which has
already been rebased with `prompt.md` and is live on testnet. Its
contract-specific security policy and reporting process are documented there.

## How the contract and app split trust

- The contract **never holds a token balance**. There is no deposit, no escrow,
  no withdrawal queue. It can only move a subscriber's tokens through a SEP-41
  `transfer_from` where the contract is the spender, the amount is the plan
  price, and the recipient is the plan merchant.
- The contract has **no admin, no owner, no upgrade path, and no pause switch**.
  It cannot charge before `next_charge_at`, above `plan.amount`, past
  `plan.max_cycles`, or on a retired plan.
- Every subscription is controlled by its subscriber: `pause`, `resume`, and
  `cancel` require the subscriber's signature.
- Charging is permissionless by design; it is not an escalation of privilege,
  because the price and recipient are fixed by the plan.
- **The SDK never signs transactions.** It returns unsigned, prepared
  transactions; the subscriber's or merchant's wallet signs and submits.
- **The app holds no private keys and no backend.** Reads are Soroban RPC
  simulations; writes are signed in Freighter.
- **The indexer is a cache.** Every state read has a direct RPC fallback and
  every action goes to the contract, so a stale or unavailable indexer cannot
  change what a transaction does.

## Scope

In scope for this repository:

- `packages/sdk` — transaction construction, XDR encoding, parsers, billing math,
  event decoding
- `indexer` — event decoding, SQLite persistence, REST API
- `apps/web` — wallet integration, transaction submission, UI state
- `docs` — documentation site and guides

In scope for the core repository:
[`Stanza-Lab/stanza-core`](https://github.com/Stanza-Lab/stanza-core) — the
contract's plan and subscription storage, charge accounting, allowance
interaction, events, and TTL handling.

Out of scope:

- The Stellar network, Soroban host, or `@stellar/stellar-sdk` — report upstream
  to the Stellar Development Foundation
- Freighter or any other wallet
- Attacks that require a compromised subscriber or merchant key
- A malicious RPC endpoint that lies about contract state (verify with a second
  RPC or the CLI if this matters to you)
- A malicious token contract; Stanza accepts any SEP-41 token, and the token's
  own behavior is out of scope

## Reporting a vulnerability

Do not open a public issue.

- **Preferred:** GitHub Security Advisories —
  https://github.com/Stanza-Lab/stanza-app/security/advisories/new
- **Contract issues:** report through
  [`stanza-core`](https://github.com/Stanza-Lab/stanza-core/security/advisories/new)
- **Or** contact the maintainers through the repository's listed maintainer
  account.

Please include:

- A description of the issue and its impact
- Affected file(s) or function and a minimal reproduction
- Whether it has been disclosed elsewhere

## What to expect

- Acknowledgement within 72 hours
- An assessment and remediation plan within 7 days
- Credit in the fix's release notes unless you prefer to stay anonymous

## Known properties that are not vulnerabilities

- **No allowance check at `subscribe`.** The first `charge` fails at the token
  contract if the allowance is missing. The app always runs `approve` first.
- **The indexer is a cache.** A stale record is possible; every app read has a
  direct RPC fallback and actions always go to the contract.
- **Permissionless charging.** A third party can settle a due cycle. They cannot
  change the amount, recipient, or timing.
- **Immutable plans.** Merchants cannot edit price or period; they retire and
  republish. Subscribers keep the terms they signed up for.
- **`NEXT_PUBLIC_*` values are public.** They are inlined into the browser
  bundle at build time. Never put secrets in a `NEXT_PUBLIC_*` variable.
- **Contract immutability.** There is no upgrade path, so a contract bug requires
  a new deployment and a migration. This is a trade-off, not a hidden capability.

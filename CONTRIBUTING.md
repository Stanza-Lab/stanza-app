# Contributing to Stanza App

Thanks for taking the time to contribute. Stanza is an open-source Soroban
protocol in the Stellar Drips Wave program, and the issue backlog is labelled so
you can pick work at a comfortable level.

This repository is the **application layer**: the TypeScript SDK, the event
indexer, and the Next.js web app. The smart contract lives in the companion
core repository, [`Streams-Hq/stanza-core`](https://github.com/Streams-Hq/stanza-core),
which has already been rebased with `prompt.md`; its upgraded contract is live
on testnet. Contract issues are tracked there.

By participating you agree to be respectful and constructive. Harassment or
personal attacks are not tolerated in issues, PRs, or discussions.

## Ways to contribute

- **Code:** SDK, indexer, web app.
- **Tests:** billing math and event decoding for the SDK, API tests for the
  indexer, end-to-end flows against testnet.
- **Docs:** the unified documentation site in `Stanza-Lab/stanza-core/docs`, app guides, and code comments.
- **Review:** reading other people's PRs is a contribution.
- **Bug reports:** a minimal reproduction is worth more than a long description.

## Pick an issue

1. Browse [issues](https://github.com/Streams-Hq/stanza-app/issues) and filter
   by `good first issue` or `Stellar Wave`.
2. Comment on the issue to claim it. Wait for a maintainer to assign it before
   starting large work.
3. If you want to work on something that is not filed, open an issue first so we
   can agree on scope.
4. For contract changes, open the issue in
   [`stanza-core`](https://github.com/Streams-Hq/stanza-core/issues).

## Set up

```bash
git clone https://github.com/Streams-Hq/stanza-app.git
cd stanza-app
pnpm install

cp apps/web/.env.example apps/web/.env.local
cp indexer/.env.example indexer/.env
```

Full instructions: [docs/developers/local-setup.md](docs/developers/local-setup.md).
The published documentation lives at
[stanza-lab.github.io/stanza-core](https://stanza-lab.github.io/stanza-core/).

The app talks to the testnet contract deployed from `stanza-core`. You do not
need Rust or the Stellar CLI to work on the SDK, indexer, web app, or app docs.

## Branch and commits

Branch from `main`:

```text
feat/sdk-…      fix/web-…
docs/…          test/…
```

Use Conventional Commits with a scope of `sdk`, `indexer`, `web`, or `docs`:

```text
feat(sdk): add a waitForTransaction helper
fix(web): show a clear error when the allowance is missing
docs(guides): explain allowance top-ups
```

Keep commits focused. A PR should contain one logical change; split refactors
from behavior changes.

## What to run before opening a PR

Run the checks for the area you touched. All of them run in CI anyway.

| Area | Command |
| --- | --- |
| SDK | `pnpm --filter @stanza/sdk test` |
| Indexer | `pnpm --filter @stanza/indexer build` |
| Web | `pnpm --filter @stanza/web build` |
| Everything | `pnpm build && pnpm test` |

Documentation builds and deploys from `Stanza-Lab/stanza-core`, not this repo.

## Application rules

- **The contract is the source of truth.** The core contract is immutable once
  deployed; contract changes go to `stanza-core`, with a new deployment id and a
  note in that PR.
- **All contract calls go through `@stanza/sdk`.** Do not hand-roll XDR in the
  app or the indexer.
- **Reads have an on-chain fallback.** The indexer is a cache; pages must still
  work from direct Soroban RPC simulations when it is unavailable.
- **`bigint` for every amount, everywhere.** No floats, no `Number()` on token
  amounts.
- **Keep contract constants in sync.** If `stanza-core` changes error codes,
  event topics, or record shapes, update `packages/sdk`, the indexer, and the
  docs in the same change.
- **Errors surfaced to users should be actionable** ("approve more allowance",
  "retired plan"), not raw host errors.
- **UI changes follow the design system in `apps/web`.** Use the Tailwind
  tokens and CSS motion classes in `globals.css`, keep focus states visible,
  keep layouts working at 360px, and support `prefers-reduced-motion`. Do not
  add an animation dependency.

## Docs

The published documentation site is
[stanza-lab.github.io/stanza-core](https://stanza-lab.github.io/stanza-core/),
from `Stanza-Lab/stanza-core/docs/`. Open documentation changes there.

- Behavior changes update the matching page in `Stanza-Lab/stanza-core/docs/`.
- New environment variables go in the `stanza-core` environment page, the
  `.env.example` files, and the README table.
- Keep examples runnable; prefer the committed testnet contract id.

## Review and merge

- A PR needs green CI and one maintainer approval.
- Do not merge your own PR.
- Reviewers may ask for tests or docs before merging; that is normal.
- Squash-merge is the default; the PR title becomes the commit subject, so keep
  it Conventional.

## Security

Never open a public issue for a vulnerability. Follow
[SECURITY.md](SECURITY.md) and report privately.

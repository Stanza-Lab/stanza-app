# Contributing

Thanks for your interest. Stanza takes part in the Stellar Drips Wave program,
and the issue backlog is labelled so new contributors can find work at a
comfortable level.

This repository is the **application layer** (SDK, indexer, web app, docs). The
Soroban contract lives in the companion core repository,
[`Streams-Hq/stanza-core`](https://github.com/Streams-Hq/stanza-core), which is
already rebased with `prompt.md` and live on testnet; contract issues belong
there.

The full guide lives in the repository:

**→ [CONTRIBUTING.md](https://github.com/Streams-Hq/stanza-app/blob/main/CONTRIBUTING.md)**

## The short version

1. **Claim an issue first.** Comment on it to avoid duplicate work.
2. **Branch from `main`:** `feat/…`, `fix/…`, `docs/…`, `test/…`.
3. **Commit in Conventional Commits** — `type(scope): description`, with scope
   `sdk`, `indexer`, `web`, or `docs`.
4. **Run the checks for what you touched.**
   - SDK: `pnpm --filter @stanza/sdk test`
   - indexer: `pnpm --filter @stanza/indexer build`
   - web: `pnpm --filter @stanza/web build`
   - docs: `pnpm docs:build`
5. **Open a PR.** Green CI and one maintainer review are required; do not merge
   your own.

## Good entry points

Issues labelled `good first issue` and `Stellar Wave` are scoped for new
contributors. The `complexity: low / mid / high` labels indicate roughly how
much work each one is.

## House rules

- Node 20+, pnpm 10.30.1. No Rust toolchain is needed for app work.
- **Never use floating point for token amounts.** `bigint` in TypeScript,
  `i128` in the core Rust contract.
- All contract calls go through `packages/sdk`; do not hand-roll XDR in the app.
- Reads must have a direct Soroban RPC fallback; the indexer is a cache.
- Contract error codes, event topics, and record shapes are owned by
  `stanza-core`; update the SDK, indexer, and docs together when they change.
- Behavior changes update the matching page under `docs/` in the same PR.
- UI changes follow the design tokens and CSS-only motion system in
  `apps/web/src/app/globals.css`, remain usable at 360px, keep focus states
  visible, and support `prefers-reduced-motion`.

## Security

Do not open a public issue for a security problem. Follow the
[security policy](https://github.com/Streams-Hq/stanza-app/blob/main/SECURITY.md)
and report privately.

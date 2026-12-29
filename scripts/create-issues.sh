#!/usr/bin/env bash
# Creates the Stanza App contributor backlog (Drips Wave + good first issues).
# Contract issues live in the companion core repo, Streams-Hq/stanza-core.
#
#   gh auth login
#   REPO=Streams-Hq/stanza-app ./scripts/create-issues.sh
#
# Use DRY_RUN=true to print instead of creating.
set -euo pipefail

REPO="${REPO:-Streams-Hq/stanza-app}"
DRY_RUN="${DRY_RUN:-false}"

command -v gh >/dev/null 2>&1 || {
  echo "GitHub CLI (gh) is required: https://cli.github.com" >&2
  exit 1
}

label() {
  gh label create "$1" --repo "$REPO" --color "$2" --description "$3" --force >/dev/null 2>&1 || true
}

if [[ "$DRY_RUN" != "true" ]]; then
  label "Stellar Wave" "7B3FE4" "Scoped for the Stellar Drips Wave program"
  label "good first issue" "7057ff" "Small, well-bounded change"
  label "complexity: low" "0E8A16" "A few hours"
  label "complexity: mid" "FBCA04" "A day or two"
  label "complexity: high" "B60205" "Several days, design involved"
  label "sdk" "1D76DB" "TypeScript SDK"
  label "indexer" "006B75" "Event indexer and REST API"
  label "web" "C5DEF5" "Next.js application"
  label "docs" "D4C5F9" "Documentation"
  label "testing" "BFD4F2" "Tests and CI"
fi

issue() {
  local title="$1"
  local labels="$2"
  local body="$3"
  if [[ "$DRY_RUN" == "true" ]]; then
    printf '\n[dry-run] %s\nlabels: %s\n' "$title" "$labels"
  else
    gh issue create --repo "$REPO" --title "$title" --body "$body" --label "$labels"
  fi
}

issue "sdk: publish the package to npm with dual ESM/CJS output" \
"sdk,Stellar Wave,complexity: low" \
"$(cat <<'EOF'
**Context.** `@stanza/sdk` is workspace-only today, so external apps must copy
it. Consumers need a normal npm package.

**Task.** Configure `tsup` (or two `tsc` targets) to emit ESM + CJS + `.d.ts`,
set `exports`, `files`, and `publishConfig`, add a `prepublishOnly` build, and
document install/usage in `docs/developers/sdk.md`. Keep the package names and
contract ABI unchanged.

**Acceptance**
- `npm pack` contains only `dist` + README + LICENSE.
- Both `import` and `require` work in a scratch project.
- CI builds the package on every PR.
EOF
)"

issue "sdk: add a waitForTransaction helper" \
"sdk,Stellar Wave,complexity: low" \
"$(cat <<'EOF'
**Context.** Every caller re-implements the send/poll loop (the web app does it
in `apps/web/src/lib/stellar.ts`).

**Task.** Add `waitForTransaction(hash, { attempts, intervalMs })` (or
`submitAndWait(signedXdr)`) that polls `getTransaction` with backoff and returns
a typed result, throwing a descriptive error on `FAILED` or timeout.

**Acceptance**
- Unit tests with a stubbed RPC server (no network).
- The web app uses the helper instead of its local loop.
- Documented in the SDK reference.
EOF
)"

issue "sdk: React hooks package for plans and subscriptions" \
"sdk,complexity: mid" \
"$(cat <<'EOF'
**Context.** The app composes reads by hand in each page.

**Task.** Add `packages/react` (`@stanza/react`) exposing:

- `usePlan(client, planId)` and `useSubscription(client, subId)`
- `useDueCycles(plan, sub)` with a one-second tick
- `useAllowance(token, owner, spender)`

**Acceptance**
- No data-fetching dependency required; plain hooks with abort handling.
- SSR-safe (no `window` at module scope).
- Tests with `@testing-library/react`.
- The web app migrates at least one page to the hooks.
EOF
)"

issue "sdk: decode events from the upgraded core contract topics" \
"sdk,Stellar Wave,complexity: low" \
"$(cat <<'EOF'
**Context.** The core contract in `Streams-Hq/stanza-core` now publishes events
with the `#[contractevent]` macro: one fixed topic (`plan_new`, `sub_new`,
`charged`, `paused`, `resumed`, `canceled`, `plan_act`) and a typed data map.

**Task.** Add unit tests that decode events built from real contract event XDR
(or representative maps) for every topic, including the new paused, resumed,
and canceled payloads. Confirm `EVENT_TOPIC_TO_KIND` and `parseStanzaEvent` stay
in sync with the core contract and the indexer.

**Acceptance**
- Every topic has a decoding test.
- Unknown topics still return `null`.
- `pnpm --filter @stanza/sdk test` passes.
EOF
)"

issue "indexer: idempotent event ingestion and replay tests" \
"indexer,Stellar Wave,complexity: mid" \
"$(cat <<'EOF'
**Context.** Restarts resume from the stored cursor, but re-processing the same
event (crash between write and cursor update) can double-insert charges.

**Task.** Make ingestion idempotent using a unique constraint on
`(ledger, tx_hash, event_type, sub_id)` and `INSERT OR IGNORE`. Add tests that
replay the same batch twice and assert counts are unchanged.

**Acceptance**
- Replay of any prefix produces the same database state.
- `GET /api/subscriptions/:id/charges` never duplicates a charge.
- Migration note for existing SQLite files.
EOF
)"

issue "indexer: Postgres adapter alongside SQLite" \
"indexer,complexity: mid" \
"$(cat <<'EOF'
**Context.** SQLite requires a persistent disk and single-writer host. Many
managed Node hosts prefer Postgres.

**Task.** Introduce a storage interface with two implementations: the current
SQLite one and a Postgres one selected by `DATABASE_URL`. Keep the REST contract
identical.

**Acceptance**
- Same API responses from both backends (contract tests against each).
- Schema migration script or `CREATE TABLE IF NOT EXISTS` bootstrap.
- Deployment docs updated with a Postgres option.
EOF
)"

issue "indexer: publish an OpenAPI schema" \
"indexer,docs,complexity: low" \
"$(cat <<'EOF'
**Context.** The REST API is documented by hand in MkDocs.

**Task.** Add an OpenAPI 3.1 document generated from the Express routes (or
maintained as `indexer/openapi.yaml` with a CI check that every documented route
exists). Serve it at `GET /openapi.json` and render it in the docs.

**Acceptance**
- Schema validates with `swagger-cli validate`.
- CI fails if a route is missing from the schema.
- `docs/developers/api.md` links to the schema.
EOF
)"

issue "web: allowance expiry and low-allowance warnings" \
"web,Stellar Wave,complexity: low" \
"$(cat <<'EOF'
**Context.** A subscriber only discovers an expired allowance when a charge
fails.

**Task.** On the subscription page, compare the approved allowance with the
remaining cycles and the allowance's expiry ledger. Show an inline warning and a
one-click top-up when fewer than two cycles are covered, or when the allowance
expires before the next charge.

**Acceptance**
- Handles tokens without an `allowance` method gracefully.
- Copy explains the consequence in plain language.
- No layout shift on mobile.
EOF
)"

issue "web: merchant charge queue with batch settlement" \
"web,complexity: mid" \
"$(cat <<'EOF'
**Context.** The keeper tab lists due subscriptions one card at a time.

**Task.** Build a queue view that groups due subscriptions by plan, lets the
merchant select many, and settles them sequentially with per-item status and a
final summary.

**Acceptance**
- Partial failures are visible per subscription, not a single alert.
- Refreshes on-chain state after each settlement.
- Works without the indexer (falls back to `plansOf` + `subsOfPlan`).
EOF
)"

issue "web: CSV export of settlements for accounting" \
"web,complexity: low" \
"$(cat <<'EOF'
**Context.** Merchants need a record for bookkeeping.

**Task.** Add an export button on a plan page that downloads a CSV of charges:
subscription id, subscriber, amount in base units and decimal, cycle number,
ledger, closed-at timestamp, tx hash.

**Acceptance**
- Filename includes the plan id and date range.
- Amounts are exported as exact decimal strings (no floats).
- Uses indexer data when available, with a notice when the API is offline.
EOF
)"

issue "web: responsive and accessibility pass" \
"web,good first issue,Stellar Wave,complexity: low" \
"$(cat <<'EOF'
**Context.** The app is desktop-first; several panels assume wide screens.

**Task.** Audit the dashboard, create-plan, plan, and subscription pages at
360px, 768px, and 1280px. Fix overflow, tap targets, table wrapping, and focus
states. Add `aria-live` to transaction notices and label every form control.

**Acceptance**
- No horizontal scroll at 360px.
- Keyboard-only flow works end to end.
- Lighthouse accessibility ≥ 95 on the four pages.
EOF
)"

issue "docs: 3-minute walkthrough video and README GIF" \
"docs,good first issue,Stellar Wave,complexity: low" \
"$(cat <<'EOF'
**Context.** Reviewers and new contributors cannot see the product without
running it.

**Task.** Record a walkthrough on testnet: publish a plan, subscribe from a
second account, charge a cycle, pause, resume, cancel. Add a GIF to the README
and embed the video in `docs/index.md`.

**Acceptance**
- Under 3 minutes, no audio required, captions for key steps.
- Assets stored in `docs/assets/` with a source link.
EOF
)"

issue "docs: architecture and data-flow diagrams for the app" \
"docs,good first issue,complexity: low" \
"$(cat <<'EOF'
**Context.** The docs explain the protocol but not how SDK, indexer, and web
app fit together, or how a transaction flows from Freighter to Soroban RPC.

**Task.** Add Mermaid diagrams to `docs/introduction.md` and
`docs/developers/api.md` covering:

1. SDK → RPC simulation → Freighter sign → submit.
2. Indexer poll → decode → SQLite → REST API.
3. Indexer fallback: direct RPC reads when the API is offline.

**Acceptance**
- Diagrams render with `mkdocs build --strict`.
- Names match the real packages, files, and endpoints.
EOF
)"

issue "testing: end-to-end flow against a local Soroban network" \
"testing,complexity: high" \
"$(cat <<'EOF'
**Context.** SDK has unit tests, but nothing exercises the real transaction
path (approve → subscribe → charge) with the actual SDK and the built wasm from
`Streams-Hq/stanza-core`.

**Task.** Add a `workflow_dispatch` CI job that starts a local network, builds
or downloads the core contract wasm, deploys it, creates and funds two accounts,
and runs a Node script through the full lifecycle using `@stanza/sdk`.

**Acceptance**
- Job is opt-in (not on every push) and completes in < 10 minutes.
- Asserts balances, subscription state, and emitted events.
- Script lives in `scripts/e2e-local.mjs` and is documented.
EOF
)"

issue "testing: browser smoke tests for the main app pages" \
"testing,Stellar Wave,complexity: mid" \
"$(cat <<'EOF'
**Context.** The CI job builds the web app but never opens it.

**Task.** Add Playwright tests that load the dashboard, plan, create-plan, and
subscription pages against a mocked indexer/RPC (no wallet extension needed).
Check that plans render, due counts appear, and configuration errors are shown
when the contract id is empty.

**Acceptance**
- Tests run headless in CI in < 2 minutes.
- No live network calls; fixtures cover active, paused, canceled, completed.
- Failure screenshots are uploaded as CI artifacts.
EOF
)"

issue "sdk: add unit tests for XDR encoders, parsers, and error codes" \
"sdk,testing,good first issue,complexity: low" \
"$(cat <<'EOF'
**Context.** The SDK tests cover billing math and event decoding, but the XDR
encoders, `parsePlanScVal` / `parseSubscriptionScVal`, and `CONTRACT_ERRORS`
have no direct tests, so an ABI drift from `stanza-core` would slip through.

**Task.** Add tests for `addressToScVal`, `u64ToScVal`, `u32ToScVal`,
`i128ToScVal`, `boolToScVal`, both record parsers (snake_case and camelCase
maps), `toSubStatus`, and the full error-code table (codes 1–10).

**Acceptance**
- Every exported helper and parser has a happy-path and a failure test.
- `CONTRACT_ERRORS` covers all 10 core error codes with readable messages.
- `pnpm --filter @stanza/sdk test` passes with no network access.
EOF
)"

issue "sdk: add paginated event fetching with a durable cursor" \
"sdk,Stellar Wave,complexity: mid" \
"$(cat <<'EOF'
**Context.** `StanzaClient.getEvents(startLedger, limit)` makes one RPC call.
A keeper or dashboard that needs full history must page manually and keep its
own cursor; a gap or duplicate is easy to miss.

**Task.** Add an async iterator or `getEventsPage({ cursor, limit })` helper
that follows Soroban RPC pagination, returns the next cursor, skips undecodable
events safely, and stops at the latest ledger. Add a small backoff for
`startLedger` range errors from RPC.

**Acceptance**
- Works across multiple pages with a stubbed RPC server (no network).
- Never returns duplicate (ledger, txHash, topic) events across pages.
- Documented in `docs/developers/sdk.md` with a keeper loop example.
EOF
)"

issue "indexer: add REST API integration tests with in-memory SQLite" \
"indexer,testing,Stellar Wave,complexity: mid" \
"$(cat <<'EOF'
**Context.** `db.ts` and `server.ts` have no automated tests. Regressions in
pagination, due-queue filtering, or 404/400 handling ship unseen.

**Task.** Add a test suite using `node:test` (or the existing test setup) with a
temporary SQLite file, seed plans/subscriptions/charges/events, and assert every
route in `docs/developers/api.md`: `/health`, `/api/stats`, plans, subscriptions,
`/api/subscriptions/due`, charges, and events. Cover invalid ids (400) and
missing records (404).

**Acceptance**
- Tests run without a live network or RPC.
- Due-queue tests cover active/paused/canceled/completed and capped plans.
- `pnpm --filter @stanza/indexer test` is wired and runs in CI.
EOF
)"

issue "indexer: fail fast on bad config and retry RPC errors with backoff" \
"indexer,complexity: mid" \
"$(cat <<'EOF'
**Context.** A missing `STANZA_CONTRACT_ID` currently makes the poller spin
forever, and a transient RPC failure retries immediately every 3 seconds with
no log context.

**Task.** Validate config on startup (contract id format, RPC URL, numeric port)
and exit with a clear message when invalid. Add exponential backoff with jitter
for RPC errors, reset it after a successful poll, and log structured JSON lines
with `level`, `event`, and context fields.

**Acceptance**
- Bad env fails fast with a readable error and exit code 1.
- Backoff is capped and resets after success; tested with a stubbed server.
- Logs include poll errors, ledger progress, and processed event counts.
EOF
)"

issue "web: build a searchable, filterable Explore page" \
"web,Stellar Wave,complexity: mid" \
"$(cat <<'EOF'
**Context.** The dashboard only lists the most recent plans and has no search,
filter, or sort, so finding a plan by asset, price, or merchant is hard.

**Task.** Add an `Explore` page that loads plans from the indexer with direct
RPC fallback, supports text search (merchant or token address), asset filter
(XLM vs custom), active-only toggle, sorting (newest, price, period), and
pagination.

**Acceptance**
- Filters and sort work without the indexer using the latest plans.
- Empty and error states are clear; loading states do not shift layout.
- Mobile layout at 360px has no horizontal scroll.
EOF
)"

issue "web: guard wrong network, account switches, and missing Freighter" \
"web,good first issue,Stellar Wave,complexity: low" \
"$(cat <<'EOF'
**Context.** Users on the wrong Freighter network or with Freighter missing see
generic transaction failures, and switching accounts mid-flow can submit a
transaction from an unexpected address.

**Task.** Detect Freighter availability and network on connect, show a clear
setup panel with the expected network passphrase, and listen for account or
network changes. Pause actions and show a reconnect prompt when the active
network or account changes.

**Acceptance**
- Missing Freighter shows install steps instead of a broken connect button.
- Wrong network shows a switch-to-testnet message before any transaction.
- Account switch updates the displayed address and cancels stale prepared txs.
EOF
)"

issue "docs: add an SDK integration cookbook for merchants and keepers" \
"docs,good first issue,Stellar Wave,complexity: low" \
"$(cat <<'EOF'
**Context.** The SDK reference lists methods, but there is no end-to-end code
sample showing how an external app builds, signs, and submits a plan, approval,
subscription, or charge transaction.

**Task.** Add `docs/developers/cookbook.md` with runnable TypeScript examples
for (1) publishing a plan, (2) subscriber approve + subscribe, (3) a keeper loop
that charges due subscriptions, and (4) checking allowance and topping it up.
Include a short `scripts/example-keeper.mjs` that reads env vars and prints due
subscriptions from the indexer.

**Acceptance**
- Samples use only `@stanza/sdk` and `@stellar/stellar-sdk` public APIs.
- `mkdocs build --strict` passes and the page is in `mkdocs.yml` nav.
- Every code block has complete imports and lists required env vars.
EOF
)"

echo
echo "Done. Backlog created for ${REPO}."

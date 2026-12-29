# Rebase prompt: `Streams-Hq/soroban-sentinel` → `Streams-Hq/stanza-core`

You are rebasing the repository **`Streams-Hq/soroban-sentinel`** into
**`Streams-Hq/stanza-core`**: the core protocol repository of **Stanza**,
non-custodial recurring subscriptions on Stellar Soroban.

Read this whole prompt first, then do the work in the repository.

## 1. Goal and repository relationship

Stanza is one product split across two related repositories in the `Streams-Hq`
organization, along the protocol/application boundary:

| Repository | Role | Contents |
| --- | --- | --- |
| **`Streams-Hq/stanza-core`** (target of this prompt) | **Core protocol** | The Soroban contract (`contracts/stanza`), 15 Rust unit tests, the protocol and contract reference docs, the testnet deployment record, and the deploy script |
| **`Streams-Hq/stanza-app`** (already rebased) | **Application** | `@stanza/sdk` (`packages/sdk`), `@stanza/indexer` (Express + SQLite), the Next.js web app (`apps/web`), and the user/developer docs |

The two repositories connect through one value: the deployed contract id in
`deployments/testnet.json` (consumed by the app as
`NEXT_PUBLIC_STANZA_CONTRACT_ID` in `apps/web/.env.example` and
`STANZA_CONTRACT_ID` in `indexer/.env.example`). The app also mirrors this
repo's ABI in `packages/sdk`:

- error codes → `packages/sdk/src/client.ts` (`CONTRACT_ERRORS`)
- event names and payloads → `packages/sdk/src/types.ts` and
  `packages/sdk/src/events.ts`
- record fields → `packages/sdk/src/xdr.ts`

Keep the ABI identical to what the app already expects unless this prompt says
otherwise. If you change an error code, event name, field name, or function
signature, also say so in your summary so a matching `stanza-app` PR can be
opened.

### What is currently in `Streams-Hq/soroban-sentinel`

A Soroban TTL monitoring tool: `contracts/registry` (a watchlist contract built
with `soroban-sdk` 28), `packages/cli` and `packages/sdk` (TTL scan tooling),
`site/` (static HTML docs), `prompts/` (old coding-agent prompts), `docs/`
(ARCHITECTURE, CLI, CONTRACT_SPEC, DEPLOYMENT, ROADMAP, SUBMISSION),
`deployments.json`, `scripts/deploy.ts`, `scripts/create-issues.sh`,
`scripts/setup-repo.sh`, a root `Cargo.toml`/`Cargo.lock`, `Makefile`,
`tsconfig.json`, `package.json`/`package-lock.json`, and workflows
(`ci.yml`, `pages.yml`, `sentinel.yml`).

**Remove all of that product.** Keep only `LICENSE` (MIT). Git history keeps
the old files; the working tree, docs, CI, and metadata must describe only
Stanza Core. Do not leave sentinel-contract, CLI, watchlist, or TTL-monitor
references anywhere in the files, README, docs, scripts, workflows, package
metadata, or repository settings.

## 2. Names and metadata

- GitHub repository: **`Streams-Hq/stanza-core`** (renamed from `soroban-sentinel`).
- Docs site: **`https://streams-hq.github.io/stanza-core/`**.
- Contract crate: package `stanza-subscriptions`, path `contracts/stanza`.
- Wasm artifact: `contracts/stanza/target/wasm32v1-none/release/stanza_subscriptions.wasm`.
- Network: Stellar testnet (`Test SDF Network ; September 2015`).
- Description: `Stanza core: non-custodial recurring subscriptions on Stellar Soroban`.
- Topics: `stellar`, `soroban`, `smart-contracts`, `rust`, `subscriptions`.

## 3. Latest Stellar developer build guide (December 2026)

Build the contract exactly per the current Stellar developer docs:

| Requirement | Value |
| --- | --- |
| Soroban Rust SDK | `soroban-sdk = "30.1.0"` (protocol 30) |
| Stellar CLI | `stellar-cli` **30.1.0+** (major version must be ≥ the SDK major) |
| Rust toolchain | Rust **stable** (current stable 1.101.0). The docs require ≥ 1.91.0, but `stellar-cli` 30.1.0 refuses to build with Rust 1.81, 1.82, 1.83, and **1.91.0** — so use 1.92+ / current stable. Pin `channel = "stable"`. |
| Wasm target | `wasm32v1-none` (install with `rustup target add wasm32v1-none`) |
| Build command | `stellar contract build` (CLI 30.1.0 optimizes wasm by default; **never** use `cargo build --target wasm32v1-none`, which soroban-sdk 30 rejects) |
| Events | `#[contractevent(topics = ["..."])]` and `.publish(&env)`, not the deprecated `Events::publish` |
| JS SDK (deploy script) | `@stellar/stellar-sdk` `^17.4.0` (latest) |
| Error/test conventions | Keep `#[contracterror]` codes 1–10 stable; checked arithmetic; checks-effects-interactions; persistent TTL extended on every read/write |

Test order in CI follows the Stellar testing guide: install Rust + wasm target,
install Stellar CLI, run `stellar contract build`, then `cargo test`, and run
`cargo fmt --check` before or after.

## 4. Steps

1. Delete every sentinel-only file and directory listed in §1 (including
   `.github/workflows/sentinel.yml`, `.github/workflows/pages.yml`,
   `contracts/registry`, `packages/`, `site/`, `prompts/`, `docs/`,
   `deployments.json`, old scripts, root `Cargo.toml`/`Cargo.lock`, `Makefile`,
   `package-lock.json`, `tsconfig.json`, old `package.json`, `.env.example`,
   old `change.md`, old `.gitignore`).
2. Create the target layout:

```text
stanza-core/
├── contracts/
│   └── stanza/
│       ├── Cargo.toml
│       ├── rust-toolchain.toml
│       ├── src/
│       │   ├── lib.rs
│       │   └── test.rs
│       │   └── test_snapshots/      # generated by cargo test
├── deployments/
│   └── testnet.json
├── docs/
│   ├── index.md
│   ├── introduction.md
│   ├── protocol.md
│   ├── contract-reference.md
│   ├── contributing.md
│   └── developers/
│       ├── local-setup.md
│       └── deployment.md
├── scripts/
│   ├── deploy-testnet.mjs
│   ├── create-issues.sh
│   └── setup-repo-settings.sh
├── .github/
│   └── workflows/
│       ├── ci.yml
│       └── docs.yml
├── rust-toolchain.toml
├── package.json
├── requirements-docs.txt
├── mkdocs.yml
├── README.md
├── CONTRIBUTING.md
├── SECURITY.md
├── LICENSE
└── .gitignore
```

3. Create the files in §5 with the exact contents given.
4. Create the docs, CI, scripts, and metadata described in §6–§10.
5. Run the build and test verification in §11 and fix anything that fails.
6. Deploy the upgraded wasm to Stellar testnet, seed the demo plan and
   subscription, and write the complete new `deployments/testnet.json` (§8).
7. Update all core docs, README values, and examples with the new contract id
   and wasm hash, then open the matching `stanza-app` update PR (§8, §12).
8. Rename and update the GitHub repository with the commands in §12.

## 5. Exact files to create

### `contracts/stanza/Cargo.toml`

```toml
[package]
name = "stanza-subscriptions"
version = "0.1.0"
edition = "2021"
description = "Stanza: non-custodial recurring subscriptions on Stellar Soroban"
license = "MIT"
publish = false

[lib]
crate-type = ["cdylib", "rlib"]

[profile.release]
opt-level = "z"
overflow-checks = true
debug = 0
strip = "symbols"
debug-options = false
lto = true

[features]
default = []

[dependencies]
soroban-sdk = "30.1.0"

[dev-dependencies]
soroban-sdk = { version = "30.1.0", features = ["testutils"] }
```

### `contracts/stanza/rust-toolchain.toml` (also write the same file at repo root as `rust-toolchain.toml`)

```toml
[toolchain]
channel = "stable"
targets = ["wasm32v1-none"]
components = ["rustfmt"]
profile = "minimal"
```

The root copy matters because `stellar contract build --manifest-path contracts/stanza/Cargo.toml`
runs Cargo from the repository root, and rustup picks the toolchain file by
walking up from the working directory.

### `contracts/stanza/src/lib.rs`

```rust
#![no_std]

//! Stanza — non-custodial recurring subscriptions on Stellar.
//!
//! A merchant publishes a [`Plan`] (token, price per cycle, cycle length, trial,
//! optional cycle cap). A subscriber approves a SEP-41 allowance to this
//! contract and calls `subscribe`, which creates a [`Subscription`] record.
//! After that, **anyone** can call `charge` once a cycle is due: the contract
//! pulls exactly one cycle's price from the subscriber with `transfer_from`.
//!
//! Funds never sit in the contract. The subscriber's money stays in their own
//! wallet between charges, so cancelling is unilateral and immediate.

use soroban_sdk::{
    contract, contracterror, contractevent, contractimpl, contracttype, token, Address, Env, Vec,
};

/// Ledgers are ~5s. Rent is pre-paid so a live subscription is never archived.
const DAY_IN_LEDGERS: u32 = 17_280;
const TTL_THRESHOLD: u32 = DAY_IN_LEDGERS * 30;
const TTL_EXTEND: u32 = DAY_IN_LEDGERS * 120;

#[contracttype]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum SubStatus {
    Active = 0,
    Paused = 1,
    Canceled = 2,
    Completed = 3,
}

/// A merchant's reusable billing template.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Plan {
    pub id: u64,
    pub merchant: Address,
    /// SEP-41 token contract (a SAC or any Soroban token).
    pub token: Address,
    /// Amount pulled per cycle, in the token's base unit.
    pub amount: i128,
    /// Cycle length in seconds.
    pub period: u64,
    /// Seconds billed at zero cost before the first charge.
    pub trial_period: u64,
    /// Hard cap on paid cycles. `0` means no cap.
    pub max_cycles: u32,
    /// Merchants can retire a plan; existing subscriptions then stop billing.
    pub active: bool,
}

/// One subscriber's enrolment in a plan.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Subscription {
    pub id: u64,
    pub plan_id: u64,
    pub subscriber: Address,
    pub started_at: u64,
    /// Timestamp of the next billable cycle.
    pub next_charge_at: u64,
    pub cycles_charged: u32,
    pub total_paid: i128,
    pub status: SubStatus,
}

#[contractevent(topics = ["plan_new"])]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct PlanCreated {
    pub plan_id: u64,
    pub merchant: Address,
    pub token: Address,
    pub amount: i128,
    pub period: u64,
    pub trial_period: u64,
    pub max_cycles: u32,
}

#[contractevent(topics = ["sub_new"])]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Subscribed {
    pub sub_id: u64,
    pub plan_id: u64,
    pub subscriber: Address,
    pub next_charge_at: u64,
}

#[contractevent(topics = ["charged"])]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Charged {
    pub sub_id: u64,
    pub plan_id: u64,
    pub subscriber: Address,
    pub merchant: Address,
    pub amount: i128,
    pub cycles_charged: u32,
    pub next_charge_at: u64,
    pub total_paid: i128,
}

#[contractevent(topics = ["paused"])]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct SubscriptionPaused {
    pub sub_id: u64,
    pub plan_id: u64,
    pub subscriber: Address,
    pub status: SubStatus,
    pub next_charge_at: u64,
}

#[contractevent(topics = ["resumed"])]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct SubscriptionResumed {
    pub sub_id: u64,
    pub plan_id: u64,
    pub subscriber: Address,
    pub status: SubStatus,
    pub next_charge_at: u64,
}

#[contractevent(topics = ["canceled"])]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct SubscriptionCanceled {
    pub sub_id: u64,
    pub plan_id: u64,
    pub subscriber: Address,
    pub status: SubStatus,
    pub next_charge_at: u64,
}

#[contractevent(topics = ["plan_act"])]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct PlanStatusChanged {
    pub plan_id: u64,
    pub merchant: Address,
    pub active: bool,
}

#[contracttype]
pub enum DataKey {
    Plan(u64),
    Sub(u64),
    NextPlanId,
    NextSubId,
    MerchantPlans(Address),
    SubscriberSubs(Address),
    PlanSubs(u64),
}

#[contracterror]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum Error {
    PlanNotFound = 1,
    SubNotFound = 2,
    InvalidAmount = 3,
    InvalidPeriod = 4,
    PlanInactive = 5,
    SubNotActive = 6,
    NotDue = 7,
    CycleLimitReached = 8,
    MathOverflow = 9,
    NotSubscriber = 10,
}

#[contract]
pub struct StanzaContract;

impl StanzaContract {
    fn load_plan(env: &Env, plan_id: u64) -> Result<Plan, Error> {
        let key = DataKey::Plan(plan_id);
        let plan: Plan = env
            .storage()
            .persistent()
            .get(&key)
            .ok_or(Error::PlanNotFound)?;
        env.storage()
            .persistent()
            .extend_ttl(&key, TTL_THRESHOLD, TTL_EXTEND);
        Ok(plan)
    }

    fn store_plan(env: &Env, plan: &Plan) {
        let key = DataKey::Plan(plan.id);
        env.storage().persistent().set(&key, plan);
        env.storage()
            .persistent()
            .extend_ttl(&key, TTL_THRESHOLD, TTL_EXTEND);
    }

    fn load_sub(env: &Env, sub_id: u64) -> Result<Subscription, Error> {
        let key = DataKey::Sub(sub_id);
        let sub: Subscription = env
            .storage()
            .persistent()
            .get(&key)
            .ok_or(Error::SubNotFound)?;
        env.storage()
            .persistent()
            .extend_ttl(&key, TTL_THRESHOLD, TTL_EXTEND);
        Ok(sub)
    }

    fn store_sub(env: &Env, sub: &Subscription) {
        let key = DataKey::Sub(sub.id);
        env.storage().persistent().set(&key, sub);
        env.storage()
            .persistent()
            .extend_ttl(&key, TTL_THRESHOLD, TTL_EXTEND);
    }

    fn next_plan_id(env: &Env) -> u64 {
        env.storage()
            .instance()
            .get(&DataKey::NextPlanId)
            .unwrap_or(0)
    }

    fn next_sub_id(env: &Env) -> u64 {
        env.storage()
            .instance()
            .get(&DataKey::NextSubId)
            .unwrap_or(0)
    }

    fn push_index(env: &Env, key: DataKey, id: u64) {
        let mut ids: Vec<u64> = env
            .storage()
            .persistent()
            .get(&key)
            .unwrap_or_else(|| Vec::new(env));
        ids.push_back(id);
        env.storage().persistent().set(&key, &ids);
        env.storage()
            .persistent()
            .extend_ttl(&key, TTL_THRESHOLD, TTL_EXTEND);
    }

    fn read_index(env: &Env, key: DataKey) -> Vec<u64> {
        env.storage()
            .persistent()
            .get(&key)
            .unwrap_or_else(|| Vec::new(env))
    }
}

#[contractimpl]
impl StanzaContract {
    /// Publish a plan. `amount` is charged per `period` seconds; `max_cycles`
    /// of `0` means the plan bills until cancelled.
    ///
    /// Emits a `plan_new` event whose body carries the new `plan_id`.
    pub fn create_plan(
        env: Env,
        merchant: Address,
        token: Address,
        amount: i128,
        period: u64,
        trial_period: u64,
        max_cycles: u32,
    ) -> Result<u64, Error> {
        merchant.require_auth();

        if amount <= 0 {
            return Err(Error::InvalidAmount);
        }
        if period == 0 {
            return Err(Error::InvalidPeriod);
        }

        let plan_id = Self::next_plan_id(&env);

        let plan = Plan {
            id: plan_id,
            merchant: merchant.clone(),
            token: token.clone(),
            amount,
            period,
            trial_period,
            max_cycles,
            active: true,
        };
        Self::store_plan(&env, &plan);
        env.storage()
            .instance()
            .set(&DataKey::NextPlanId, &(plan_id + 1));
        Self::push_index(&env, DataKey::MerchantPlans(merchant.clone()), plan_id);

        PlanCreated {
            plan_id,
            merchant,
            token,
            amount,
            period,
            trial_period,
            max_cycles,
        }
        .publish(&env);

        Ok(plan_id)
    }

    /// Retire or re-enable a plan. Only the merchant can do this, and retiring a
    /// plan never alters money already moved — it only stops future charges.
    pub fn set_plan_active(env: Env, plan_id: u64, active: bool) -> Result<(), Error> {
        let mut plan = Self::load_plan(&env, plan_id)?;
        plan.merchant.require_auth();

        plan.active = active;
        Self::store_plan(&env, &plan);

        PlanStatusChanged {
            plan_id,
            merchant: plan.merchant,
            active,
        }
        .publish(&env);

        Ok(())
    }

    /// Enrol the caller in a plan. The caller must have already approved this
    /// contract as a spender on the plan's token for at least one cycle.
    pub fn subscribe(env: Env, subscriber: Address, plan_id: u64) -> Result<u64, Error> {
        subscriber.require_auth();

        let plan = Self::load_plan(&env, plan_id)?;
        if !plan.active {
            return Err(Error::PlanInactive);
        }

        let now = env.ledger().timestamp();
        let next_charge_at = now
            .checked_add(plan.trial_period)
            .ok_or(Error::MathOverflow)?;

        let sub_id = Self::next_sub_id(&env);
        let sub = Subscription {
            id: sub_id,
            plan_id,
            subscriber: subscriber.clone(),
            started_at: now,
            next_charge_at,
            cycles_charged: 0,
            total_paid: 0,
            status: SubStatus::Active,
        };

        Self::store_sub(&env, &sub);
        env.storage()
            .instance()
            .set(&DataKey::NextSubId, &(sub_id + 1));
        Self::push_index(&env, DataKey::SubscriberSubs(subscriber.clone()), sub_id);
        Self::push_index(&env, DataKey::PlanSubs(plan_id), sub_id);

        Subscribed {
            sub_id,
            plan_id,
            subscriber,
            next_charge_at,
        }
        .publish(&env);

        Ok(sub_id)
    }

    /// Bill exactly one due cycle. Permissionless: a merchant, the subscriber,
    /// or an unrelated keeper can all call it. The contract is only ever the
    /// spender of the allowance the subscriber granted it.
    pub fn charge(env: Env, sub_id: u64) -> Result<(), Error> {
        let mut sub = Self::load_sub(&env, sub_id)?;
        let plan = Self::load_plan(&env, sub.plan_id)?;

        if sub.status != SubStatus::Active {
            return Err(Error::SubNotActive);
        }
        if !plan.active {
            return Err(Error::PlanInactive);
        }
        if plan.max_cycles != 0 && sub.cycles_charged >= plan.max_cycles {
            return Err(Error::CycleLimitReached);
        }

        let now = env.ledger().timestamp();
        if now < sub.next_charge_at {
            return Err(Error::NotDue);
        }

        // Effects are written before the token interaction.
        sub.cycles_charged = sub
            .cycles_charged
            .checked_add(1)
            .ok_or(Error::MathOverflow)?;
        sub.total_paid = sub
            .total_paid
            .checked_add(plan.amount)
            .ok_or(Error::MathOverflow)?;
        sub.next_charge_at = sub
            .next_charge_at
            .checked_add(plan.period)
            .ok_or(Error::MathOverflow)?;

        if plan.max_cycles != 0 && sub.cycles_charged >= plan.max_cycles {
            sub.status = SubStatus::Completed;
        }

        Self::store_sub(&env, &sub);

        token::Client::new(&env, &plan.token).transfer_from(
            &env.current_contract_address(),
            &sub.subscriber,
            &plan.merchant,
            &plan.amount,
        );

        Charged {
            sub_id,
            plan_id: sub.plan_id,
            subscriber: sub.subscriber.clone(),
            merchant: plan.merchant,
            amount: plan.amount,
            cycles_charged: sub.cycles_charged,
            next_charge_at: sub.next_charge_at,
            total_paid: sub.total_paid,
        }
        .publish(&env);

        Ok(())
    }

    /// Subscriber-initiated pause. No further cycles are billable until resume.
    pub fn pause(env: Env, sub_id: u64) -> Result<(), Error> {
        let mut sub = Self::load_sub(&env, sub_id)?;
        sub.subscriber.require_auth();

        if sub.status != SubStatus::Active {
            return Err(Error::SubNotActive);
        }

        sub.status = SubStatus::Paused;
        Self::store_sub(&env, &sub);

        SubscriptionPaused {
            sub_id,
            plan_id: sub.plan_id,
            subscriber: sub.subscriber,
            status: sub.status,
            next_charge_at: sub.next_charge_at,
        }
        .publish(&env);

        Ok(())
    }

    /// Subscriber-initiated resume. The next cycle starts one full period from
    /// now, so time spent paused is never billed.
    pub fn resume(env: Env, sub_id: u64) -> Result<(), Error> {
        let mut sub = Self::load_sub(&env, sub_id)?;
        sub.subscriber.require_auth();

        if sub.status != SubStatus::Paused {
            return Err(Error::SubNotActive);
        }

        let now = env.ledger().timestamp();
        let plan = Self::load_plan(&env, sub.plan_id)?;

        sub.status = SubStatus::Active;
        sub.next_charge_at = now.checked_add(plan.period).ok_or(Error::MathOverflow)?;
        Self::store_sub(&env, &sub);

        SubscriptionResumed {
            sub_id,
            plan_id: sub.plan_id,
            subscriber: sub.subscriber,
            status: sub.status,
            next_charge_at: sub.next_charge_at,
        }
        .publish(&env);

        Ok(())
    }

    /// Cancel a subscription permanently. Nothing is owed or refunded: the
    /// subscriber's funds were never held by the contract.
    pub fn cancel(env: Env, sub_id: u64) -> Result<(), Error> {
        let mut sub = Self::load_sub(&env, sub_id)?;
        sub.subscriber.require_auth();

        if sub.status == SubStatus::Canceled {
            return Err(Error::SubNotActive);
        }

        sub.status = SubStatus::Canceled;
        Self::store_sub(&env, &sub);

        SubscriptionCanceled {
            sub_id,
            plan_id: sub.plan_id,
            subscriber: sub.subscriber,
            status: sub.status,
            next_charge_at: sub.next_charge_at,
        }
        .publish(&env);

        Ok(())
    }

    pub fn get_plan(env: Env, plan_id: u64) -> Result<Plan, Error> {
        Self::load_plan(&env, plan_id)
    }

    pub fn get_subscription(env: Env, sub_id: u64) -> Result<Subscription, Error> {
        Self::load_sub(&env, sub_id)
    }

    /// True when a charge would succeed right now.
    pub fn is_due(env: Env, sub_id: u64) -> Result<bool, Error> {
        let sub = Self::load_sub(&env, sub_id)?;
        let plan = Self::load_plan(&env, sub.plan_id)?;

        let billable = sub.status == SubStatus::Active
            && plan.active
            && (plan.max_cycles == 0 || sub.cycles_charged < plan.max_cycles);

        Ok(billable && env.ledger().timestamp() >= sub.next_charge_at)
    }

    /// How many cycles are billable right now (backlog included), capped by the
    /// plan's `max_cycles`. A keeper loop uses this to drain a backlog.
    pub fn cycles_due(env: Env, sub_id: u64) -> Result<u32, Error> {
        let sub = Self::load_sub(&env, sub_id)?;
        let plan = Self::load_plan(&env, sub.plan_id)?;

        if sub.status != SubStatus::Active || !plan.active {
            return Ok(0);
        }
        if plan.max_cycles != 0 && sub.cycles_charged >= plan.max_cycles {
            return Ok(0);
        }

        let now = env.ledger().timestamp();
        if now < sub.next_charge_at {
            return Ok(0);
        }

        let elapsed = now - sub.next_charge_at;
        let mut due = elapsed / plan.period + 1;

        if plan.max_cycles != 0 {
            let remaining = (plan.max_cycles - sub.cycles_charged) as u64;
            if due > remaining {
                due = remaining;
            }
        }
        if due > u32::MAX as u64 {
            due = u32::MAX as u64;
        }

        Ok(due as u32)
    }

    pub fn plan_count(env: Env) -> u64 {
        Self::next_plan_id(&env)
    }

    pub fn subscription_count(env: Env) -> u64 {
        Self::next_sub_id(&env)
    }

    pub fn plans_of(env: Env, merchant: Address) -> Vec<u64> {
        Self::read_index(&env, DataKey::MerchantPlans(merchant))
    }

    pub fn subs_of(env: Env, subscriber: Address) -> Vec<u64> {
        Self::read_index(&env, DataKey::SubscriberSubs(subscriber))
    }

    pub fn subs_of_plan(env: Env, plan_id: u64) -> Vec<u64> {
        Self::read_index(&env, DataKey::PlanSubs(plan_id))
    }
}

#[cfg(test)]
mod test;
```

### `contracts/stanza/src/test.rs`

```rust
#![cfg(test)]

use super::*;
use soroban_sdk::{
    testutils::{Address as _, Ledger as _},
    token::{Client as TokenClient, StellarAssetClient},
    Address, Env,
};

const START: u64 = 1_700_000_000;
const PERIOD: u64 = 30 * 24 * 60 * 60; // 30 days
const PRICE: i128 = 5_0000000; // 5 XLM in stroops

fn setup() -> (Env, Address, Address, Address, Address) {
    let env = Env::default();
    env.mock_all_auths();
    env.ledger().set_timestamp(START);

    let admin = Address::generate(&env);
    let merchant = Address::generate(&env);
    let subscriber = Address::generate(&env);

    let sac = env.register_stellar_asset_contract_v2(admin);
    let token = sac.address();
    StellarAssetClient::new(&env, &token).mint(&subscriber, &1_000_0000000i128);

    let contract = env.register(StanzaContract, ());
    (env, contract, token, merchant, subscriber)
}

fn approve(env: &Env, token: &Address, from: &Address, spender: &Address, amount: i128) {
    TokenClient::new(env, token).approve(
        from,
        spender,
        &amount,
        &(env.ledger().sequence() + 100_000),
    );
}

fn new_plan(
    env: &Env,
    contract: &Address,
    merchant: &Address,
    token: &Address,
    max_cycles: u32,
) -> u64 {
    StanzaContractClient::new(env, contract).create_plan(
        merchant,
        token,
        &PRICE,
        &PERIOD,
        &0u64,
        &max_cycles,
    )
}

#[test]
fn creates_plan_with_expected_fields() {
    let (env, contract, token, merchant, _) = setup();
    let client = StanzaContractClient::new(&env, &contract);

    let plan_id = client.create_plan(&merchant, &token, &PRICE, &PERIOD, &86_400u64, &12u32);
    assert_eq!(plan_id, 0);
    assert_eq!(client.plan_count(), 1);

    let plan = client.get_plan(&plan_id);
    assert_eq!(plan.merchant, merchant);
    assert_eq!(plan.token, token);
    assert_eq!(plan.amount, PRICE);
    assert_eq!(plan.period, PERIOD);
    assert_eq!(plan.trial_period, 86_400);
    assert_eq!(plan.max_cycles, 12);
    assert!(plan.active);
}

#[test]
fn rejects_invalid_plan_parameters() {
    let (env, contract, token, merchant, _) = setup();
    let client = StanzaContractClient::new(&env, &contract);

    let err = client
        .try_create_plan(&merchant, &token, &0i128, &PERIOD, &0u64, &0u32)
        .unwrap_err()
        .unwrap();
    assert_eq!(err, Error::InvalidAmount);

    let err = client
        .try_create_plan(&merchant, &token, &PRICE, &0u64, &0u64, &0u32)
        .unwrap_err()
        .unwrap();
    assert_eq!(err, Error::InvalidPeriod);
}

#[test]
fn subscription_starts_and_is_due_immediately_without_trial() {
    let (env, contract, token, merchant, subscriber) = setup();
    let client = StanzaContractClient::new(&env, &contract);
    let plan_id = new_plan(&env, &contract, &merchant, &token, 0);

    let sub_id = client.subscribe(&subscriber, &plan_id);
    assert_eq!(sub_id, 0);
    assert_eq!(client.subscription_count(), 1);

    let sub = client.get_subscription(&sub_id);
    assert_eq!(sub.subscriber, subscriber);
    assert_eq!(sub.plan_id, plan_id);
    assert_eq!(sub.started_at, START);
    assert_eq!(sub.next_charge_at, START);
    assert_eq!(sub.cycles_charged, 0);
    assert_eq!(sub.total_paid, 0);
    assert_eq!(sub.status, SubStatus::Active);
    assert!(client.is_due(&sub_id));
    assert_eq!(client.cycles_due(&sub_id), 1);
}

#[test]
fn trial_period_delays_the_first_charge() {
    let (env, contract, token, merchant, subscriber) = setup();
    let client = StanzaContractClient::new(&env, &contract);
    let plan_id = client.create_plan(&merchant, &token, &PRICE, &PERIOD, &604_800u64, &0u32);

    let sub_id = client.subscribe(&subscriber, &plan_id);
    assert_eq!(
        client.get_subscription(&sub_id).next_charge_at,
        START + 604_800
    );
    assert!(!client.is_due(&sub_id));
    assert_eq!(
        client.try_charge(&sub_id).unwrap_err().unwrap(),
        Error::NotDue
    );
}

#[test]
fn charge_moves_exactly_one_cycle_to_the_merchant() {
    let (env, contract, token, merchant, subscriber) = setup();
    let client = StanzaContractClient::new(&env, &contract);
    let plan_id = new_plan(&env, &contract, &merchant, &token, 0);
    let sub_id = client.subscribe(&subscriber, &plan_id);

    approve(&env, &token, &subscriber, &contract, PRICE * 3);
    client.charge(&sub_id);

    let token_client = TokenClient::new(&env, &token);
    assert_eq!(token_client.balance(&merchant), PRICE);
    assert_eq!(token_client.balance(&subscriber), 1_000_0000000i128 - PRICE);

    let sub = client.get_subscription(&sub_id);
    assert_eq!(sub.cycles_charged, 1);
    assert_eq!(sub.total_paid, PRICE);
    assert_eq!(sub.next_charge_at, START + PERIOD);
    assert_eq!(sub.status, SubStatus::Active);
    assert!(!client.is_due(&sub_id));
}

#[test]
fn charge_is_rejected_before_the_next_cycle() {
    let (env, contract, token, merchant, subscriber) = setup();
    let client = StanzaContractClient::new(&env, &contract);
    let plan_id = new_plan(&env, &contract, &merchant, &token, 0);
    let sub_id = client.subscribe(&subscriber, &plan_id);

    approve(&env, &token, &subscriber, &contract, PRICE * 3);
    client.charge(&sub_id);

    env.ledger().set_timestamp(START + PERIOD - 1);
    assert_eq!(
        client.try_charge(&sub_id).unwrap_err().unwrap(),
        Error::NotDue
    );
}

#[test]
fn keeper_can_drain_a_backlog_one_cycle_at_a_time() {
    let (env, contract, token, merchant, subscriber) = setup();
    let client = StanzaContractClient::new(&env, &contract);
    let plan_id = new_plan(&env, &contract, &merchant, &token, 0);
    let sub_id = client.subscribe(&subscriber, &plan_id);

    approve(&env, &token, &subscriber, &contract, PRICE * 10);

    // Three periods elapse without a charge.
    env.ledger().set_timestamp(START + PERIOD * 3);
    assert_eq!(client.cycles_due(&sub_id), 4);

    for _ in 0..4 {
        client.charge(&sub_id);
    }

    let sub = client.get_subscription(&sub_id);
    assert_eq!(sub.cycles_charged, 4);
    assert_eq!(sub.total_paid, PRICE * 4);
    assert_eq!(sub.next_charge_at, START + PERIOD * 4);
    assert_eq!(TokenClient::new(&env, &token).balance(&merchant), PRICE * 4);
}

#[test]
fn max_cycles_completes_the_subscription() {
    let (env, contract, token, merchant, subscriber) = setup();
    let client = StanzaContractClient::new(&env, &contract);
    let plan_id = new_plan(&env, &contract, &merchant, &token, 2);
    let sub_id = client.subscribe(&subscriber, &plan_id);

    approve(&env, &token, &subscriber, &contract, PRICE * 5);

    client.charge(&sub_id);
    env.ledger().set_timestamp(START + PERIOD);
    client.charge(&sub_id);

    let sub = client.get_subscription(&sub_id);
    assert_eq!(sub.status, SubStatus::Completed);
    assert_eq!(sub.cycles_charged, 2);
    assert!(!client.is_due(&sub_id));
    assert_eq!(client.cycles_due(&sub_id), 0);

    env.ledger().set_timestamp(START + PERIOD * 2);
    assert_eq!(
        client.try_charge(&sub_id).unwrap_err().unwrap(),
        Error::SubNotActive
    );
    assert_eq!(TokenClient::new(&env, &token).balance(&merchant), PRICE * 2);
}

#[test]
fn pause_stops_billing_and_resume_restarts_the_cycle() {
    let (env, contract, token, merchant, subscriber) = setup();
    let client = StanzaContractClient::new(&env, &contract);
    let plan_id = new_plan(&env, &contract, &merchant, &token, 0);
    let sub_id = client.subscribe(&subscriber, &plan_id);

    approve(&env, &token, &subscriber, &contract, PRICE * 5);
    client.pause(&sub_id);

    let sub = client.get_subscription(&sub_id);
    assert_eq!(sub.status, SubStatus::Paused);
    assert!(!client.is_due(&sub_id));

    env.ledger().set_timestamp(START + PERIOD * 2);
    assert_eq!(
        client.try_charge(&sub_id).unwrap_err().unwrap(),
        Error::SubNotActive
    );

    client.resume(&sub_id);
    let sub = client.get_subscription(&sub_id);
    assert_eq!(sub.status, SubStatus::Active);
    assert_eq!(sub.next_charge_at, START + PERIOD * 3);
    assert_eq!(
        client.try_charge(&sub_id).unwrap_err().unwrap(),
        Error::NotDue
    );

    env.ledger().set_timestamp(START + PERIOD * 3);
    client.charge(&sub_id);
    assert_eq!(client.get_subscription(&sub_id).cycles_charged, 1);
}

#[test]
fn cancel_is_permanent_and_stops_billing() {
    let (env, contract, token, merchant, subscriber) = setup();
    let client = StanzaContractClient::new(&env, &contract);
    let plan_id = new_plan(&env, &contract, &merchant, &token, 0);
    let sub_id = client.subscribe(&subscriber, &plan_id);

    approve(&env, &token, &subscriber, &contract, PRICE * 5);
    client.cancel(&sub_id);

    assert_eq!(client.get_subscription(&sub_id).status, SubStatus::Canceled);
    assert_eq!(
        client.try_charge(&sub_id).unwrap_err().unwrap(),
        Error::SubNotActive
    );
    assert_eq!(
        client.try_cancel(&sub_id).unwrap_err().unwrap(),
        Error::SubNotActive
    );

    // Nothing was ever held by the contract, so there is nothing to refund.
    assert_eq!(TokenClient::new(&env, &token).balance(&contract), 0i128);
}

#[test]
fn retiring_a_plan_blocks_new_subscriptions_and_charges() {
    let (env, contract, token, merchant, subscriber) = setup();
    let client = StanzaContractClient::new(&env, &contract);
    let plan_id = new_plan(&env, &contract, &merchant, &token, 0);
    let sub_id = client.subscribe(&subscriber, &plan_id);
    approve(&env, &token, &subscriber, &contract, PRICE * 5);

    client.set_plan_active(&plan_id, &false);
    assert!(!client.get_plan(&plan_id).active);

    let other = Address::generate(&env);
    assert_eq!(
        client.try_subscribe(&other, &plan_id).unwrap_err().unwrap(),
        Error::PlanInactive
    );
    assert_eq!(
        client.try_charge(&sub_id).unwrap_err().unwrap(),
        Error::PlanInactive
    );

    client.set_plan_active(&plan_id, &true);
    client.charge(&sub_id);
    assert_eq!(client.get_subscription(&sub_id).cycles_charged, 1);
}

#[test]
fn indexes_plans_and_subscriptions_by_party() {
    let (env, contract, token, merchant, subscriber) = setup();
    let client = StanzaContractClient::new(&env, &contract);

    let first = new_plan(&env, &contract, &merchant, &token, 0);
    let second = new_plan(&env, &contract, &merchant, &token, 0);

    let sub_a = client.subscribe(&subscriber, &first);
    let sub_b = client.subscribe(&subscriber, &second);

    assert_eq!(
        client.plans_of(&merchant),
        Vec::from_array(&env, [first, second])
    );
    assert_eq!(
        client.subs_of(&subscriber),
        Vec::from_array(&env, [sub_a, sub_b])
    );
    assert_eq!(client.subs_of_plan(&second), Vec::from_array(&env, [sub_b]));

    let stranger = Address::generate(&env);
    assert_eq!(client.plans_of(&stranger).len(), 0);
    assert_eq!(client.subs_of(&stranger).len(), 0);
}

#[test]
fn unknown_ids_return_not_found() {
    let (env, contract, _, _, subscriber) = setup();
    let client = StanzaContractClient::new(&env, &contract);

    assert_eq!(
        client.try_get_plan(&42u64).unwrap_err().unwrap(),
        Error::PlanNotFound
    );
    assert_eq!(
        client.try_get_subscription(&42u64).unwrap_err().unwrap(),
        Error::SubNotFound
    );
    assert_eq!(
        client
            .try_subscribe(&subscriber, &42u64)
            .unwrap_err()
            .unwrap(),
        Error::PlanNotFound
    );
}

#[test]
#[should_panic]
fn charge_panics_when_the_allowance_is_missing() {
    let (env, contract, token, merchant, subscriber) = setup();
    let client = StanzaContractClient::new(&env, &contract);
    let plan_id = new_plan(&env, &contract, &merchant, &token, 0);
    let sub_id = client.subscribe(&subscriber, &plan_id);

    // No approve() call: the token contract must reject the pull.
    client.charge(&sub_id);
}

#[test]
fn token_balance_of_contract_is_always_zero() {
    let (env, contract, token, merchant, subscriber) = setup();
    let client = StanzaContractClient::new(&env, &contract);
    let plan_id = new_plan(&env, &contract, &merchant, &token, 0);
    let sub_id = client.subscribe(&subscriber, &plan_id);
    approve(&env, &token, &subscriber, &contract, PRICE * 5);

    client.charge(&sub_id);
    env.ledger().set_timestamp(START + PERIOD);
    client.charge(&sub_id);

    assert_eq!(TokenClient::new(&env, &token).balance(&contract), 0i128);
}
```

### `deployments/testnet.json`

This is the **previous** live testnet record (built with `soroban-sdk` 29 and
`stellar-cli` 25.2.0). It shows the required JSON schema only. This prompt
requires a fresh deployment of the upgraded 30.1.0 wasm in §8; after deploying,
replace every value (`contractId`, `wasmSha256`, `deployer`, demo addresses and
ids, `deployedAt`, `explorer`, `deployTransaction`) with the new deployment's
values. Do not ship the old record as the final one.

```json
{
  "network": "testnet",
  "networkPassphrase": "Test SDF Network ; September 2015",
  "rpcUrl": "https://soroban-testnet.stellar.org",
  "contractId": "CDGIYCP56ZAC5ZVTJVHJQ5H7OLZSCDU3DFA77VWXT74N47MW6ZBV4FDP",
  "wasm": "contracts/stanza/target/wasm32v1-none/release/stanza_subscriptions.wasm",
  "wasmSha256": "4638029cba67555f31ef4404e3c08b3fa507f987cf291308a7dfc445245ebf38",
  "deployer": "GANMJTFQPOG2XD4VEXO3IBEDANFX6FKLA5TKY3W2B6DTVEKT7I6FQRL5",
  "demoMerchant": "GANMJTFQPOG2XD4VEXO3IBEDANFX6FKLA5TKY3W2B6DTVEKT7I6FQRL5",
  "demoSubscriber": "GBQDDMHXSFGASUDNGDCMFGV2LO2GJONZD2CNYRDDAHXO2QQZWS5OGFUK",
  "demoPlanId": 0,
  "demoSubscriptionId": 0,
  "deployedAt": "2026-10-29T23:36:00.000Z",
  "explorer": "https://stellar.expert/explorer/testnet/contract/CDGIYCP56ZAC5ZVTJVHJQ5H7OLZSCDU3DFA77VWXT74N47MW6ZBV4FDP",
  "deployTransaction": "ecb8c29af6a1c8f285fa0a8c46985dca02d320e09c07bdfb3fa77e57d544a276"
}
```

### `scripts/deploy-testnet.mjs`

```js
#!/usr/bin/env node
/**
 * Builds nothing — it deploys the compiled Stanza contract to Stellar testnet.
 *
 *   1. pnpm contract:build
 *   2. STELLAR_SECRET=S... pnpm deploy:testnet
 *
 * Without STELLAR_SECRET a throwaway testnet keypair is generated and funded
 * with Friendbot; the secret is printed once so you can keep using the deployer.
 * Deployment details are written to deployments/testnet.json.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash, randomBytes } from 'node:crypto';
import {
  Account,
  Address,
  BASE_FEE,
  Keypair,
  Networks,
  Operation,
  TransactionBuilder,
  rpc,
  scValToNative,
} from '@stellar/stellar-sdk';

const RPC_URL = process.env.SOROBAN_RPC_URL || 'https://soroban-testnet.stellar.org';
const PASSPHRASE =
  process.env.STELLAR_NETWORK_PASSPHRASE || Networks.TESTNET;
const FRIENDBOT = process.env.FRIENDBOT_URL || 'https://friendbot.stellar.org';
const WASM_PATH =
  process.env.WASM_PATH ||
  'contracts/stanza/target/wasm32v1-none/release/stanza_subscriptions.wasm';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  if (!existsSync(WASM_PATH)) {
    throw new Error(
      `Missing ${WASM_PATH}. Run \`pnpm contract:build\` first (requires the wasm32v1-none target).`,
    );
  }

  const server = new rpc.Server(RPC_URL, {
    allowHttp: RPC_URL.startsWith('http://'),
  });

  let keypair;
  if (process.env.STELLAR_SECRET) {
    keypair = Keypair.fromSecret(process.env.STELLAR_SECRET);
  } else {
    keypair = Keypair.random();
    console.log(`Generated testnet deployer ${keypair.publicKey()}`);
    console.log(`Secret (store it if you want to reuse this account): ${keypair.secret()}`);
  }

  const publicKey = keypair.publicKey();

  let account;
  try {
    account = await server.getAccount(publicKey);
  } catch {
    console.log(`Funding ${publicKey} with Friendbot…`);
    const response = await fetch(`${FRIENDBOT}?addr=${encodeURIComponent(publicKey)}`);
    if (!response.ok) throw new Error(`Friendbot failed: ${response.status}`);
    await sleep(3000);
    account = await server.getAccount(publicKey);
  }

  const wasm = readFileSync(WASM_PATH);
  console.log(`Uploading ${WASM_PATH} (${(wasm.length / 1024).toFixed(1)} KiB)…`);

  const upload = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: PASSPHRASE,
  })
    .addOperation(Operation.uploadContractWasm({ wasm }))
    .setTimeout(180)
    .build();

  const { result: uploadResult, hash: uploadTransaction } = await signAndSubmit(
    server,
    upload,
    keypair,
  );
  const wasmHash = Buffer.from(scValToNative(uploadResult.returnValue)).toString('hex');
  const wasmSha256 = createHash('sha256').update(wasm).digest('hex');
  console.log(`Wasm hash: ${wasmHash}`);
  console.log(`Wasm sha256: ${wasmSha256}`);

  account = await server.getAccount(publicKey);
  const salt = randomBytes(32);
  const create = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: PASSPHRASE,
  })
    .addOperation(
      Operation.createCustomContract({
        address: publicKey,
        wasmHash: Buffer.from(wasmHash, 'hex'),
        salt,
      }),
    )
    .setTimeout(180)
    .build();

  const { result: createResult, hash: deployTransaction } = await signAndSubmit(
    server,
    create,
    keypair,
  );
  const contractId = Address.fromScVal(createResult.returnValue).toString();

  const deployment = {
    network: PASSPHRASE === Networks.TESTNET ? 'testnet' : PASSPHRASE,
    networkPassphrase: PASSPHRASE,
    rpcUrl: RPC_URL,
    contractId,
    wasm: WASM_PATH,
    wasmSha256,
    deployer: publicKey,
    deployedAt: new Date().toISOString(),
    explorer: `https://stellar.expert/explorer/testnet/contract/${contractId}`,
    deployTransaction,
    uploadTransaction,
  };

  mkdirSync('deployments', { recursive: true });
  writeFileSync('deployments/testnet.json', `${JSON.stringify(deployment, null, 2)}\n`);

  console.log('\nContract deployed.');
  console.log(`STANZA_CONTRACT_ID=${contractId}`);
  console.log(`NEXT_PUBLIC_STANZA_CONTRACT_ID=${contractId}`);
  console.log(`\nWrote deployments/testnet.json`);
  console.log(
    `Explorer: https://stellar.expert/explorer/testnet/contract/${contractId}`,
  );
}

async function signAndSubmit(server, transaction, signer) {
  const prepared = await server.prepareTransaction(transaction);
  prepared.sign(signer);

  const sent = await server.sendTransaction(prepared);
  if (sent.status === 'ERROR') {
    throw new Error(
      `Submission failed: ${JSON.stringify(sent.errorResult ?? sent.status)}`,
    );
  }

  for (let attempt = 0; attempt < 30; attempt += 1) {
    await sleep(2000);
    const result = await server.getTransaction(sent.hash);
    if (result.status === 'SUCCESS') return { result, hash: sent.hash };
    if (result.status === 'FAILED') {
      throw new Error(`Transaction failed on-chain: ${sent.hash}`);
    }
  }
  throw new Error(`Timed out waiting for ${sent.hash}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
```

### Root `package.json`

```json
{
  "name": "stanza-core",
  "version": "0.1.0",
  "private": true,
  "description": "Stanza core — authoritative Soroban subscription contract for non-custodial recurring subscriptions on Stellar",
  "license": "MIT",
  "repository": {
    "type": "git",
    "url": "https://github.com/Streams-Hq/stanza-core.git"
  },
  "homepage": "https://streams-hq.github.io/stanza-core/",
  "bugs": {
    "url": "https://github.com/Streams-Hq/stanza-core/issues"
  },
  "scripts": {
    "contract:build": "stellar contract build --manifest-path contracts/stanza/Cargo.toml",
    "contract:test": "cd contracts/stanza && cargo test",
    "contract:fmt": "cd contracts/stanza && cargo fmt --check",
    "deploy:testnet": "node scripts/deploy-testnet.mjs",
    "docs:serve": "mkdocs serve",
    "docs:build": "mkdocs build --strict"
  },
  "devDependencies": {
    "@stellar/stellar-sdk": "^17.4.0"
  },
  "packageManager": "pnpm@10.30.1",
  "engines": {
    "node": ">=20.0.0"
  }
}
```

### Root `rust-toolchain.toml`

Same content as `contracts/stanza/rust-toolchain.toml`.

### `.gitignore`

```gitignore
# Dependencies
node_modules/
.pnpm-store/
package-lock.json
yarn.lock

# Rust / Soroban build artifacts
contracts/**/target/
*.wasm
Cargo.lock.bak

# Documentation build output
site/
.venv/
venv/
__pycache__/
.mkdocs-cache/

# Environment files
.env
.env*.local
!.env.example
.env.contract

# Logs
*.log
pnpm-debug.log*

# OS & Editor
.DS_Store
*.pem
.vscode/*
!.vscode/extensions.json
!.vscode/settings.json
.idea/
```

Note: commit `contracts/stanza/Cargo.lock` (cargo generates it on first build
and updates it to `soroban-sdk` 30.1.0); do **not** commit `target/` or any
`.wasm`.

## 6. Documentation files to write

All docs must describe only Stanza Core, use `Streams-Hq/stanza-core` links,
and point to `Streams-Hq/stanza-app` for the app layer. Update
`mkdocs.yml` (`site_name: Stanza Core`, `site_url: https://streams-hq.github.io/stanza-core/`,
`repo_url: https://github.com/Streams-Hq/stanza-core`,
`repo_name: Streams-Hq/stanza-core`, Material theme, nav: Home, Introduction,
Protocol, Contract reference, Local setup, Deployment, Contributing; social link
to the repo) and `requirements-docs.txt` (`mkdocs-material~=9.5`).

Write:

- **`README.md`** — title "Stanza Core"; one-paragraph product summary
  (merchant publishes a plan, subscriber approves a capped SEP-41 allowance,
  anyone can `charge` a due cycle, contract pulls exactly one cycle price with
  `transfer_from`, contract never holds funds, no admin/upgrade); a "Two
  repositories" table (`stanza-core` core vs `stanza-app` application) and the
  connection through `deployments/testnet.json`; "Live on testnet" table
  (contract `CDGIYCP56ZAC5ZVTJVHJQ5H7OLZSCDU3DFA77VWXT74N47MW6ZBV4FDP`, wasm hash
  `4638029cba67555f31ef4404e3c08b3fa507f987cf291308a7dfc445245ebf38`, deploy tx
  `ecb8c29af6a1c8f285fa0a8c46985dca02d320e09c07bdfb3fa77e57d544a276`, demo plan
  `#0` 1 XLM / 30 days / 12-cycle cap, demo subscription `#0` 1 cycle charged,
  network testnet); how a cycle settles code block; repository layout tree;
  quick start following the latest Stellar build guide (Rust stable 1.92+ /
  current 1.101.0 — note CLI 30.1.0 rejects 1.91.0, `rustup target add
  wasm32v1-none`, stellar-cli 30.1.0+, `pnpm install`, `pnpm contract:test`
  (15 tests), `pnpm contract:build`, `cp .env.example` not needed, deploy);
  scripts table; deployment summary; contributing (Wave labels, link to
  CONTRIBUTING); security summary; MIT license. Badges for CI, docs site,
  license, Stellar testnet, `soroban-sdk` 30.1.0, and CLI 30.1.0.
- **`docs/index.md`** — overview, two-repo table, live testnet table, where to
  start cards, at-a-glance table (contract Rust / soroban-sdk 30.1.0, payment
  rail SEP-41 approve/transfer_from, app Next.js 14 + SDK + indexer in
  stanza-app), testnet warning.
- **`docs/introduction.md`** — the problem with recurring billing on Stellar,
  what Stanza does, why it is Stellar-native (SEP-41 allowances, SAC, ledger
  timestamp, persistent storage + TTL, events, RPC + Freighter, fees), how a
  billing cycle works (publish → approve → subscribe → charge → controls), and
  the two-repository split (this page mirrors existing Stanza docs — describe
  `contracts/stanza` here and link the app repo).
- **`docs/protocol.md`** — plan and subscription field tables, status machine
  diagram (Active/Paused/Canceled/Completed), charge rule pseudocode, backlog
  behavior, worked 1 XLM / 30-day example, invariants (15 Rust tests assert
  them), trust/failure-mode table, errors table (codes 1–10).
- **`docs/contract-reference.md`** — storage table (`NextPlanId`, `NextSubId`
  instance; `Plan(u64)`, `Sub(u64)`, `MerchantPlans(Address)`,
  `SubscriberSubs(Address)`, `PlanSubs(u64)` persistent; 30-day threshold /
  120-day extension); errors table identical to `Error` enum; events table:
  each event has a single fixed topic — `plan_new`, `sub_new`, `charged`,
  `paused`, `resumed`, `canceled`, `plan_act` — and a map body with the struct
  fields (emitted with the `#[contractevent]` macro: `PlanCreated`,
  `Subscribed`, `Charged`, `SubscriptionPaused`, `SubscriptionResumed`,
  `SubscriptionCanceled`, `PlanStatusChanged`); function reference for
  `create_plan`, `set_plan_active`, `subscribe`, `charge`, `pause`, `resume`,
  `cancel`, reads (`get_plan`, `get_subscription`, `is_due`, `cycles_due`,
  `plan_count`, `subscription_count`, `plans_of`, `subs_of`, `subs_of_plan`);
  `stellar contract invoke` examples; invariants (`balance(contract) == 0`
  always). Note the contract is **immutable once deployed**.
- **`docs/developers/local-setup.md`** — prerequisites table with the latest
  build guide versions (Rust stable/1.92+ with a note that CLI 30.1.0 rejects
  1.91.0, `wasm32v1-none`, stellar-cli 30.1.0+, Node 20+, pnpm 10.30.1);
  install Stellar CLI 30.1.0 binary release URL
  `https://github.com/stellar/stellar-cli/releases/download/v30.1.0/stellar-cli-30.1.0-x86_64-unknown-linux-gnu.tar.gz`;
  clone `Streams-Hq/stanza-core`; `pnpm install`; `pnpm contract:test`;
  `pnpm contract:build`; wasm output path; checks
  (`cargo fmt --manifest-path contracts/stanza/Cargo.toml --check`,
  `pnpm contract:test`, `pnpm contract:build`, `pnpm docs:build`); common
  problems (stellar-cli 30 required; Rust 1.91.0 rejected; `wasm32v1-none`
  missing); link to `stanza-app` for running the app.
- **`docs/developers/deployment.md`** — deploy to testnet with the latest
  Stellar CLI (`rustup target add wasm32v1-none`, `pnpm contract:build`,
  `stellar keys generate stanza-deployer --network testnet --fund`,
  `stellar contract deploy --wasm contracts/stanza/target/wasm32v1-none/release/stanza_subscriptions.wasm --source stanza-deployer --network testnet`)
  or `STELLAR_SECRET=... pnpm deploy:testnet`; no `init` step; commit
  `deployments/testnet.json`; copy the new contract id into `stanza-app` env
  files (`NEXT_PUBLIC_STANZA_CONTRACT_ID`, `STANZA_CONTRACT_ID`); smoke test
  `stellar contract invoke --id $CONTRACT --network testnet -- plan_count`;
  document your **new** SDK 30.1.0 / `stellar-cli` 30.1.0 testnet deployment,
  record its real contract id, wasm sha256, deployer, and deploy transaction in
  `deployments/testnet.json`, seed demo plan `#0` and subscription `#0`, and
  update the app defaults in `stanza-app` as described in §8.
- **`docs/contributing.md`** — link to `CONTRIBUTING.md`, short version, labels,
  house rules (Rust stable 1.92+ / stellar-cli 30.1.0+, no floats, checks-
  effects-interactions, checked arithmetic, no custody, tests for failure paths,
  update `docs/contract-reference.md` on ABI changes), security link.
- **`CONTRIBUTING.md`** — Stanza is in the Stellar Drips Wave program; ways to
  contribute (contract, tests, docs, review, bug reports); pick an issue (link
  `Streams-Hq/stanza-core/issues`); setup (`git clone
  https://github.com/Streams-Hq/stanza-core.git`, `pnpm install`,
  `rustup target add wasm32v1-none`, stellar-cli 30.1.0+); branches/Conventional
  Commits with scope `contract` or `docs`; checks table (`pnpm contract:test`,
  `cargo fmt --manifest-path contracts/stanza/Cargo.toml --check`,
  `pnpm contract:build`, `pnpm docs:build`); contract rules (immutable once
  deployed, checks-effects-interactions, checked arithmetic, never custody,
  tests for failure paths, bump error table/reference docs); review/merge;
  security; link to `stanza-app` for TypeScript/SDK/app contributions.
- **`SECURITY.md`** — audit status (unaudited testnet software); what the
  contract can and cannot do (never holds balance, only `transfer_from` for
  plan amount to plan merchant, no admin/owner/upgrade/pause, cannot charge
  early or past cap or on retired plan, subscriber controls pause/resume/cancel,
  permissionless charging is intended); scope (`contracts/stanza`), out of scope
  (Stellar network/host/`@stellar/stellar-sdk`, wallets, compromised keys,
  lying RPC, malicious SEP-41 token); reporting via GitHub Security Advisories
  `https://github.com/Streams-Hq/stanza-core/security/advisories/new`; what to
  expect; known non-vulnerabilities (no allowance check at subscribe, immutable
  plans, unbounded id index vectors, contract immutability, permissionless
  charging); mention the app repo has its own policy for SDK/indexer/web.

## 7. CI and GitHub Pages workflows

Create `.github/workflows/ci.yml` with two jobs:

- `contract` — name **`Soroban contract (fmt, test, wasm)`**, `ubuntu-latest`:
  1. `actions/checkout@v4`
  2. `dtolnay/rust-toolchain@stable` with `targets: wasm32v1-none` and
     `components: rustfmt`
  3. `Swatinem/rust-cache@v2` with `workspaces: contracts/stanza`
  4. `cargo fmt --manifest-path contracts/stanza/Cargo.toml --check`
  5. Install Stellar CLI 30.1.0:
     ```yaml
     - name: Install Stellar CLI
       run: |
         curl -sSL \
           https://github.com/stellar/stellar-cli/releases/download/v30.1.0/stellar-cli-30.1.0-x86_64-unknown-linux-gnu.tar.gz \
           | sudo tar -xz -C /usr/local/bin stellar
         stellar --version
     ```
  6. `stellar contract build --manifest-path contracts/stanza/Cargo.toml`
     (per the latest Stellar testing guide, build the wasm before `cargo test`)
  7. `cargo test --manifest-path contracts/stanza/Cargo.toml`
- `docs` — name **`Documentation build`**, `ubuntu-latest`: setup Python 3.12
  with pip cache on `requirements-docs.txt`, `pip install -r
  requirements-docs.txt`, `mkdocs build --strict`.

Create `.github/workflows/docs.yml` to build with MkDocs and deploy to GitHub
Pages on pushes touching `docs/**`, `mkdocs.yml`, `requirements-docs.txt`, or
the workflow, plus `workflow_dispatch` (same structure as the standard
Material for MkDocs Pages workflow: permissions `contents: read`, `pages:
write`, `id-token: write`; `actions/configure-pages@v5` with `enablement: true`;
`actions/upload-pages-artifact@v3` path `site`; `actions/deploy-pages@v4`).

## 8. Deploy the upgraded contract and update both repos

The previous testnet contract (`CDGIYCP56ZAC5ZVTJVHJQ5H7OLZSCDU3DFA77VWXT74N47MW6ZBV4FDP`)
was built with `soroban-sdk` 29 and `stellar-cli` 25.2.0. The upgraded source
in §5 targets `soroban-sdk` 30.1.0 and `stellar-cli` 30.1.0, and builds to a new
wasm sha256: `2ed00ebcb0fc8e89c9dcaa4d30ba0338c1b292bb0730ba1b32d1337a20a11ede`.
Deploying the upgraded wasm to Stellar **testnet** is part of this task. Never
deploy to mainnet.

### 8.1 Build the wasm

```bash
rustup target add wasm32v1-none
pnpm install
pnpm contract:build
sha256sum contracts/stanza/target/wasm32v1-none/release/stanza_subscriptions.wasm
```

Confirm the sha256 matches `2ed00ebc…a11ede` (or record the actual hash from
this build). Confirm `stellar --version` is 30.1.0+ and `rustc --version` is
not 1.91.0.

### 8.2 Deploy to testnet

Use concrete, named keys so the merchant and subscriber addresses can be
recorded. Either deploy path is fine:

**Option A — node script (recommended):**

```bash
stellar keys generate stanza-deployer --network testnet --fund
STELLAR_SECRET="$(stellar keys secret stanza-deployer)" pnpm deploy:testnet
```

The script uploads the wasm, creates the contract, writes
`deployments/testnet.json` (contract id, wasm hash, deployer, timestamps,
transactions), and prints `STANZA_CONTRACT_ID=...`. If the generated throwaway
key path is used instead, keep and record its public key as the deployer.

**Option B — Stellar CLI:**

```bash
stellar keys generate stanza-deployer --network testnet --fund
stellar contract deploy \
  --wasm contracts/stanza/target/wasm32v1-none/release/stanza_subscriptions.wasm \
  --source stanza-deployer \
  --network testnet
```

Record the returned `C…` id and the deploy transaction hash (inspect
`stellar transaction` output or Stellar.Expert), then write the complete record
below.

### 8.3 Seed demo plan `#0` and subscription `#0`

Run these against the **new** contract id. Use the XLM SAC address
`CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`.

```bash
export CONTRACT=<new contract id>
XLM=CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC
stellar keys generate stanza-merchant --network testnet --fund
stellar keys generate stanza-subscriber --network testnet --fund
M="$(stellar keys address stanza-merchant)"
S="$(stellar keys address stanza-subscriber)"

# plan #0: 1 XLM / 30 days, no trial, 12-cycle cap
stellar contract invoke --id $CONTRACT --source stanza-merchant --network testnet -- create_plan \
  --merchant "$M" --token $XLM --amount 10000000 --period 2592000 \
  --trial_period 0 --max_cycles 12

# 3 cycles of allowance (expiration_ledger = current testnet ledger + 518400)
stellar contract invoke --id $XLM --source stanza-subscriber --network testnet -- approve \
  --from "$S" --spender $CONTRACT --amount 30000000 \
  --expiration_ledger <current_ledger_plus_518400>

# subscription #0
stellar contract invoke --id $CONTRACT --source stanza-subscriber --network testnet -- subscribe \
  --subscriber "$S" --plan_id 0

# charge cycle 1
stellar contract invoke --id $CONTRACT --source stanza-merchant --network testnet -- charge --sub_id 0

# verify
stellar contract invoke --id $CONTRACT --network testnet -- plan_count
stellar contract invoke --id $CONTRACT --network testnet -- subscription_count
stellar contract invoke --id $CONTRACT --network testnet -- get_subscription --sub_id 0
```

Get the current ledger from Soroban RPC `getLatestLedger` or
`stellar ledger latest --network testnet` (add 518400 for ~30 days). The final
`get_subscription` must show `cycles_charged = 1`, `total_paid = 10000000`, and
status `active`.

### 8.4 Write the complete `deployments/testnet.json`

Replace the placeholder record from §5 with the real deployment values in this
schema (keep the demo ids at `0`):

```json
{
  "network": "testnet",
  "networkPassphrase": "Test SDF Network ; September 2015",
  "rpcUrl": "https://soroban-testnet.stellar.org",
  "contractId": "<new C... id>",
  "wasm": "contracts/stanza/target/wasm32v1-none/release/stanza_subscriptions.wasm",
  "wasmSha256": "<new wasm sha256>",
  "deployer": "<deployer G... address>",
  "demoMerchant": "<merchant G... address>",
  "demoSubscriber": "<subscriber G... address>",
  "demoPlanId": 0,
  "demoSubscriptionId": 0,
  "deployedAt": "<ISO-8601 timestamp>",
  "explorer": "https://stellar.expert/explorer/testnet/contract/<new C... id>",
  "deployTransaction": "<create-contract transaction hash>",
  "uploadTransaction": "<optional upload wasm transaction hash>"
}
```

Commit `deployments/testnet.json`. If `pnpm deploy:testnet` wrote this file,
add the demo merchant/subscriber addresses, the demo ids, and the upload
transaction so the record is complete.

### 8.5 Update all core references to the new contract

Replace the old contract id (`CDGIYCP56ZAC5ZVTJVHJQ5H7OLZSCDU3DFA77VWXT74N47MW6ZBV4FDP`),
old wasm hash (`4638029c…`), old deploy tx (`ecb8c29a…`), and old demo
addresses across every core file: `README.md`, `deployments/testnet.json`,
`docs/index.md`, `docs/contract-reference.md` (the `stellar contract invoke`
examples), `docs/developers/deployment.md`, and any other doc or script. Leave
no old ids in the repository (except explaining history in a migration note if
you add one).

### 8.6 Update `stanza-app` (matching PR) and tell the user

This prompt runs in `stanza-core`, so you cannot edit the app repo from here.
Prepare a ready-to-apply list (or open a PR if `gh` auth allows) in
`Streams-Hq/stanza-app` with the new contract id in these exact files:

- `apps/web/.env.example` → `NEXT_PUBLIC_STANZA_CONTRACT_ID="<new id>"`
- `indexer/.env.example` → `STANZA_CONTRACT_ID="<new id>"`
- `README.md` → the “Live on testnet” contract link and table values
- `docs/index.md` → the “Live on testnet” contract link
- `docs/developers/environment.md` → the `NEXT_PUBLIC_STANZA_CONTRACT_ID`
  default

Include the new contract id, explorer URL, and wasm sha256 in your final
summary so the user can apply the app update immediately. Also remind the user
to update `NEXT_PUBLIC_STANZA_CONTRACT_ID` and `STANZA_CONTRACT_ID` in any
hosting environment (Vercel / indexer host) and in local `.env` files.

## 9. Scripts

- **`scripts/deploy-testnet.mjs`** — use the exact file in §5. Update no paths:
  it already reads `contracts/stanza/target/wasm32v1-none/release/stanza_subscriptions.wasm`
  and writes `deployments/testnet.json`.
- **`scripts/create-issues.sh`** — rewrite for the core backlog. Default
  `REPO="${REPO:-Streams-Hq/stanza-core}"`. Labels: `Stellar Wave`,
  `good first issue`, `complexity: low|mid|high`, `contract`, `docs`,
  `testing`. Create a `.github`-free gh script with issues (full acceptance
  criteria in each) covering:
  1. contract: return a dedicated error when the allowance is missing
     (`InsufficientAllowance` via a best-effort `try_allowance` pre-check; map
     it in `stanza-app`'s `CONTRACT_ERRORS`);
  2. contract: optional plan end date (`end_time: u64`, `0` = never; reject
     `charge`/`subscribe` after expiry; update SDK types in `stanza-app`);
  3. contract: expose per-plan revenue and subscriber counters
     (`plan_stats(plan_id) -> PlanStats`);
  4. contract: property tests for charge accounting;
  5. contract: batch charge helper for keepers (`charge_many`, batch cap);
  6. contract: event-payload assertions for every `#[contractevent]` type;
  7. contract: attach the release wasm to tagged releases;
  8. docs: sequence diagrams for publish, subscribe, charge, cancel;
  9. docs: 3-minute walkthrough video and README GIF;
  10. testing: end-to-end flow against a local Soroban network with the built
      wasm and `stellar network container start` / local network;
  11. testing: scheduled testnet smoke test that builds the wasm, deploys with
      a throwaway key, runs create_plan → approve → subscribe → charge via CLI,
      and compares the wasm hash with `deployments/testnet.json`.
- **`scripts/setup-repo-settings.sh`** — `REPO="${REPO:-Streams-Hq/stanza-core}"`;
  labels without app-only ones (keep `contract`, `testing`, `docs`, Wave and
  complexity labels); squash-only merges, discussions on, auto-merge, delete
  branch on merge, branch protection for `main` with required contexts
  `Soroban contract (fmt, test, wasm)` and `Documentation build`; enable Pages
  with `build_type=workflow`; print remaining manual steps for
  `https://streams-hq.github.io/stanza-core/`.

## 10. Housekeeping

- Keep `LICENSE` (MIT).
- Do not add TypeScript SDK, indexer, web app, or CLI packages here; those live
  in `stanza-app`.
- Check every file for stale `soroban-sentinel`, `sentinel-registry`, `TTL
  monitor`, `watchlist`, `contracts/registry`, `deployments.json`,
  `soroban-sdk 28`, `v25.2.0`, and `stanza-app` mislinks before finishing.

## 11. Verification (run all, in this order)

```bash
pnpm install
cargo fmt --manifest-path contracts/stanza/Cargo.toml --check
pnpm contract:build        # stellar contract build
pnpm contract:test         # expect: 15 passed; 0 failed
sha256sum contracts/stanza/target/wasm32v1-none/release/stanza_subscriptions.wasm
# expect: 2ed00ebcb0fc8e89c9dcaa4d30ba0338c1b292bb0730ba1b32d1337a20a11ede
# (record the actual hash from this build in deployments/testnet.json)
# After §8 deployment:
# - deployments/testnet.json has the new contractId, wasmSha256,
#   deployTransaction, demoMerchant, demoSubscriber, demoPlanId=0,
#   demoSubscriptionId=0
# - stellar contract invoke --id $CONTRACT --network testnet -- plan_count => 1
# - stellar contract invoke --id $CONTRACT --network testnet -- subscription_count => 1
# - get_subscription(0) => cycles_charged = 1, total_paid = 10000000, status active
# - no old contract id, old wasm hash, or old deploy tx remains in repo files
pnpm docs:build            # if mkdocs is installed; otherwise note it was not run
```

Do not finish while any check fails, and do not weaken tests or checks to make
them pass. Confirm the deployed contract matches the ABI expected by
`stanza-app` (10 error codes, 7 event topics, same function names/args/returns)
and that the demo flow (create_plan → approve → subscribe → charge) succeeded
on testnet with transaction proof.

## 12. Rename and finish on GitHub

After the local work and testnet deployment pass, rename the repository and
update its metadata (ask the user first if any of these are not already
approved; the user already renamed the companion app repo to `Streams-Hq/stanza-app`):

```bash
gh repo rename stanza-core --repo Streams-Hq/soroban-sentinel
gh repo edit Streams-Hq/stanza-core \
  --description "Stanza core: non-custodial recurring subscriptions on Stellar Soroban" \
  --homepage "https://streams-hq.github.io/stanza-core/" \
  --add-topic stellar --add-topic soroban --add-topic smart-contracts \
  --add-topic rust --add-topic subscriptions
```

Then report:

- files removed and files created;
- build and test results, including the exact wasm sha256;
- the **new testnet contract id**, explorer URL, deploy transaction hash, and
  demo merchant/subscriber addresses;
- proof that the demo flow succeeded on testnet (`cycles_charged = 1`,
  `total_paid = 10000000`);
- the exact 5-file `stanza-app` update list from §8.6 (with old → new values)
  and any ABI differences;
- the rename and metadata status.

Do not force-push. Pushing commits and deploying to **testnet** are part of
this task; mainnet deployment is out of scope. Ask before pushing to `main`
if branch protection or the user's workflow requires a PR.

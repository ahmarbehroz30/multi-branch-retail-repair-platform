# Architecture

## Overview

One Supabase project serves two clients:

- **Mobile app** (Expo / React Native): one binary for customers, technicians, branch leaders and admins. The signed-in role decides which screens appear.
- **Web admin console** (Vite + React): admin only. Any other role is signed out with an access-denied message.

```mermaid
flowchart TB
  subgraph Mobile["Mobile app (one binary)"]
    direction LR
    G["Guest / Customer"]
    T["Technician"]
    L["Branch leader"]
    AD["Admin"]
  end
  Web["Web admin console"]
  subgraph Data["Supabase"]
    Auth["Auth"]
    DB[("Postgres<br/>tables + RLS<br/>SQL functions")]
    RT["Realtime"]
    ST["Storage"]
    EF["Edge Functions"]
  end
  Mobile --> Auth
  Web --> Auth
  Mobile -->|"reads: RLS<br/>writes: SQL functions"| DB
  Web -->|"reads: RLS<br/>writes: SQL functions"| DB
  DB --> RT
  RT --> Mobile
  RT --> Web
  Mobile --> ST
  Web --> ST
  EF --> Mobile
```

## Roles and permissions

| Capability | Guest | Customer | Technician | Branch leader | Admin |
|---|:-:|:-:|:-:|:-:|:-:|
| Browse catalog, branches, leaderboard | ✅ | ✅ | | | |
| Place order, track by token | ✅ | ✅ | | | |
| Book repair, request CCTV quote, loyalty, chat | | ✅ | | | |
| Accept, start and finish jobs | | | ✅ | ✅ | |
| Walk-in sale, check in and out | | | ✅ | ✅ | |
| Dispatch queue, stock, expenses, transfer requests | | | | ✅ own branch | ✅ all |
| Approve transfers, review expenses, send quotes | | | | | ✅ |
| Products, orders, customers, staff, settings, audit log | | | | | ✅ |

## Code layout (private repository)

```
app/            Expo Router shell
src/
  screens/      admin, branch-leader, customer, technician screens
  components/   design-system kit and feature components
  hooks/        data hooks (TanStack Query)
  lib/          Supabase client, offline queue, API wrappers
  utils/        pure business-rule modules, each with tests
web-admin/      Vite + React console (own package, shares tested logic)
supabase/
  migrations/   130+ ordered SQL migrations
  tests/        100+ verify / post-check SQL scripts (never run as migrations)
  functions/    Edge Functions
```

## Design decisions worth knowing

- **Reads are policy-protected, sensitive writes are functions.** Row-level security guards table reads. Anything that changes money, stock, duty or attendance goes through a SQL function that checks the caller on the server.
- **Shared logic, copied on purpose.** The web console cannot import from the mobile source, so pure modules are kept as byte-identical pairs and checked in CI.
- **Pure core, thin screens.** Rules live in framework-free modules. Screens only render and call them.
- **Live updates** through Realtime, so the dashboard and lists refresh without reloads.
- **Time zone aware.** Business days use a fixed local calendar (no daylight saving) so day boundaries are exact.
- **White-label layer.** One brand file (name, colours, currency, invoice header) plus a shared money formatter, guarded by a test that fails on hard-coded shop names.

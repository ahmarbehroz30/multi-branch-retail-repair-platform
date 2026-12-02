# Multi-Branch Retail & Repair Platform

**A complete mobile app, web admin console and secure backend for electronics shops that sell products and repair devices across several branches.**

Customers shop and book repairs. Technicians and branch leaders run the day. Owners see live sales, stock, profit and staff in one place. One codebase, five roles, one Supabase backend.

![Expo SDK 54](https://img.shields.io/badge/Expo-SDK%2054-000020?logo=expo)
![React Native](https://img.shields.io/badge/React%20Native-TypeScript-3178C6?logo=react)
![Vite + React](https://img.shields.io/badge/Web%20admin-Vite%20%2B%20React-646CFF?logo=vite)
![Supabase](https://img.shields.io/badge/Backend-Supabase%20%2F%20Postgres-3ECF8E?logo=supabase)
![Tests](https://img.shields.io/badge/automated%20tests-2%2C400%2B-brightgreen)

> **About this repository.** This is the public showcase of a private, production-grade project: screenshots, architecture, engineering notes and selected code samples. The full source code is private. See [For hiring managers](#for-hiring-managers) and [For shop owners](#for-shop-owners-and-businesses).

## Screenshots

Web admin console (live demo data):

| Dashboard | Orders |
|---|---|
| ![Dashboard](docs/screenshots/web-01-dashboard.jpg) | ![Orders](docs/screenshots/web-02-orders.jpg) |
| **Products** | **Bookings** |
| ![Products](docs/screenshots/web-03-products.jpg) | ![Bookings](docs/screenshots/web-04-bookings.jpg) |

**Tasks**

![Tasks](docs/screenshots/web-05-tasks.jpg)

Mobile app (customer and admin views):

| Customer home | Admin dashboard |
|---|---|
| <img src="docs/screenshots/mobile-01-customer-home.jpg" width="300" alt="Customer home"> | <img src="docs/screenshots/mobile-02-admin-dashboard.jpg" width="300" alt="Admin dashboard"> |
| **Admin tasks** | **Admin branches** |
| <img src="docs/screenshots/mobile-03-admin-tasks.jpg" width="300" alt="Admin tasks"> | <img src="docs/screenshots/mobile-04-admin-branches.jpg" width="300" alt="Admin branches"> |


---

## What it does

| Role | What they can do |
|---|---|
| **Customer / guest** | Browse the catalog with branch stock, check out (guests too), track orders, book repairs and installations, request CCTV quotes, earn loyalty points, write reviews, chat |
| **Technician** | Accept, start and finish jobs, record parts used and the final charge, take walk-in sales, check in and out of work with GPS, see a points leaderboard |
| **Branch leader** | Dispatch the branch queue, manage stock and transfer requests, submit expenses, see branch profit and loss, watch the branch team and its attendance |
| **Admin / owner** | Live dashboard, orders, products, customers, staff and branches, pricing, CCTV leads and quotes, expense review, loyalty, audit history, app settings, attendance reports |

**Highlights**

- Multi-branch inventory with stock transfers that need admin approval
- Repair and CCTV workflow: booking, assignment, technician parts, final charge, customer approval
- Branch and company **profit and loss** from clear business rules (sales plus approved service charges, minus cost of goods and approved expenses)
- Loyalty points, reviews, notifications and a technician leaderboard
- **Staff attendance** with phone GPS, geofence distance, offline check-in and leader review (no paid map API)
- Full **audit history** of who changed what
- **White-label ready**: shop name, colours, currency and invoice header live in one brand file

## Architecture

```mermaid
flowchart LR
  subgraph clients["Clients"]
    mobile["Mobile app - Expo and React Native - customer, technician, branch leader, admin"]
    web["Web admin console - Vite, React, Tailwind"]
  end
  subgraph backend["Supabase"]
    auth["Auth"]
    db["Postgres - RLS and SQL functions"]
    realtime["Realtime"]
    storage["Storage"]
    edge["Edge Functions"]
  end
  mobile --> auth
  web --> auth
  mobile -->|"RPC and row-level security"| db
  web -->|"RPC and row-level security"| db
  db --> realtime
  realtime -->|"live updates"| web
  realtime -->|"live updates"| mobile
  mobile --> storage
  web --> storage
  edge -->|"SMS and notifications"| mobile
```

More detail: [docs/architecture.md](docs/architecture.md).

## Tech stack

| Layer | Technology |
|---|---|
| Mobile | Expo SDK 54, React Native, TypeScript (strict), React Navigation, TanStack Query, MMKV |
| Web admin | Vite, React, TypeScript, Tailwind CSS, Vitest |
| Backend | Supabase: Postgres, Auth, Realtime, Storage, Edge Functions |
| Quality | Node test runner + Vitest, `tsc` strict, ESLint / oxlint, GitHub Actions CI |
| Delivery | EAS Build (Android APK), Netlify (web admin) |

## Engineering highlights

- **Security first.** Every table has row-level security. Sensitive actions are SQL functions that check the caller's role on the server, so the apps can never write protected data directly. Branch leaders see only their own branch, and only distances and flags for attendance, never raw coordinates. See [docs/security-model.md](docs/security-model.md).
- **Safe database changes.** 130+ SQL migrations. Each one ships with a pre-flight check, a self-rolling-back verify script that must print `RESULT: ALL PASS`, and a read-only post-check. 100+ such scripts live next to the code.
- **Business rules in pure, tested code.** Money, points, order status, attendance and permissions live in small functions with no framework imports, so they are easy to test (2,400+ automated tests) and the same files are shared byte-for-byte between mobile and web.
- **Works with bad networks.** An offline queue replays taps in the right order, with an idempotency key, and only for the person who made them. See [docs/attendance-case-study.md](docs/attendance-case-study.md) and the [code sample](samples/).
- **Privacy by design.** Foreground GPS only, one read per tap, no background tracking, one-time consent notice, and no paid map service: just the phone's GPS and OpenStreetMap links.
- **Honest limits documented.** Payment gateways and an SMS provider are not wired yet (cash on delivery works today). Everything that is not finished is written down.

## Business rules (owner-decided)

- Revenue = product sales plus approved final service charge. Delivery fee is not revenue.
- Profit = revenue minus cost of goods minus approved expenses.
- Stock is deducted and loyalty points are awarded when an order is **delivered**.
- 1 loyalty point per Rs 100. One review per customer per delivered product.
- Branch leaders cannot create or edit products (admin only).

Details: [docs/business-rules.md](docs/business-rules.md).

## For hiring managers

I own this product from idea to release: what it must do, how it should behave, how it is verified and how it ships. It shows:

- Product thinking: five roles, real shop workflows and clear, owner-style business rules
- A full stack I can direct and review: mobile, web admin, Postgres with row-level security
- Quality discipline: automated tests, strict type checks, CI, and database changes that must pass verify scripts before release
- Practical features such as offline behaviour and GPS with privacy in mind

I am open to remote roles and agency work. A guided walkthrough of the private code is available on request.

## For shop owners and businesses

If you run several branches that sell and repair devices (mobile, laptop, CCTV, accessories), this platform can be white-labelled with your name, colours and currency, set up on your own backend, and extended for your workflow. I offer licensing, setup and customisation. Contact me for a live demo.

## Contact

**Ahmar Behroz**

| | |
|---|---|
| Email | [ahmarbehroz30@gmail.com](mailto:ahmarbehroz30@gmail.com) |
| WhatsApp | [+92 316 1198977](https://wa.me/923161198977) |
| LinkedIn | [linkedin.com/in/ahmarbehroz30](https://www.linkedin.com/in/ahmar-behroz30/) |
| GitHub | [@ahmarbehroz30-spec](https://github.com/ahmarbehroz30-spec) |

---

© Ahmar Behroz. All rights reserved. See [LICENSE](LICENSE).

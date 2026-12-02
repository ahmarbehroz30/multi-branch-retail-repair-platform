# Multi-Branch Retail & Repair Platform

**A complete mobile app, web admin console and secure backend for electronics shops that sell products and repair devices across several branches.**

Customers shop and book repairs. Technicians and branch leaders run the day. Owners see live sales, stock, profit and staff in one place. One codebase, five roles, one Supabase backend.

![Expo SDK 54](https://img.shields.io/badge/Expo-SDK%2054-000020?logo=expo)
![React Native](https://img.shields.io/badge/React%20Native-TypeScript-3178C6?logo=react)
![Vite + React](https://img.shields.io/badge/Web%20admin-Vite%20%2B%20React-646CFF?logo=vite)
![Supabase](https://img.shields.io/badge/Backend-Supabase%20%2F%20Postgres-3ECF8E?logo=supabase)
![Tests](https://img.shields.io/badge/automated%20tests-2%2C400%2B-brightgreen)

> **About this repository.** This is the public showcase of a private project: screenshots, architecture, engineering notes and selected code samples. The full source code is private. See [For hiring managers](#for-hiring-managers) and [For shop owners](#for-shop-owners-and-businesses).

## Screenshots

**Web admin console**

| Dashboard | Orders |
|---|---|
| ![Dashboard](docs/screenshots/web-01-dashboard.jpg) | ![Orders](docs/screenshots/web-02-orders.jpg) |
| **Products** | **Bookings** |
| ![Products](docs/screenshots/web-03-products.jpg) | ![Bookings](docs/screenshots/web-04-bookings.jpg) |

**Mobile app: customer**

| Home | Shop | Book a service | Account |
|---|---|---|---|
| <img src="docs/screenshots/mobile-01-customer-home.jpg" width="190" alt="Customer home"> | <img src="docs/screenshots/mobile-05-customer-shop.jpg" width="190" alt="Shop"> | <img src="docs/screenshots/mobile-06-customer-services.jpg" width="190" alt="Book a service"> | <img src="docs/screenshots/mobile-07-customer-account.jpg" width="190" alt="Account"> |

**Mobile app: technician and branch leader**

| Technician attendance | Leader home | Leader tools |
|---|---|---|
| <img src="docs/screenshots/mobile-08-technician-attendance.jpg" width="190" alt="Technician attendance"> | <img src="docs/screenshots/mobile-09-leader-home.jpg" width="190" alt="Branch leader home"> | <img src="docs/screenshots/mobile-10-leader-menu.jpg" width="190" alt="Branch leader tools"> |

**Mobile app: admin**

| Dashboard | Tasks | Branches |
|---|---|---|
| <img src="docs/screenshots/mobile-02-admin-dashboard.jpg" width="190" alt="Admin dashboard"> | <img src="docs/screenshots/mobile-03-admin-tasks.jpg" width="190" alt="Admin tasks"> | <img src="docs/screenshots/mobile-04-admin-branches.jpg" width="190" alt="Admin branches"> |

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

![Architecture diagram](docs/architecture.svg)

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

- **Security.** Every table has row-level security. Sensitive actions are SQL functions that check the caller's role on the server, so the apps never write protected data directly. See [docs/security-model.md](docs/security-model.md).
- **Safe database changes.** 130+ migrations, each with a verify script that rolls itself back and must print `RESULT: ALL PASS`.
- **Tested business logic.** Money, points, order status, attendance and permissions are small pure functions (2,400+ automated tests). Rules: [docs/business-rules.md](docs/business-rules.md).
- **Bad networks.** An offline queue replays attendance taps in order, once, and only for the person who made them. See the [case study](docs/attendance-case-study.md) and the [code sample](samples/).
- **Known limits.** Payment gateways and an SMS provider are not connected yet (cash on delivery works today).

## For hiring managers

I built and own this product from idea to release: the requirements, the behaviour, how it is verified and how it ships. It shows product thinking (five roles, real shop workflows), a full stack I can direct and review (mobile, web admin, Postgres with row-level security), and quality discipline (tests, strict types, CI, verified migrations).

I am open to remote roles and agency work. A walkthrough of the private code is available on request.

## For shop owners and businesses

If you run several branches that sell and repair devices (mobile, laptop, CCTV, accessories), this platform can be white-labelled with your name, colours and currency and set up on your own backend. I offer licensing, setup and customisation. Contact me for a live demo.

## Contact

**Ahmar Behroz**

| | |
|---|---|
| Email | [ahmarbehroz30@gmail.com](mailto:ahmarbehroz30@gmail.com) |
| LinkedIn | [linkedin.com/in/ahmarbehroz30](https://www.linkedin.com/in/ahmar-behroz30/) |
| GitHub | [@ahmarbehroz30-spec](https://github.com/ahmarbehroz30-spec) |

---

© Ahmar Behroz. All rights reserved. See [LICENSE](LICENSE).

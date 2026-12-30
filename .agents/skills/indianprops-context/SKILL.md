---
name: indianprops-context
description: >-
  Project vision, BRD requirements, compliance and public-copy confidentiality
  guardrails, PostgreSQL directory architecture, and admin RBAC for IndianProps
  (a Prop Firm Match + Trustpilot style platform for Indian trading firms). Use
  when planning, building, or reviewing any feature, UI, database query, or copy
  for IndianProps.
---

# IndianProps — Project Context & Architecture Skill

## 1. Product Vision & Positioning

- **Concept:** A **Prop Firm Match + Trustpilot** hybrid tailored for Indian traders.
- **Brand:** **IndianProps**
- **Tagline:** *Discover. Compare. Trade Smarter.*
- **Positioning:** India's independent trading firm discovery and review platform.
- **Scope of Covered Businesses:** Proprietary trading firms, funded trader programmes, research-based evaluation labs, trading evaluation companies, simulated trading assessment providers, and similar trading businesses.

## 2. Non-Negotiable Guardrails (Compliance & Data Accuracy)

- **No Fabricated Data:** Never invent company data, ratings, active coupon codes, actual discounts, or reviews/payout claims. Unknown fields must remain `NULL` in PostgreSQL and render as `"Not disclosed"` in UI (never `0`).
- **Source & Attribution:** Store official source URLs and JSONB snapshots in `public.company_sources`. Never treat company-reported marketing metrics as independently verified; always show attribution (`Company reported` vs `Independently verified`).
- **Coupons:** Never publish `Expired`, `Unverified`, or `Disabled` coupons as active.
- **Discrepancies & Conflicts:** If official pages disagree, record the discrepancy (`has_conflict`, `conflict_notes`, `company_verifications`) rather than silently merging entities.
- **No Guarantees / Regulatory Clarity:** Never claim IndianProps guarantees legitimacy or payouts. Presence of a CIN or GSTIN never implies SEBI registration or approval.
- **Risk Disclosure Placement:** Keep the detailed Trading Risk Disclosure in the footer and `/risk-disclosure` page, never as a hero banner.
- **No Internal / Technical Details in Public UI (Security Hygiene):** Never reveal implementation or infrastructure details in user-facing copy — headings, badges, eyebrows, descriptions, tooltips, empty states, error messages, metadata, alt text, or console-visible strings. This includes database engine or schema names (PostgreSQL, SQL, JSONB, table/column names, migrations, seeds, queries), hosting/infrastructure (AWS, Amplify, backend URLs, environment variables, keys), framework/runtime (Next.js, React, server-side, cache), internal statuses or audit logs, admin emails, and raw errors or stack traces. Write only in user terms: "official sources", "listed firms", "updated regularly", "Not disclosed". Keep technical facts in server-only code and internal docs. When in doubt, remove the technical detail rather than rephrase it.
- **No Internal Review / Verification Tags on Public Firm Listings:** Do not display per-firm internal workflow labels such as `Verified`, `Partially verified`, `Information sourced`, `Under review`, `Unverified`, `Status: Active`, "Discrepancy / manual review note recorded", or `company_verifications` audit entries anywhere on public pages (cards, profiles, compare, filters, or serialized RSC payloads). Keep `verification_status`, `has_conflict`, `conflict_notes`, and verification logs in the database and `/admin` only. Public pages show firm details, official source links, neutral "Updated" dates, and required compliance attribution (e.g. "Company reported") — nothing that exposes our internal review process.

## 3. Current Codebase Architecture

- **Framework:** Next.js `16.5.3` (App Router), React 19, TypeScript, Tailwind CSS v4, shadcn/ui (`base-nova` style, `lucide-react` icons). Check `AGENTS.md` and `node_modules/next/dist/docs/` before writing Next.js code.
- **PostgreSQL & Amplify Gen 3:**
  - Schema lives in `migrations/20261228090000_create_directory_schema.sql` (14 directory/audit tables + `admin_users`), with RLS and read-only `anon, authenticated` grants on public directory tables.
  - Server-only DB pool in `src/lib/db.ts` using `@aws-amplifygen3/db-js` (`createDatabaseConnector().pgConfig()`) and `pg`. Never expose DB credentials to the browser.
  - Idempotent seed script in `scripts/seed-firms.ts` (`npm run seed:firms`) + dataset in `scripts/seed-data.ts`.
- **Routes:**
  - `/` (`src/app/page.tsx`) — Landing page with hero search/CTA wired to `/firms`.
  - `/firms` (`src/app/firms/page.tsx`) — Public PostgreSQL-backed trading firm directory with server-side parameterized filtering (`src/lib/firms-queries.ts`).
  - `/firms/[slug]` (`src/app/firms/[slug]/page.tsx`) — Dynamic firm profile with legal details, programmes, pricing tables, phases, rules, active coupons, metrics, and sources.
  - `/admin` (`src/app/admin/page.tsx` & `src/app/admin/actions.ts`) — Protected admin console. Uses `getAdminSession()` / `requireAdmin()` (`src/lib/admin-auth.ts`) with `createServerAuth` (cookie session store enabled in `src/lib/backend-client.ts`) and verifies the user against `public.admin_users` (or `ADMIN_EMAILS`). Google OAuth login alone does **not** grant admin access.
  - `/risk-disclosure` (`src/app/risk-disclosure/page.tsx`) — Static Trading Risk Disclosure page.

## 4. Post-MVP Roadmap

1. **Compare Page (`/compare`):** Side-by-side programme & rules comparison tool.
2. **Coupons & Deals (`/deals`):** Dedicated active deals page.
3. **Reviews, Payouts & Complaints:** Authenticated user submissions, payout verification vs. user-reported tagging, dispute tracking, and company responses.
4. **Legal Pages:** Dedicated pages for Terms & Conditions, Privacy Policy, and Affiliate Disclosure.

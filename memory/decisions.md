# Architectural Decisions — Sector 7

> Append-only. Never delete or modify a decision. If a decision is reversed, add a new ADR referencing the old one.

---

## ADR-001: Single Next.js Repo Over Turborepo Monorepo

**Date:** March 2026
**Status:** Accepted
**Context:** The RequirementsHub project used Turborepo with separate web and API apps. Sector 7 is a simpler operational tool — one app, one database, one deployment target.
**Decision:** Use a single Next.js 14+ repo with App Router. API routes and server actions handle backend logic. No separate backend service.
**Consequences:** Simpler deployment (one Vercel project), shared types without package boundaries, faster iteration. Trade-off: harder to split if backend needs to scale independently later.

---

## ADR-002: Full-Stack Next.js with Service Layer Pattern

**Date:** March 2026
**Status:** Accepted
**Context:** Without a separate NestJS backend, we need clear separation between HTTP handling and business logic.
**Decision:** API routes are thin handlers (validate → call service → return). All business logic lives in `src/services/`. Services receive `branchId` as a mandatory parameter. Prisma is accessed only from services, never from API routes or components directly.
**Consequences:** Testable business logic, consistent branch scoping, clear ownership boundaries for agents.

---

## ADR-003: Branch-Scoped Multi-Tenant from Day One

**Date:** March 2026
**Status:** Accepted
**Context:** Sector 7 plans to expand to multiple branches and franchise locations.
**Decision:** Every database entity (except Exercise library) includes `branchId`. Middleware extracts `branchId` from the authenticated user's session. All queries are scoped. Branch settings are per-branch.
**Consequences:** No schema migration needed for multi-branch. Slightly more complex queries, but prevents a painful retrofit later.

---

## ADR-004: Dexie.js + Workbox for Offline Workout Logging

**Date:** March 2026
**Status:** Accepted
**Context:** Gyms often have poor connectivity. Trainers need to log workouts without interruption.
**Decision:** Use Dexie.js (IndexedDB wrapper) for local-first workout storage. Workbox background sync queues writes and syncs when online. Conflict resolution: last-write-wins with timestamp comparison.
**Consequences:** Reliable gym-floor experience. Complexity in sync logic and conflict handling. Requires thorough testing with network toggling.

---

## ADR-005: WhatsApp Business API + FCM Dual-Channel Notifications

**Date:** March 2026
**Status:** Accepted
**Context:** WhatsApp is the dominant messaging platform for the target user base (India/Kerala). In-app notifications are needed for real-time events.
**Decision:** Use WhatsApp Business API with pre-approved templates for scheduled notifications (reminders, leave updates, reassignment). Use Firebase Cloud Messaging (FCM) for in-app push. WhatsApp failures fall back to in-app only.
**Consequences:** Requires Meta Business verification and template approval (start early). Two notification code paths to maintain.

---

## ADR-006: Soft Conflict Detection for Scheduling

**Date:** March 2026
**Status:** Accepted
**Context:** Trainers at Sector 7 sometimes handle multiple clients simultaneously (based on expertise).
**Decision:** Scheduling conflicts (two clients overlapping with same trainer) trigger a soft warning, not a hard block. Admin can acknowledge and override. All overrides are logged in the audit trail.
**Consequences:** Flexible real-world scheduling. Requires clear UI for conflict visibility and override confirmation.

---

## ADR-007: Audit Log as Append-Only PostgreSQL Table

**Date:** March 2026
**Status:** Accepted
**Context:** Business requires indefinite audit retention for trust and debugging.
**Decision:** AuditLog table is append-only (no UPDATE or DELETE). Stores old/new values as JSONB. Indexed by branchId, action, subjectType, actorId, and createdAt. Partition by month after first year if volume requires it.
**Consequences:** Simple, reliable, queryable. May grow large — partition strategy documented for future.

---

## ADR-008: shadcn/ui for Component Primitives

**Date:** March 2026
**Status:** Accepted
**Context:** Need a consistent, customizable UI component system without framework lock-in.
**Decision:** Use shadcn/ui (copy-paste components built on Radix UI + Tailwind). Components live in `src/components/ui/` and are fully owned by the project.
**Consequences:** Full control over components, no dependency on external package updates. Initial setup time to install needed components.

---

## ADR-009: Dark Theme with Orange Accent — Always-Dark Mode

**Date:** March 2026
**Status:** Accepted
**Context:** Sector 7's main website (sector7.in) uses a dark theme with orange (#E8651A) accent color. The PWA should match the gym's brand identity for a cohesive experience.
**Decision:** App uses dark mode only (no light/dark toggle). The `dark` class is applied to `<html>` root. Both `:root` and `.dark` CSS custom properties are set to the same dark theme values. Primary color is Sector 7 orange (`oklch(0.637 0.179 38.5)` ≈ `#E8651A`). Background is near-black (`oklch(0.13 0 0)`). Cards/popovers use slightly lighter dark (`oklch(0.17 0 0)`). Sidebar uses `oklch(0.15 0 0)` for visual hierarchy.
**Consequences:** Consistent brand identity. No need to maintain two color schemes. All semantic color tokens (bg-background, text-foreground, etc.) automatically apply the dark theme.

---

## ADR-010: Light/Dark Theme Toggle (Supersedes ADR-009)

**Date:** 2026-03-21
**Status:** Accepted (supersedes ADR-009)
**Context:** ADR-009 mandated always-dark mode. Post-launch UX review revealed that a light mode option improves usability in bright gym environments and aligns with modern SaaS expectations. The Sector 7 brand identity (orange accent, dark sidebar) is preserved in both modes.
**Decision:** Support both light and dark themes via `next-themes` with a toggle in TopNav. Dark mode remains the default. CSS custom properties use oklch color system with Tailwind v4's `@custom-variant dark`. The brand logo PNG (white text + orange 7 on transparent bg) is placed inside a dark rounded pill container (`bg-zinc-900 rounded-lg`) in light mode to maintain visibility; in dark mode the pill is removed (`dark:bg-transparent`).
**Consequences:** All pages and components must work in both themes. The `dark:` variant is used throughout Tailwind classes. Login page remains always-dark for brand consistency.

---

## ADR-011: Button Color Theory — Semantic Colors Over Primary Accent

**Date:** 2026-03-21
**Status:** Accepted
**Context:** The primary orange accent (`#E8652C`) was being used on all buttons regardless of action type. Orange reads as "warning" in UI conventions, making the interface feel aggressive and reducing visual hierarchy.
**Decision:** Reserve orange/primary for brand elements only (logo, active nav highlight, avatar accents). Assign semantic colors based on action type:

- **Blue** (`bg-blue-600`): Create/Add actions (Add Client, Add Trainer, New Schedule, Generate, Search)
- **Emerald green** (`bg-emerald-600`): Approve/Start/Confirm positive actions (Approve Leave, Start Session)
- **Red** (`destructive` variant): Destructive/dangerous actions (Delete, Reject)
- **Outline** (`variant="outline"`): Secondary/Cancel actions
- **Default/Ghost**: Navigation, toggles, minor actions
  **Consequences:** More intuitive UI — users can quickly identify action types by color. Applied across: admin scheduling, leaves, clients, trainers, exercises, kickboxing, reassignments, audit log pages.

---

## ADR-012: Status Badge Color Semantics

**Date:** 2026-03-21
**Status:** Accepted
**Context:** Active/Inactive and Paid/Pending badges all used the orange `default` Badge variant, making status information look like warnings.
**Decision:** Use semantic colors for status badges:

- **Active / Paid** → Emerald green (`bg-emerald-500/15 text-emerald-600`)
- **Pending** → Amber (`bg-amber-500/15 text-amber-600`)
- **Inactive** → Neutral zinc gray (`bg-zinc-500/15 text-zinc-500`)
  All use `variant="secondary"` as the base with custom color classes applied via `cn()`.
  **Consequences:** Badges convey meaning at a glance. Green = healthy/complete, amber = needs attention, gray = dormant.

---

## ADR-013: Inter + JetBrains Mono as App Fonts (originally ADR-010)

**Date:** March 2026
**Status:** Accepted
**Context:** Need a modern, highly legible font for a gym management app used on mobile. Default Geist font was functional but didn't match the brand's aesthetic.
**Decision:** Replace Geist with Inter (sans-serif) and JetBrains Mono (monospace), loaded via `next/font/google` for zero layout shift. Inter provides excellent readability at all sizes, widely adopted in modern SaaS/fitness apps.
**Consequences:** Slightly larger font download on first visit. Better brand alignment and readability.

---

## ADR-014: Dedicated Active Session Page Instead of Embedded Panel

**Date:** 2026-03-28
**Status:** Accepted
**Context:** The trainer dashboard had the active session timer, WorkoutLogger, and End Session button all embedded in the dashboard page. This made the dashboard cluttered and the workout logger hard to use on a phone.
**Decision:** Extracted the active session experience to `/trainer/session/[id]` (full-screen fixed layout). The dashboard now shows only a compact tappable banner for any IN_PROGRESS session. On Start, the API is called then `router.push('/trainer/session/${id}')` navigates away.
**Consequences:** Clean separation of concerns. Dashboard is a summary view; the session page owns the entire gym-floor workflow. Cannot go back to the dashboard accidentally mid-session.

---

## ADR-015: Idempotent Workout Saves via Delete-Then-Recreate

**Date:** 2026-03-28
**Status:** Accepted
**Context:** Each "Save Workout" call was creating NEW WorkoutLog records instead of replacing existing ones, causing duplicate exercise cards and split sets.
**Decision:** `createWorkoutLogs` in `workout.service.ts` now runs inside a transaction that: (1) finds all existing WorkoutLog IDs for the session, (2) deletes child WorkoutSet records first (FK constraint), (3) deletes parent WorkoutLog records, (4) re-creates everything fresh. This makes every save idempotent.
**Consequences:** Each save results in exactly one WorkoutLog per exercise. Stale duplicates in the DB (from before the fix) are handled by a client-side merge/dedup strategy in WorkoutLogger and the read-only session views.

---

## ADR-016: Score-Based Set Deduplication for Legacy Duplicate Records

**Date:** 2026-03-28
**Status:** Accepted
**Context:** Before ADR-015, the DB accumulated multiple WorkoutLog records for the same exercise in a session. The client-side dedup strategy needed to merge these without losing data.
**Decision:** For each group of duplicate WorkoutLog records (same exercise, same session), merge their sets by set number. For a given set number, keep whichever version has the most non-null fields (score = count of non-null fields). Applied identically in WorkoutLogger (editable), client session view (read-only), and trainer session view (read-only).
**Consequences:** No data loss from dedup. Works correctly even if the same set number appears in multiple logs with different data.

---

## ADR-017: Exercise Progress Modal in WorkoutLogger (Trainer Only)

**Date:** 2026-03-28
**Status:** Accepted
**Context:** Trainers need to quickly reference a client's historical performance for a specific exercise while logging the current session — without leaving the workout page.
**Decision:** Added a `TrendingUp` icon button to each exercise card in WorkoutLogger. Only rendered when `clientProfileId` prop is passed (trainer view). Tapping opens an in-page bottom-sheet modal that fetches from `GET /api/trainer/clients/[id]/exercise-progress?exerciseId=xxx` and renders an AreaChart with Latest / Best / Change stats.
**Consequences:** New optional prop `clientProfileId` on WorkoutLogger. New trainer API endpoint. The client read-only session view (`/client/session/[id]`) does not show this button as it doesn't pass `clientProfileId`.

---

## ADR-018: CROSSFIT_TRAINER as a Distinct UserRole

**Date:** 2026-04-04
**Status:** Accepted
**Context:** CrossFit module needs a trainer who can mark attendance but has no access to PT scheduling, workout logging, or other trainer features.
**Decision:** Add `CROSSFIT_TRAINER` as a new value in the `UserRole` enum, mirroring the `KICKBOXING_TRAINER` pattern. This keeps role-based access clean and explicit.
**Consequences:** Middleware and `hasRole()` checks throughout the codebase need to include `CROSSFIT_TRAINER` where `KICKBOXING_TRAINER` is included (e.g., admin user creation). Sidebar renders different nav for this role.

---

## ADR-019: CrossFit Community Feed Is Branch-Scoped

**Date:** 2026-04-04
**Status:** Accepted
**Context:** Phase 21 will add a community leaderboard and feed. Decision needed on whether community is per-branch (members see only their gym) or global (all branches see each other).
**Decision:** Community feed and leaderboard are branch-scoped. Members of Branch A cannot see posts or scores from Branch B. This matches the multi-tenant isolation model of the entire application.
**Consequences:** All `CommunityPost`, `CommunityReaction`, `CommunityComment` queries must be scoped to `branchId`. Leaderboard queries are also per-branch. No cross-branch data leakage.

---

## ADR-020: Auto-Post on Compound PR Is Opt-Out (Default On)

**Date:** 2026-04-04
**Status:** Accepted
**Context:** Phase 21 will auto-create community posts when a new compound lift PR is detected. Decision: opt-in (user must explicitly share) or opt-out (shared by default, user can hide).
**Decision:** Auto-post is opt-out — PRs are automatically shared to the community feed with `isAutoGenerated: true`. The trainer page shows a subtle banner "New PR detected — posted to community" with an option to remove the post. This maximises community engagement without friction.
**Consequences:** Need a delete/hide endpoint for auto-generated posts. Client profile settings should eventually include a "share PRs automatically" toggle (post-launch).

---

## ADR-021: shadcn Command Component for CrossFit Attendance Search

**Date:** 2026-04-04
**Status:** Accepted
**Context:** CrossFit trainer attendance page needs a searchable client picker. Options: add `react-select` npm package, or use shadcn's built-in `Command` component (Radix UI based).
**Decision:** Use shadcn `Command` component with `CommandInput` + `CommandList` for the attendance search combobox. This avoids a new npm dependency and is fully consistent with the existing shadcn/ui component system.
**Consequences:** No new dependency. The Command component already follows the project's Tailwind + dark/light theme setup. Search is triggered on each keystroke (debounced 300ms) via a client-side fetch to `/api/crossfit/clients/search?q=`.

---

## ADR-022: Multi-Shift Model Replaces Single Working-Hours Window

**Date:** 2026-04-23
**Status:** Accepted
**Context:** `TrainerProfile` had `workingHoursStart`, `workingHoursEnd`, `workingDays` — a single contiguous availability window per trainer per week. This didn't support trainers who work split shifts (e.g., morning 6–10 AND evening 17–21), or trainers whose shift times differ by day.
**Decision:** Introduce a `TrainerShift` model (`id, branchId, trainerProfileId, label, startTime, endTime, days: DayOfWeek[]`). A trainer can have multiple shifts. `workingHoursStart`/`workingHoursEnd` are deprecated (nulled by migration, kept nullable for one release cycle). `workingDays` is kept as a derived cache (union of all shift days), recomputed on every shift write via `recomputeWorkingDays()`.
**Zero-shift rule:** A trainer with no `TrainerShift` records is treated as all-day available on all days (backward compatibility). Services enforce this consistently in `isTimeWithinShifts()`.
**Predefined presets:** Morning (8 variants, 05:00–15:30 range) and Evening (8 variants, 15:30–23:00 range) presets surfaced in the UI. Custom shifts also supported.
**Admin pages:** `/admin/shifts` is the primary shift management surface (all trainers, all shifts). The trainer edit page (`/admin/trainers/[id]`) shows current shifts read-only and links to `/admin/shifts`. The new trainer page has an inline shift builder (shifts sent as part of `POST /api/admin/users`).
**Consequences:** Schedule creation, reassignment, availability-check, and availability-override services all use shift-based eligibility checks. The `availability-check` API smart mode and trainer mode both respect shift windows.

---

> **Note on ADR-023 → ADR-026 (reserved by Phase 24 plan):** These numbers are reserved for the
> per-package billing-cycle work outlined in `tasks/phase-24-billing-cycles.md`. Phase 24 was
> originally going to introduce `BillingCycleType` (CALENDAR_MONTH vs ANCHORED), an anchor-day
> clamp helper, idempotent cycle-end cron, and per-package carry-forward override. As of
> 2026-05-08, much of Phase 24's intent has been absorbed into Phase 25 by switching to
> per-package window accounting (ADR-029). The remaining Phase 24 work is the carry-forward
> processing cron and per-package carry-forward limit override, which will fill in 023–026
> when implemented.

---

## ADR-027: Branch-Scoped PT Package Plans Catalog

**Date:** 2026-05-08
**Status:** Accepted
**Context:** Admins were retyping `sessionsPerMonth` + `sessionCharge` for every new client mapping. Same combinations (e.g. 12 sessions / ₹4000 / monthly) recurred across many clients, causing typos and inconsistency. There was no central place to view, edit, or retire offered packages.
**Decision:** Introduce `PtPackagePlan` — a per-branch catalog of named plans (`name`, `sessionsPerMonth`, `pricePerCycle`, `sessionChargeAmount?`, `durationDays`, `description?`, `isActive`). Mapping carries an optional `planId` FK; selecting a plan in the mapping form auto-fills the relevant fields, but values stay editable per assignment. Plans cannot be hard-deleted — soft-deactivate via `isActive=false`, and `DELETE /api/admin/package-plans/[id]` returns 409 `PLAN_HAS_ACTIVE_ASSIGNMENTS` unless `?force=true` is passed (existing assignments keep their `planId` for historical reference).
**Consequences:** New admin page `/admin/settings/package-plans` for catalog management. Plan name uniqueness enforced per-branch (`@@unique([branchId, name])`). Mapping responses everywhere include `plan: { id, name } | null` so cards/chips can label assignments. Custom (no-plan) workflow preserved via `Custom (enter manually)` dropdown option.

---

## ADR-028: Plan Duration in Days for End-Date Auto-Derivation

**Date:** 2026-05-08
**Status:** Accepted
**Context:** When admin assigned a plan to a client (e.g. "Standard 3 — 90-day quarterly"), they still had to compute and enter the mapping's `endDate` manually. This was friction-heavy and error-prone for non-monthly plans.
**Decision:** Add `durationDays Int @default(30)` to `PtPackagePlan` (range 1–365). The mapping form auto-fills `endDate = startDate + durationDays` whenever a plan is selected. Recomputes if `startDate` is changed while a plan is selected. Admin can manually override the end date after auto-fill (override sticks until plan or start date changes again). UI surfaces preset chips (Monthly 30 / 60 / Quarterly 90 / 6 months 180 / Annual 365) plus a free number input.
**Consequences:** `durationDays` becomes the source of truth for "how long is one cycle." Combined with `sessionsPerMonth` it lets us compute `totalSessions` (see ADR-029). Edit-mode does not re-derive end date — start date isn't editable in the edit form, and historical `endDate` values are preserved unless admin explicitly changes the plan.

---

## ADR-029: Package-Window Session Accounting Replaces Calendar-Month Counting (Mapping Surfaces)

**Date:** 2026-05-08
**Status:** Accepted (supersedes parts of `tasks/phase-24-billing-cycles.md` regarding anchored cycles)
**Context:** Counting sessions by calendar month broke for any client whose membership cycle didn't align with calendar months — e.g. a 90-day plan starting Apr 23 spans portions of three calendar months, and the legacy "12 remaining this month" chip was meaningless. Phase 24 originally proposed a `BillingCycleType` enum + anchor-day helper to model recurring anchored cycles, but for our actual use case (one package = one finite window with `startDate` / `endDate`) that abstraction was overkill.
**Decision:** Treat each `PtPackage` as a single finite window. Add `totalSessions Int` to `PtPackage` as the authoritative count for the full window. New helper `getPackageWindowCounts(ptPackageId, branchId)` returns `{ totalSessions, used (= COMPLETED + NO_SHOW + onboardingUsedSessions across the window), upcoming (= SCHEDULED + IN_PROGRESS across the window), remaining (= max(0, total − used − upcoming)) }` plus `window: { start, end, totalDays, daysElapsed, daysRemaining }`. The scheduling modal binds to this helper via `GET /api/admin/mappings/[id]/window-counts`. `totalSessions` is auto-computed at create time as `sessionsPerMonth × round(durationDays / 30)` when a plan is selected; admin can override per assignment.
**Consequences:** "Remaining" is now package-wide, not month-wide — admins booking sessions for a 90-day plan see "30 remaining" instead of "12 remaining (this calendar month)". `sessionsPerMonth` survives as the rate label but is no longer authoritative. Other surfaces that still use calendar-month counters (`/api/client/dashboard`, `/api/trainer/clients`) are unaffected for now and will be migrated only if/when they need the package-window view; this ADR scopes the change to the scheduling/mapping surfaces. When Phase 24's recurring-cycle cron eventually lands, it will create new `PtPackage` rows for each cycle rollover rather than re-using the same row across multiple cycles — so the per-window model continues to apply.

---

## ADR-030: Onboarding Backfill as Integer Offset on PtPackage (Not Synthetic Session Rows)

**Date:** 2026-05-08
**Status:** Accepted
**Context:** Onboarding scenario: a client physically started months ago and has already used some sessions before the app went live. We need to record those used sessions so the remaining-sessions count is accurate, without polluting attendance, workout history, or trainer utilization analytics with fake events.
**Decision:** Add `onboardingUsedSessions Int @default(0)` and `onboardingNotes String?` to `PtPackage`. The integer counts toward `used` in `getPackageWindowCounts` but creates no `SessionInstance` rows. The mapping form exposes both fields under an "Onboarding adjustment" group on create and edit. Audit log captures every change to these fields (set/edit/clear) via the existing `PT_PACKAGE_UPDATED` audit action with old/new values.
**Consequences:** No data-pollution side effects on attendance, no-show rates, or workout reports. The offset is per-package and does not auto-clear at cycle end (Phase 24's cron, when it lands, will optionally clear it on rollover). Admin can edit at any time. The amber "Onboarding adjustment" group label on the mapping form keeps the offset visible so it's not forgotten. Once a future cycle starts (by creating a new `PtPackage`), it will not inherit the previous package's onboarding offset.

---

## ADR-031: Rest Timer in Postgres, Not Redis (Recovers from Earlier Redis Choice)

**Date:** 2026-05-10
**Status:** Accepted (supersedes the brief Phase 1 decision to use Upstash Redis for the rest timer)
**Context:** The trainer's rest timer started life as an in-process `Map` in a Next.js route handler, which broke under any restart or multi-instance deploy. The fix initially shipped used Upstash Redis with a 2h TTL key per session. After deploying, two issues surfaced: (a) the rest timer must be visible to the **client** as well as the trainer (PT clients log in on their own device during a session and want to see "01:54 remaining" too), which makes it shared state — fine on Redis, but the keepalive + GET-prev-before-PUT pattern was projected to consume ~390K Upstash commands/month at 50 PT clients/day, leaving zero free-tier headroom for growth; (b) Postgres (Neon) is already paid for, the data is small (one row per active session), and a periodic cleanup of `WHERE updatedAt < now() - 1 day` solves the lack of native TTL.
**Decision:** Store the rest timer in Postgres as a dedicated `RestTimer` model keyed by `sessionInstanceId` (1:1 with `SessionInstance`, `onDelete: Cascade`). Wire format on the API stays the same (ms-since-epoch numbers) so the existing `useRestTimer` hook is unchanged. Pusher (`REST_TIMER_UPDATED` event on `session-{id}`) keeps cross-device sync between trainer and client without polling. Auth: any actor with `assertSessionAccess` (trainer or client of the session, branch-scoped) can read **and** mutate — keeps current UX where the client can also tap Stop on their own pill.
**Consequences:** Zero recurring cost for rest timer storage. Free Phase-4 analytics path: a future `RestEvent` log table can be added alongside without disturbing the live-state row. Lose the auto-eviction TTL Redis gave us, replaced with a daily cleanup job (or query-time filter). Slightly higher per-write latency (~10ms Postgres vs ~5ms Upstash REST) — irrelevant for the tap-Start UX. Removes Redis as a dependency entirely; `@upstash/redis` uninstalled, `UPSTASH_*` env vars removed.

---

## ADR-032: Admin TV Leaderboard Dashboard — Device Bearer Auth + Opt-In Display + Branch-Scoped Pusher

**Date:** 2026-05-11
**Status:** Accepted
**Context:** Gym wants a wall-mounted TV that rotates motivational panels — top lifters this month, attendance streaks, badges unlocked, latest PRs, live "now training" status — to differentiate from neighbouring gyms. The TV is unattended, mounted high (so text must be large), and shows the same client data the app already collects. Three design questions had to be resolved together before any code: (a) how does an unattended device authenticate without a username/password, (b) what's the consent posture for displaying a member's name/photo/PR on a public wall, and (c) how do we celebrate fresh PRs in real time without rewiring the existing `session-{id}` / `user-{id}` Pusher channels.

**Decision:**

- **New role + new auth surface.** Add `TV_DISPLAY` to `UserRole`. The TV authenticates with a long-lived bearer token from a new `TvDevice` row keyed to a branch (registered by `BRANCH_ADMIN`). Tokens are stored as bcrypt hashes; plaintext is returned exactly once on creation. The role has read-only access to `/api/admin/tv/*` and is branch-scoped — it cannot read any other admin surface, can never see PII for opted-out clients, and never mutates. This pattern lets us tighten the role's data access independently of the BRANCH_ADMIN persona.
- **Opt-in display.** Add `ClientProfile.showOnTv Boolean @default(false)`. Clients with `showOnTv=false` are excluded from name/photo panels and live PR/badge takeovers, but still count toward anonymous aggregates (total volume, attendance counts). Default-off is the conservative choice — putting someone's name and weight loss on a public TV without consent is exactly the kind of thing that erodes trust, and the marginal cost of a one-tap opt-in is low. Client-facing toggle lives at `PUT /api/client/profile/tv-opt-in`.
- **Branch-scoped Pusher channel.** New channel `branch-{branchId}` carries five events: `PR_ACHIEVED`, `BADGE_UNLOCKED`, `SESSION_STARTED_TV`, `TV_PIN_CHANGED`, `TV_SHOUTOUT`. `PR_ACHIEVED` triggers a 10-second full-screen confetti takeover and is **only** fired for compound-PR detections (squat / bench / deadlift / OHP, matching the existing `Exercise.isCompound` flag) — not every badge unlock, because frequent takeovers fatigue viewers. Existing `session-{id}` / `user-{id}` channels are untouched.
- **Admin pin / shoutout from phone.** New `TvControlState` singleton per branch. Admin hits `POST /api/admin/tv-control` from `/admin/tv-control` on their phone to freeze the rotation on one panel (`pinnedPanel`) or push a transient banner (`shoutout` with `shoutoutExpiresAt`). Pusher broadcasts the change to the TV so it reacts within a couple of seconds.
- **Strict calendar month window.** All month-scoped aggregates use the calendar month (Asia/Kolkata). A trailing-30d fallback for day-1 (when month-counts are sparse) is explicitly punted to v2.
- **Server-side caching.** `GET /api/admin/tv/dashboard` is 60s-cached per branch; `GET /api/admin/tv/live` is 10s-cached. TVs hit the dashboard once a minute and rely on Pusher for fresh PR events between refreshes.
- **15-second panel rotation, gendered lift / volume panels.** Per operator preference: enough time to read at 10ft. Lift and volume leaderboards return `{ male: [...], female: [...] }` shaped payloads; streaks / attendance / live-now panels stay flat (unisex metrics).

**Consequences:**

- Three new audit actions registered: `TV_DEVICE_REGISTERED` / `TV_DEVICE_REVOKED`, `TV_PIN_SET`, `TV_SHOUTOUT_BROADCAST`, plus `CLIENT_TV_OPT_IN_TOGGLED` for the client toggle.
- All existing role checks in services and middleware must include `TV_DISPLAY` in their negative lists (it can NEVER appear in a write path) and in the positive list for the new `/api/admin/tv/*` read paths.
- `workout.service` and `badge.service` gain a one-line hook to fire the new Pusher events when the actor has `showOnTv=true`. Hooks are best-effort (try/catch with log) — never block the underlying write on Pusher failure.
- Token storage as bcrypt means we cannot show the token after creation; ops needs to record it during device pairing or revoke and re-issue.
- v2 panels (body transformations, class champions, hardest workers, exercise milestones, new members, praise board) are deliberately out of scope for this phase; the dashboard payload shape leaves room to add them without contract breaks.
- Future option: a `TvDevice.allowedPanels String[]` field could let different TVs in the same branch show different subsets — not built now, but the schema accommodates it as a low-friction addition.

---

## ADR-033: TV Display Uses Polling, Not Pusher (Supersedes the Pusher Transport Decision in ADR-032)

**Date:** 2026-05-12
**Status:** Accepted (supersedes the Pusher-transport parts of ADR-032; the auth, role, opt-in, and pin/shoutout decisions in ADR-032 stand unchanged)

**Context:** ADR-032 specified a new `branch-{branchId}` Pusher channel as the transport for fresh PR celebrations, badge unlocks, live-now updates, and admin pin/shoutout broadcasts to the gym TV. The motivation was "instant" UI updates. After building it end-to-end, the picture changed: the TV is an unattended, wall-mounted display with no user input. A 5–10 second lag between a workout being logged and the confetti firing is not visible to anyone — by the time someone looks up at the TV, polling will have caught the event. Pusher was buying us "instant" rather than "≤10s" at the cost of: an additional always-on service dependency, env-var sprawl, a silent-failure mode (a dropped Pusher connection looks identical to "no PRs happening"), and operational complexity for what is fundamentally a one-way display.

**Decision:** Remove the `branch-{branchId}` Pusher channel and all its event types (`PR_ACHIEVED`, `BADGE_UNLOCKED`, `SESSION_STARTED_TV`, `TV_PIN_CHANGED`, `TV_SHOUTOUT`). The TV display fetches everything via two HTTP polls:

- `GET /api/admin/tv/dashboard` every **60s** — the heavy aggregates (compound leaderboards, volume kings, streaks, badges this month, perfect attendance).
- `GET /api/admin/tv/live` every **10s** — `liveNow` sessions, `latestPRs` (last 7 days), AND the current `control` block (`pinnedPanel`, `shoutout`). The `control` block was moved into this faster cadence so pin/shoutout reactions feel responsive (≤10s) without speeding the heavy dashboard call.

Confetti detection: the TV client keeps a `lastSeenPrAt` watermark (ref, not state). On the first successful payload it sets the watermark to the newest existing PR's `achievedAt`, suppressing replay. On subsequent payloads, any PR with `achievedAt > watermark` is queued for a 10-second full-screen takeover (oldest first if multiple) and the watermark advances. Both `/dashboard` and `/live` feed the same diff function — they can return the same PR and the watermark check de-dupes.

Removed code: `triggerBranchEvent` and its payload types from `src/lib/pusher.ts`; the hook in `workout.service.ts` after compound-PR detection; the hook in `badge.service.ts` `awardBadge`; the `SESSION_STARTED_TV` fire in `session.service.ts` `startSession`; the Pusher fanout in `tv-control.service.ts` `updateTvControlState`. Pusher dependencies for trainer/client real-time (`session-{id}` rest timer + pause, `user-{id}` notifications) are untouched.

**Consequences:**

- Confetti, pin reactions, and shoutout banner all lag up to **10 seconds** behind the underlying event. Live-now session count lags up to 10s. Badge feed and other heavy panels lag up to 60s. All acceptable for a wall display.
- Removes a class of silent failures. If a poll fails, the next poll in 10s retries; the TV self-heals. Pusher would have shown a stale screen until manually reset.
- One fewer thing to provision for new deployments — TVs work as long as the device can reach the dashboard host. No new Pusher app, no new env vars, no NEXT_PUBLIC_PUSHER_KEY needed on the TV side.
- Bandwidth cost increases mildly: one extra `/live` call every 10s per TV. The payload is ~5KB, so 30KB/min/TV — negligible.
- The TV display's load on Pusher is now zero. The existing Pusher quota is reserved entirely for trainer/client session sync, which genuinely needs sub-second updates and won't be diluted by branch-wide fanout.
- ADR-032's other decisions (`TV_DISPLAY` role, `TvDevice` bearer auth, `ClientProfile.showOnTv` opt-in, gendered leaderboards, 15s rotation, admin pin from phone, strict-month window) all stand unchanged. Only the transport layer flipped.
- The `branch-{branchId}` channel name is now retired and should not be reused for unrelated purposes — naming consistency for any future broadcast feature is better than recycling.

---

## ADR-034: Cloudinary for Profile Image Storage with Face-Aware Crop Baked Into Stored URL

**Date:** 2026-05-13
**Status:** Accepted

**Context:** The TV leaderboard renders `User.profileImageUrl` directly via `<img>` tags in `TvPanel` (medal pips, volume rows, PR feed, etc.). Until now that field has been a free-text column with no upload mechanism — values were either null or seeded externally. We needed a real upload pipeline reachable by both admins (managing client records) and clients themselves (settings page). Constraints: small gym, a few dozen images per branch; TV display benefits from face-centered crops since heads get cut off when an off-center photo lands in a circular medal pip; storing image bytes in Postgres (bytea) bloats the DB and gives us no CDN.

**Decision:**

- **Storage:** Cloudinary, configured with `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET`. Uploads go into `sector7/profile-images/{branchId}/{userId}` with `overwrite: true`, so re-uploads replace the same asset (no Cloudinary asset cleanup needed on update). Cost: free tier covers many years of this workload.
- **Upload transport:** server-side multipart upload via API routes (`POST /api/admin/users/[id]/profile-image`, `POST /api/client/profile/image`). The browser sends `multipart/form-data` with a single `file` field to our Next.js route, the route streams the buffer to Cloudinary using the SDK and the secret. Rejected: client-side signed uploads — more moving parts (signature endpoint, CORS, browser-direct-to-third-party) for negligible bandwidth savings at our scale.
- **Stored URL form:** the value persisted into `User.profileImageUrl` is a Cloudinary delivery URL with face-aware crop baked in: `c_fill,g_face,w_400,h_400,f_auto,q_auto`. Consumers (TV panels, community feed, admin lists, client avatars) render the URL directly. They do not call back into Cloudinary for transforms, and they do not need to know which provider is behind the URL.
- **Validation at edge:** mime type ∈ {`image/jpeg`, `image/png`, `image/webp`}; size ≤ 5 MB. Both checked in the service layer before the Cloudinary call.
- **Auth surfaces, dual entry points:** admin endpoint is `BRANCH_ADMIN | SUPER_ADMIN`, branch-scoped to caller. Client endpoint is `CLIENT` only, always scoped to caller's own row — clients cannot upload for other users. The TV opt-in (`ClientProfile.showOnTv`) remains a separate, independent toggle: uploading a photo does not auto-opt-in to the TV; opting in without a photo just falls back to initials. Decoupling is intentional — uploading a photo is broadly useful (community feed, avatars), TV visibility is a separate consent.
- **Deletion semantics:** `DELETE` clears `User.profileImageUrl` to `null` but leaves the Cloudinary asset orphaned. Reasoning: assets are tiny (KBs), `overwrite: true` means re-uploads reclaim the slot, and Cloudinary's free tier is generous. Revisit if storage telemetry shows actual pressure.

**Consequences:**

- New runtime dependency on Cloudinary. Missing env vars surface as `CLOUDINARY_NOT_CONFIGURED` (500) with a clear message, not a silent fail.
- Two new audit actions: `USER_PROFILE_IMAGE_UPDATED`, `USER_PROFILE_IMAGE_REMOVED`. Audit captures old/new URL — useful for "who replaced this photo?".
- `User.profileImageUrl` semantics tightened: it is now a Cloudinary delivery URL with transforms baked in. Anything seeded outside Cloudinary will still work (it's just a string), but pages rendering at face-centered medal-pip sizes will look better when the value comes from this pipeline.
- Trainer photos use the same plumbing if a future task wires the admin trainer page through the same uploader and same `/api/admin/users/[id]/profile-image` endpoint — no new infrastructure needed.
- Optional follow-ups (not built now): (a) crop/zoom UI in the browser before upload; (b) explicit asset deletion on remove; (c) signed upload presets for client-direct-to-Cloudinary; (d) image moderation hook. All of these would slot in without breaking the stored-URL contract.

---

## ADR-035: TV Pin Is a Panel Subset, Not a Single Panel (Supersedes the Single-Pin Part of ADR-032)

**Date:** 2026-05-14
**Status:** Accepted (supersedes the single-`pinnedPanel` decision in ADR-032; everything else in ADR-032/033 stands)

**Context:** ADR-032 gave the admin a single-panel pin — `TvControlState.pinnedPanel String?`, where non-null froze the TV rotation on exactly one panel and null meant auto-rotate everything. In practice operators wanted to show a _handful_ of panels (e.g. the three compound lifts during a meet, skipping events/PRs) without freezing on just one. The single-pin model couldn't express "rotate through this subset."

**Decision:** Replace `pinnedPanel String?` with `pinnedPanels String[]` on `TvControlState`. Semantics:

- **`[]` (empty)** — auto-rotate through the full deck (leaderboards + latest PRs + events + announcement slides). Same as the old `null`.
- **One entry** — TV shows only that panel; rotation has nothing to advance to, so it is effectively frozen. Subsumes the old single-pin behavior.
- **Multiple entries** — TV rotates through only those panels, 15s each, in deck order.

The TV (`TvDashboard`) computes an `activeDeck` = the full deck filtered to the pinned subset (or the full deck when the subset is empty). Safety valve: if the pinned set matches _nothing_ currently in the deck (e.g. all pinned panels are hidden, like `events` with zero upcoming events), it falls back to the full deck so the screen never goes blank. Announcement slides are excluded from a non-empty pinned subset — pinning is about the fixed panels, announcements are their own opt-in deck.

Admin UI (`/admin/tv-control`) becomes a multi-select: each panel button toggles membership, a "Clear" button empties the set, and the banner reads "Rotating N: …" instead of "Currently pinned: …".

**Migration:** `20260514100000_tv_control_multi_pin` adds `pinnedPanels TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[]`, backfills it from the old `pinnedPanel` (one-element array where it was set), then drops `pinnedPanel`. Applied to local Docker first, then Neon.

**Consequences:**

- `TV_PIN_SET` audit rows now carry `pinnedPanels` arrays in old/new value instead of a single string.
- `updateTvControlState` compares pin sets order-insensitively (`samePanels`) so re-saving the same subset in a different order doesn't emit a spurious audit row.
- API contract: `POST /api/admin/tv-control` takes `pinnedPanels?: string[]`; the `control` block in `TvLivePayload` / `TvDashboardPayload` carries `pinnedPanels: string[]`.
- The `TV_PIN_SET` audit action name is unchanged — it still describes the same intent, just with richer payload.
- ADR-032's auth/role/opt-in/gendered-leaderboard decisions and ADR-033's polling transport are untouched.

---

## ADR-036: Workout Logging Becomes Shared Between Trainer and Client on PT Sessions

**Date:** 2026-05-16
**Status:** Accepted

**Context:** When the app shipped, only trainers could log workouts during a PT session — clients had a read-only view that polled every 10s for the trainer's edits. In day-to-day use the trainers reported this as an overhead: they're physically helping the client lift, but they're also expected to type reps/weights into a phone between sets. The clients on the floor have idle hands and would happily enter their own numbers if the app let them. The asymmetric design also created drift between the two pages — `/trainer/session/[id]` (1155 lines, multi-session tabs + hero + rest-timer pill + sheet + WorkoutLogger) and `/client/session/[id]` (1036 lines, back-nav + info-strip + read-only exercise cards + duplicate copies of the rest-timer pill/sheet). The rest-timer and session-pause routes were already shared (`/api/sessions/[id]/rest-timer`, `/api/sessions/[id]/pause`) using a common `assertSessionAccess` helper — workout logging was the only mutating surface still locked to the `TRAINER` role.

Out-of-scope for this ADR (deferred to a follow-up phase): non-PT gym members logging "solo workouts" outside any `SessionInstance`. That requires either a new `SoloWorkout` model or making `SessionInstance.trainerProfileId` nullable, both of which have wider blast radius. This ADR scopes the change strictly to **existing PT sessions** — i.e. sessions backed by an active `PtPackage`.

**Decision:**

- **New shared route family.** `POST /api/sessions/[id]/workouts`, `PUT /api/sessions/[id]/workouts/[logId]`, `DELETE /api/sessions/[id]/workouts/[logId]`. Authorization is delegated to the existing `assertSessionAccess(sessionId, branchId, trainerProfileId, clientProfileId)` helper used by the rest-timer and pause routes — caller must be the trainer or the client of the session. Branch-scoped. 403 otherwise. Mutations are still gated on `session.status === 'IN_PROGRESS' | 'COMPLETED'` so a scheduled-but-not-yet-started session can't be written into.

- **Service signature change.** `workout.service.createWorkoutLogs` / `updateWorkoutLog` / `deleteWorkoutLog` now take `{ actorUserId, actorTrainerProfileId, actorClientProfileId, branchId }` instead of a single `trainerProfileId`. Internally they call `assertSessionAccess` so trainer-as-actor and client-as-actor share one authorization code path. Audit rows record `actorId = userId` plus `metadata.loggedBy ∈ { TRAINER, CLIENT }` so reports/replay tools can tell who entered each row.

- **PR auto-post attribution.** Compound-PR auto-posts (ADR-020) continue to be owned by `clientProfileId` regardless of who saved — the lifter is always the post author, the logger is just the entry point. This avoids the awkward case where a trainer-saved PR would otherwise route differently in the community feed than a client-saved PR for the same lift.

- **Legacy routes remain.** `POST /api/trainer/workouts`, `PUT /api/trainer/workouts/[id]`, `DELETE /api/trainer/workouts/[id]`, and `POST /api/trainer/workouts/sync` are kept alive as TRAINER-only thin pass-throughs to the same service. They are marked `@deprecated` in the route files. Reason: the PWA's offline-sync flow (`src/lib/offline-sync.ts`) still POSTs to `/api/trainer/workouts/sync` and rewriting that against the new shared route is a separate, larger change. The new direct path through `/api/sessions/[id]/workouts` is what `WorkoutLogger` uses for the live foreground save.

- **Lifecycle transitions stay trainer-only.** `POST /api/trainer/sessions/[id]/start` / `/end` / `/no-show` are untouched. Rationale: starting a session marks attendance, ending it commits `actualDurationMin`, and no-show is the operational signal the trainer owns. Clients viewing a `SCHEDULED` session see a "Waiting for trainer to start" state instead of the logger. End and no-show on `IN_PROGRESS` sessions remain trainer-only on the same grounds.

- **Frontend factoring.** The original plan (clarified with the operator before coding) was to extract a single `<SessionLiveView />` and reduce both routes to thin wrappers. In practice the two pages have legitimately divergent shells — the trainer page owns multi-session tab strips with `OthersChip` rest-timer escalation across concurrent clients, a purple hero card with avatar progress ring and End/Pause cluster, and a sticky chip strip; the client page owns a single-session back-nav header and `InlineTimer` in the top bar. Forcing them into one shell would either gut the trainer's multi-client UX or balloon a shared component with role-keyed branches. The pragmatic factoring shipped instead:
  - `src/components/session/RestTimerUI.tsx` — `<RestTimerPillInline>`, `<RestTimerPillFloating>`, `<RestTimerSheet>`. Both pages had byte-for-byte duplicates of these; they now live in one place. The two pill variants are intentional — the trainer dock anchors the pill above the workout list (`Inline`), the client page has no dock so the pill floats (`Floating`).
  - `src/hooks/useRestAutofill.ts` — surfaces the most-recently-finished rest-timer total to the workout logger so the next "Add Set" prefills `restSec`. Resets on `activeSessionId` change to prevent cross-client bleed (the trainer's reported clash).
  - The client page now mounts `<WorkoutLogger />` with full write access instead of the read-only exercise cards. The 10s polling stays in place but pauses while `hasUnsaved === true` so server refreshes can't clobber local edits mid-type.

- **Helper-endpoint widening.** The `WorkoutLogger` calls five trainer-namespaced helper endpoints when `clientProfileId` is set (`last-sets`, `workout-history`, `exercise-progress`, `recent-exercises-by-muscle`, `muscle-group-recency`). Forcing the logger to skip these when run by a client would gut the prefill / suggestions / progress-modal UX. The endpoints are widened in place via a small `canReadClientTrainingData(user, clientProfileId)` helper in `@/lib/auth`: it returns true for trainers/admins (existing) **and** for clients viewing their own profile (`user.clientProfileId === clientProfileId`). The URLs stay under `/api/trainer/*` — they're read-only helpers, the path is a historical naming artifact, not a permission boundary. Considered and rejected: (a) duplicate every endpoint under `/api/client/*` (4× more code, no functional gain), (b) move them under `/api/sessions/[id]/*` (right factoring long-term, big mechanical change for Phase 1 scope).

**Consequences:**

- Both pages now share the same save path; the asymmetry that produced drift is gone. Future workout-logging features land in one place (the shared route + the `WorkoutLogger`).
- The audit trail gains a `loggedBy` discriminator — useful for the eventual "who edited this set" investigation that previously had to infer from `actorId` + role lookup. The discriminator covers the unlikely-but-possible case where a single user holds both `TRAINER` and `CLIENT` profiles (e.g. a former PT signed up as a member) — the field reflects which profile they presented when saving.
- Client-side polling on `IN_PROGRESS` sessions remains 10s, but pauses while the client has unsaved local edits. This narrows the race window where a server refresh could overwrite mid-type input. The cap is asymmetric write conflicts between trainer and client editing the same set within ~800ms of each other; the auto-save hash check makes last-writer-wins acceptable for that case (same model as the rest-timer).
- The `/api/trainer/clients/[id]/*` namespace now has two classes of routes: write-paths (trainer-only) and read helpers (trainer OR self). The naming inconsistency is documented in the helper itself — a future cleanup may rename the read endpoints under `/api/sessions/[id]/*` once the appetite for the bigger refactor lands.
- Solo-workout / non-PT-client logging deferred to a separate ADR. Schema today permits a `ClientProfile` to exist without a `PtPackage` (read paths like `/api/client/workouts` already filter purely on `clientProfileId`), but the write path requires a `SessionInstance` which requires an active `PtPackage`. Closing that gap is a new model (`SoloWorkout`) or a nullable trainer on `SessionInstance` — either is a phase of its own.
- Pre-existing test gap fixed as a side effect: `tests/unit/workout-service.test.ts` had a `$transaction` mock missing `tx.workoutLog.findMany` since the ADR-015 upsert change; one test ("should create workout logs in transaction and audit") was already failing on `main`. The mock now matches the upsert path, all 10 tests in that file pass, and seven new tests in `tests/unit/workout-shared-access.test.ts` cover the trainer/client/outsider/branch-mismatch/scheduled-status matrix for the new shared access model.

---

## ADR-038: Re-introduce `branch-{branchId}` Pusher Channel for Instant TV PR Celebration + Leaderboard-Jump (Narrows ADR-033)

**Date:** 2026-05-16
**Status:** Accepted (narrows the polling-only transport from ADR-033 for two specific event types; everything else in ADR-032/033/035 stands)

**Context:** ADR-033 retired the `branch-{branchId}` Pusher channel and migrated the TV display to a polling-only transport (60s dashboard + 10s live). The argument was that the TV is unattended — a 5–10s lag between event and screen update is invisible to a viewer who only glances up occasionally. That argument still holds for _passive_ signals (badges, live-now counts, pinned-panel changes, announcements, events). It does **not** hold for active celebration moments. Two new requirements from the operator surfaced after the v1 TV shipped:

1. **Instant PR celebration.** When a member hits a new compound PR, the gym wants confetti on the TV within ~1s — not "by the next 10s poll." The lag changes the meaning: a confetti overlay that fires 8s after a successful lift reads as decorative; one that fires the moment the trainer (or client) taps Save reads as the gym noticing.
2. **Race-position-swap animation on leaderboard reorder.** When a PR pushes someone into or within the top 3 of a compound leaderboard, the TV should interrupt the current rotation slide, jump to that compound leaderboard, and animate the rank swap (Framer Motion `layout` on stable-keyed rows — the F1-style position shuffle). Polling can eventually render the new ordering, but it cannot tell the TV "switch to this slide _now_."

Cost was the explicit blocker that drove ADR-033 and a related deferral (the cross-session rest alert was deferred for Pusher-cost reasons, per the operator's auto-memory). The cost shape here is different and bounded: the TV is one persistent connection per branch, events fire only on compound-PR detection (a handful per day per branch — single-digit events per branch per day on the current member base), and the existing trainer/client `session-{id}` channels already dominate quota usage. Adding the TV branch channel is a rounding error against that baseline.

**Decision:** Re-introduce `branch-{branchId}` Pusher channel with a **narrowed scope** — only two event types, both tied to compound-PR detection:

- **`PR_CELEBRATED`** — fired by `workout.service.createWorkoutLogs` immediately after a fresh compound PR is detected. The emission point is the same `else` branch that creates the auto-generated `CommunityPost` (i.e. `isCompound && maxWeight > prevMaxKg && !existingAutoPost`). This gives the same per-session dedup posture as the trainer's "🏆 New PR posted" banner — auto-save firing every ~800ms during mid-edit corrections (e.g. typing "4515" before correcting to "45") does not double-emit. Subsequent saves take the existing-auto-post update path and skip emission. Payload: `{ clientProfileId, clientName, profileImageUrl, exerciseId, exerciseName, slotKey, weightKg, reps, achievedAt }`. The TV pushes the payload directly into its existing PR-takeover queue, advancing the `lastSeenPrAt` watermark so the parallel `/api/admin/tv/live` poll de-duplicates the same PR if both transports deliver it.

- **`LEADERBOARD_CHANGED`** — fired in the same code path with payload `{ slotKey, exerciseId }`. `slotKey` is one of `'bench' | 'squat' | 'deadlift' | 'ohp' | null`; `null` means the PR's exercise doesn't map to a displayed compound slot (e.g. accessory lift), in which case the TV refetches but does not jump. The TV calls `fetchDashboard()` (cache busted server-side — see below) and, when `slotKey` is non-null and present in `activeDeck`, advances `panelIndex` to that slot. Per operator instruction the race-condition policy is: **interrupt the current slide and jump to the leaderboard, then continue the cycle.** The existing 15s rotation timer naturally resumes from the new index.

**Server-side cache invalidation.** Both `tv-dashboard.service` (60s in-process cache, keyed `branchId:month`) and `tv-live.service` (10s in-process cache, keyed `branchId`) gain a `invalidateTvXxxCacheForBranch(branchId)` export. The workout-save path invalidates both for the affected branch BEFORE firing the Pusher events, so the TV's immediate refetch — kicked off by `LEADERBOARD_CHANGED` — reads the new state instead of the stale snapshot. Other consumers of these caches (a single 60s/10s tick under normal load) are unaffected.

**Stable row keys for layout animation.** `LeaderRow` gains `clientProfileId`. The leaderboard SQL in `getCompoundLeaderboardForExercise` already groups by `cp.id`; the change is purely additive (one more column in the SELECT). `TvPanel` keys `LeaderRowCard` by `clientProfileId` (was: `${clientName}-${i}`, index-based — which forced React to remount rows on every re-rank and defeated any Framer-Motion `layout` animation). Each row is wrapped in `<motion.div layout>` inside a `<motion.div layout>` container; the position swap is a function of stable keys + layout — no manual diffing of "who moved where" required.

**What's still polled, deliberately.** Live-now counts, badge unlocks, perfect-attendance, streaks, announcement/event changes, pin/shoutout — all stay on the polling path (ADR-033's `/api/admin/tv/live` 10s + `/api/admin/tv/dashboard` 60s). None of them benefit from instant delivery in the way a celebration moment does. Keeping the Pusher scope narrow keeps quota usage predictable and lets ADR-033's polling-fallback property hold for the rest of the TV surface — if Pusher fails or the TV's connection drops, only confetti and the leaderboard-jump animation lag (back to ≤10s); everything else continues unchanged.

**Auth.** The channel is public (no presence/private auth handshake needed). Payloads are non-sensitive (first/last name + lift weight — the same data the wall display already broadcasts via the polling endpoints). The TV authenticates to the polling endpoints via its bearer token; the Pusher channel is purely a notification stream that triggers those polling endpoints to be hit fresh. Anyone with `NEXT_PUBLIC_PUSHER_KEY` and the branch ID could subscribe, but the worst-case information leak is "branch X had a PR" — already on the wall in 50pt font.

**Consequences:**

- Reverses the transport portion of ADR-033 for two specific event types; the `branch-{branchId}` channel name is reused — intentionally — for the same purpose it was originally meant for, but with a much narrower event set (two events instead of the original five).
- The existing PR auto-post code path in `workout.service.ts` becomes the single emission point for both events. The "is this a fresh compound PR" predicate (`isCompound && maxWeight > prevMaxKg && !existingAutoPost`) is owned by that file and not duplicated. Events fire via `void` (no await) so the workout save isn't slowed by two Pusher round trips; the helpers in `@/lib/pusher` already wrap in try/catch and log failures, so a Pusher outage never reaches the user.
- `LeaderRow.clientProfileId` becomes part of the dashboard API contract (one new column in the response). The TV uses it as a stable React key; future consumers (link-to-profile from a leaderboard row, etc.) can use it directly. Backwards-compatible — extra field, no removals.
- Watermark dedup in the TV continues to work as the safety net: a PR that arrives both via Pusher and (a few seconds later) via the `/api/admin/tv/live` poll is celebrated exactly once. If Pusher delivery is dropped entirely, the poll path still fires confetti within ≤10s — feature degrades gracefully to ADR-033's polling behavior.
- The volume leaderboard rows (`VolumeRow`) still use index-based keys — they're not in the current rotation deck (`LEADERBOARD_ORDER`), and volume PR detection is not modeled. If those panels return to rotation, they'd need the same stable-key treatment.
- Cost trajectory: 5 branches × ~5 PRs/day × 2 events = 50 events/day. Well under Pusher's free-tier limits. If `LEADERBOARD_CHANGED` is ever expanded to non-compound PRs or volume-based reranks, revisit before flipping the switch.

---

## ADR-037: Mark-Complete Flag on WorkoutLog with Auto-Reorder + Auto-Advance

**Date:** 2026-05-16
**Status:** Accepted

**Context:** After ADR-036 shipped, the WorkoutLogger surfaced a UX seam: with four or five exercises queued for a session, the user had to keep scrolling through cards they were already done with to find the one they were actively logging into. There was no concept of "this exercise is done, move on" — every card looked equivalent. The trainer reported wanting a single tap to declare an exercise finished and have it visually recede so the remaining work was top of stack. Two adjacent bugs surfaced from the same investigation: (a) the hydration `useEffect` re-ran on every server poll (every 10s on the client side, every 30s on the trainer side) which blew away the user's expand/collapse choices and re-defaulted to "last card open" on each tick — the user reported "I expand the top card, ten seconds later it auto-collapses and the bottom one expands"; (b) there was no completion concept on the server, so any UI-only completion flag would be lost on a tab switch or refresh.

**Decision:**

- **Server-side flag.** Add `WorkoutLog.isCompleted Boolean @default(false)` and `WorkoutLog.completedAt DateTime?` to the schema. Migration `20260516120000_add_workout_log_completion` applied to local Docker first, then `prisma migrate deploy` to Neon (per the two-DB setup memory). Both columns are additive; existing rows default to `isCompleted=false` so nothing is reinterpreted retroactively.

- **API: optional in the payload.** The `workoutEntrySchema` validator gains `isCompleted: z.boolean().optional()`. The service treats omission as "leave the existing flag alone" — auto-save fires every 800ms on keystrokes that don't touch the toggle, and stomping the flag on every save would make the feature feel unstable. When the field is present, the service updates `isCompleted` AND syncs `completedAt` (stamped on transition to true, cleared on transition to false). New logs created mid-session honor the field on initial create.

- **UI: sort, strikethrough, auto-advance.** Completed cards sort to the bottom of the list (incomplete first, in original orderIndex; then completed in their position). Card body: name gets `line-through` + muted color, a green "✓ Completed" pill replaces the set-count chip, the left accent bar switches to emerald. The expanded card surfaces a green "Mark complete" CTA below "Add Set" (when incomplete) or an "Unmark complete" outline button (when complete). Tapping a completed card still expands it so the user can add more sets — completion is a hint, not a lock.

- **Auto-advance flow.** When the user marks an exercise complete, the just-completed card collapses, the list re-sorts, and the next incomplete card auto-expands (only one card open at a time, like before). When nothing is left to log, the list collapses fully. The user said this matched their actual rhythm — one exercise at a time, with the next one queued up automatically.

- **Header counter.** The "WORKOUT LOG · N" badge gains a second pill — "M done" in emerald — when at least one exercise is complete. Shows whole-session progress without scanning every card.

- **Adjacent bug fix: hydration preserves collapse state across re-hydration.** The same `useEffect` that builds the local `exercises` state from `existingLogs` now runs through a `setExercises((prev) => ...)` updater. Two preservation rules: (1) if `prev` has unsaved local changes (current hash ≠ `lastSavedHashRef`), the server snapshot is dropped on the floor and the next 800ms auto-save will push our state up; (2) otherwise, `collapsed` is preserved per `exerciseId` from `prev`, so a server poll never re-collapses cards the user just expanded. Brand-new server-pushed exercises (peer additions from the other side of the trainer/client pair) default to expanded so they're not invisible. First hydration still uses the old default (collapse everything except the last incomplete log). The `lastActivityMsOf` helper and shared `SessionHero` were already wired such that the hero's idle pill anchors to the latest set's `createdAt`, so no other consumer was affected.

**Consequences:**

- Two new optional fields in the `WorkoutLog` Prisma model and corresponding TypeScript shapes. Read paths (`/api/trainer/sessions/[id]`, `/api/client/sessions/[id]`, `getActiveSession`) don't narrow with a `select` block, so the new fields flow through to the client without further changes.
- `currentPayload` in the WorkoutLogger now includes `isCompleted` per exercise; the autosave hash compare picks up toggles immediately so flipping the flag is detected as "unsaved" and fires the next save within ~800ms.
- The `lastSavedHashRef` shape gained an `isCompleted` field — every place that builds a "what would I send" snapshot for hash comparison was updated in lockstep (three sites). If a future refactor adds a fourth snapshot site, it must include `isCompleted` or the dedup will misfire.
- Tests: `tests/unit/workout-completion.test.ts` covers the four key isCompleted scenarios — new with true, new with omitted, existing-preserved-on-omit, and unmark. Existing workout tests still pass unchanged.
- The pre-existing dedup logic for legacy duplicate `WorkoutLog` rows (ADR-016) now ORs `isCompleted` across duplicates — if any of the merged logs is completed, the rendered card is treated as completed. Realistically a no-op on post-ADR-015 sessions (which keep one log per exercise) but defensible for the long tail.
- Non-PT clients / SoloWorkout (deferred from ADR-036) remain out of scope; when that model lands it will reuse the same isCompleted/completedAt shape on either a new entity or by sharing `WorkoutLog` via a polymorphic parent. Either way, the upsert semantics here ("payload omits → preserve") translate directly.

## ADR-039: Trainers Get Full Exercise-Library CRUD Parity With Admin

**Date:** 2026-05-16
**Status:** Accepted

**Context:** The admin Exercise Library at `/admin/exercises` (with `POST/PUT/DELETE/bulk-import` at `/api/admin/exercises`) was gated on `SUPER_ADMIN`/`BRANCH_ADMIN` only. Operator asked for the same capability on the trainer side so trainers can add the lifts they actually program for clients without admin bottlenecking. Two design questions had to be resolved up-front: scope (global vs branch-scoped vs trainer-private) and permissions (create-only vs ownership-bound edit/delete vs full parity).

**Decision:**

- **Full parity.** TRAINER role can create, edit, delete, and bulk-import — same surface as admin. No "edit only what you created" ownership model. Operator's call; the gym is small enough that mutual destructive-edit risk is acceptable in exchange for not adding a `createdById` column and not building a moderation queue.
- **Global scope, not branch-scoped.** Trainer-created exercises join the same global `Exercise` table that admin writes to; every branch/trainer/client sees them. The `Exercise` table has no `branchId` today and this ADR does NOT add one. This is a deliberate exception to Rule 2 (Branch-Scoped Everything) because the exercise library is treated as a shared catalog — same way admin already treats it.
- **TRAINER role only.** Not `KICKBOXING_TRAINER` or `CROSSFIT_TRAINER` — those roles are narrow (attendance-only) and don't program weighted exercises.
- **Mirror routes, not shared.** `/api/trainer/exercises/*` exists as a parallel set of route files to `/api/admin/exercises/*` rather than expanding the admin route's role allowlist. Reason: a `/api/admin/*` URL appearing in trainer-side network panels is confusing and breaks the convention that the URL prefix matches the actor's role; keeping the namespaces clean now is cheaper than untangling later.
- **One shared UI component.** Both pages render `<ExerciseLibraryView basePath="..." />` from `src/components/exercises/ExerciseLibraryView.tsx`. The 870-line page UI is identical on both sides, so duplicating it would have been an ongoing maintenance tax. The admin and trainer page files are now thin two-line wrappers.
- **Service layer untouched.** All routes call the existing `exercise.service.ts`. The service already accepts `actorId` and `branchId` for the audit log — trainers' branchId flows through unchanged, so audit rows correctly attribute the actor and the branch they were operating from even though the row itself is global.

**Consequences:**

- A trainer in Branch A creating an exercise will surface it for trainers/clients in Branch B. If a future requirement demands branch-private custom exercises, this ADR is reversible by adding `Exercise.branchId` (nullable to preserve global rows) and filtering on listExercises. Not now.
- Audit rows for trainer-initiated mutations have `actorId = trainer.userId`, `branchId = trainer.branchId`. The action enum (`EXERCISE_CREATED` / `EXERCISE_UPDATED` / `EXERCISE_DELETED` / `EXERCISES_BULK_IMPORTED`) is the same as admin — so a single audit filter shows mutations regardless of which role initiated them.
- The shared `ExerciseLibraryView` component reads its endpoint from a `basePath` prop. Future role additions (e.g. if BRANCH_ADMIN ever splits from SUPER_ADMIN on this surface) need only a new route + a new wrapper page; the UI doesn't fork.
- A `TRAINER` calling `/api/admin/exercises` is still rejected (403). They must use `/api/trainer/exercises`. If a future code-mod consolidates the two route trees, it must also widen the role check or trainer write paths break silently.

## ADR-040: Per-Exercise Secondary Metric for CARDIO (enum + dedicated steps column)

**Date:** 2026-05-16
**Status:** Accepted

**Context:** All CARDIO exercises rendered the same two columns in the WorkoutLogger: `SEC` (duration) + `KM` (distance, stored as a string in `WorkoutSet.notes`). The trainer asked for Stair Climber to capture step count instead of kilometers. Three obvious options were considered: (a) hardcode Stair Climber by name, (b) add a nullable `secondaryMetricLabel String?` free-text override, (c) introduce a strict enum + dedicated typed column for the canonical alternates.

**Decision:**

- **Strict enum.** New `SecondaryMetric { KM, STEPS, METERS, NONE }` on `Exercise`, default `KM`. Only meaningful for `exerciseType = CARDIO`; ignored on render for other types. Locks the set of metrics so the renderer doesn't have to handle arbitrary user-entered strings, and so future analytics queries can group by metric without normalising free text.
- **Dedicated column for STEPS.** `WorkoutSet.stepsCount Int?` rather than reusing `notes`. Reason: step count is the only metric in this set that is _primarily_ an integer the trainer charts over time; storing it as a typed column lets a future progress chart aggregate `SUM(stepsCount)` directly. KM and METERS continue to live in `notes` to avoid touching existing data — the legacy treadmill / cycling logs already use that field and shifting them would have required a migration with no behavior win.
- **`NONE` is a real choice, not a workaround.** It hides the second column entirely. Cardio classes / dance / shadow boxing fit this — duration is the only thing the trainer logs.
- **Field is always serialized to the client.** The picker, recent-exercises endpoint, session-detail read, and workout-log read all `select: { secondaryMetric: true }`. The WorkoutLogger reads it off the entry and resolves the column via `colsFor(exerciseType, secondaryMetric)`. No global lookup table on the client.

**Consequences:**

- Existing CARDIO exercises (Treadmill, Cycling, Rowing, Stair Climber, etc.) inherit `KM` from the default. The "Stair Climber should be STEPS" change is a one-line edit in the Edit Exercise dialog by the operator/trainer — no data migration.
- Mark-complete gate is unchanged for CARDIO: only `durationSec` is required. Step count is optional metadata.
- Badge evaluation now considers `stepsCount`. `ThresholdUnit` gained a `STEPS` value (migration `20260516210000_add_threshold_unit_steps`) and `evaluateExerciseMilestoneBadges` adds a `case 'STEPS'` branch using `totalSteps` (sum across the session's sets). The admin badges UI exposes `Steps` in the measurement dropdown and auto-picks it when the chosen exercise is CARDIO + secondaryMetric=STEPS. Higher-is-better only — `durationCondition` is not surfaced for STEPS because there's no plausible "fewer steps is better" use case for this metric.
- The progress chart endpoint (`/api/trainer/clients/[id]/exercise-progress`) plots `SUM(stepsCount)` per session when the exercise is CARDIO + STEPS, with label `Steps`. `listExercisesWithProgressData` was updated symmetrically so the "exercises with progress data" tile shows steps-tracked cardio exercises with `unit = 'steps'`. The progress modal label inside WorkoutLogger continues to read from `progressUnitFor(exerciseType, secondaryMetric)` — these are now end-to-end consistent.
- Reversibility: removing the feature would require deleting two columns + one enum. The data in `stepsCount` would be lost (it's the typed column, not text), but `notes` is unaffected. Conversely, adding more metrics (e.g. METERS_PER_SECOND, CALORIES) is one enum-value extension + one branch in `colsFor` and the dialog's `SECONDARY_METRICS` list.

**Migrations:**

- `20260516200000_add_exercise_secondary_metric` — additive (one enum, one NOT NULL column with default, one nullable column).
- `20260516210000_add_threshold_unit_steps` — `ALTER TYPE ThresholdUnit ADD VALUE 'STEPS'` (Postgres enum extension; cannot be wrapped in a transaction so the file is a single statement).

Both applied to local Docker first per Rule 0, then `prisma migrate deploy` to Neon.

**Placeholder hints + history reads:** `LastSetSnapshot` gained `stepsCount: number | null` and both `getLastSetsByExercise` and `getRecentExercisesByMuscleGroup` now select + return it. `placeholderFor` in WorkoutLogger uses it so the trainer sees last session's step count as a faint hint when adding a new set.

## ADR-041: Scoped (Diff-Based) Workout Writes to Close the ADR-036 Last-Write-Wins Race

**Date:** 2026-06-12
**Status:** Accepted

**Context:** ADR-036 made workout logging a shared write path — both the trainer and the client of a PT session can POST to `/api/sessions/[id]/workouts`. The handler took a **full snapshot** of the session's exercises and atomically replaced all logs with it (`createWorkoutLogs` deleted any log absent from the payload and reconciled the rest). With two writers this loses data: a debounced auto-save from a device holding a stale snapshot (e.g. the trainer's tab saving while the client logs a set on their own phone) silently deletes the row the peer just created. The reported symptom: the client enters a set, sees it saved (green border, real 201), and on next page open the set has vanished. The `WORKOUT_UPDATED` Pusher refetch narrows but does not close the window — the rehydration guard intentionally drops server updates while the local copy has unsaved edits, so a mid-edit device keeps a stale snapshot and then overwrites with it.

Options considered: (a) optimistic concurrency / version check with 409 + client rebase — correct but the rebase is a 3-way merge of positional, renumber-on-delete sets, high complexity; (b) restructure to stable set IDs + explicit per-set delete endpoints + merge-only server — large blast radius; (c) keep the full-snapshot wire shape but have the client tell the server which exercises it actually changed, and scope the write to those.

**Decision:** Option (c). The POST body gains two **optional** fields:

- `dirtyExerciseIds: string[]` — exercises whose sets / order / completion this device changed since its last sync, plus brand-new ones. The service reconciles **only** these (upsert sets + drop sets removed within them).
- `removedExerciseIds: string[]` — exercises that were saved before but the user has since deleted. The service drops **exactly** these logs.

Exercises present in `exercises` but absent from `dirtyExerciseIds` are left untouched on the server, so a peer's concurrent edit to a _different_ exercise survives. The client computes both lists with `diffExercises(lastSavedPayload, currentPayload)` — a pure diff of the last synced server snapshot against the current one (no explicit dirty flags; removal is derived from "was saved, now gone"). A new `lastSavedPayloadRef` holds the synced baseline; it is seeded on hydration and updated on every successful save, and the keepalive teardown flush sends the diff too (so backgrounding/unmount can't full-replace either).

- **Backward compatibility is the gate, not a feature flag.** When `dirtyExerciseIds` is `undefined`, the service keeps the legacy full-replace (delete-by-absence) path. The offline `/api/trainer/workouts/sync` and legacy `/api/trainer/workouts` callers send no diff and are unaffected.
- **Granularity is per-exercise, not per-set.** The dominant real-world conflict is two devices touching _different_ exercises (one adds Legs work while the other has a stale list). Per-exercise scoping fixes that. Two devices editing the _same_ exercise's sets at the same moment still resolve last-write-wins — accepted as rare and not worth the stable-set-ID refactor.

**Consequences:**

- The reported data-loss is fixed for the common case without a schema migration or a new endpoint — purely two optional body fields + a branch in `createWorkoutLogs`.
- Badge/PR evaluation now runs only over the dirty exercises actually written (previously re-ran for the whole snapshot every save) — a minor efficiency win.
- The POST `data` in scoped mode reflects only the exercises written, not the whole session. The sole consumer (`WorkoutLogger`) ignores `data` (it tracks saved state from the payload it sent + Pusher/poll), so this is invisible in practice; documented in case a future caller relies on it.
- Edge: if a peer deletes exercise X while this device is mid-edit and later edits X, this device's save re-creates X (dirty → upsert). "Last action on the same exercise wins" — acceptable.
- Pairs with the same-day change that lets an added-but-unlogged exercise persist as a **zero-set** log (`WorkoutEntry.sets` relaxed from `≥1` to `≥0`), so the exercise row survives a tab switch / reload while only complete sets are ever saved.

**Migrations:** none — request-shape change only.

**Amendment (2026-06-12, same day):** the "per-exercise, not per-set" caveat bit in production within hours — trainer and client routinely edit the _same_ exercise concurrently (client ticks a set / rest autofill while the trainer types the next set), and the stale copy's save deleted the peer's newly typed set. Two follow-up changes:

1. **Per-set removal scoping.** The POST body gains optional `removedSetsByExerciseId: Record<string, number[]>` — per dirty exercise, the set numbers this device explicitly deleted. When present (the WorkoutLogger always sends it, even empty), set deletion inside a dirty exercise is limited to exactly those numbers, so set rows the writer never saw survive. Incoming sets still upsert by `setNumber` (same-set conflicts stay last-writer-wins per set). Omitted → old delete-by-absence, so pre-per-set bundles and legacy callers are unaffected.
2. **Draft rows count as unsaved (client only).** The "only persist complete sets" change (2026-06-10) made half-typed rows invisible to the payload-hash dirty check, so the 10s poll / Pusher refetch rehydrated over them mid-type — the reported "typed workout gets deleted" bug. `hasDraftRows()` now flags half-typed sets and extra blank rows; it extends `hasUnsaved` (poll pause + rehydration guard) while the auto-save debounce stays keyed to the saveable-payload hash so unchanged payloads are never re-POSTed.

## ADR-048: Session Overrun Reminders + 24h Auto-Close

**Date:** 2026-08-26
**Status:** Accepted. Built, unit-tested (38 new tests), dry-run against the local DB. **Not yet deployed — needs the cron-job.org job wired up (see "Operational" below).**

**Context:** A session only leaves `IN_PROGRESS` when the trainer taps "End Session". Trainers forget. The operator hit this with a session open for **45 days**, and a read-only dry-run of the local DB found **9 abandoned sessions** (45–104 days old, all 60-min bookings). The trainer dashboard already _displays_ these ("Incomplete Sessions" card, `openForLabel`), but nothing ever pushed a reminder, so a forgotten session sat there until someone noticed.

An earlier attempt (2026-06-17) was built and reverted before landing in git. This ADR supersedes that spec on two points, both operator decisions taken 2026-08-26.

**Decisions:**

- **Trainer-only notifications.** The original spec and this one agree, and the operator reconfirmed it against a proposal to also notify the client. Rationale: only `TRAINER`/`KICKBOXING_TRAINER` can call `POST /api/trainer/sessions/[id]/end`, so a client notification would be unactionable noise on a member's phone. Clients are told nothing about overruns.
- **Two nudges, keyed to the booked duration, not a flat hour.** Stage 1 at `elapsed >= durationMin`, stage 2 at `durationMin + 15`. A 30-minute slot is chased sooner than a 90-minute one.
- **Only the highest _due_ stage is sent, never a backlog.** A session first seen 20 minutes late gets one stage-2 nudge, not stage 1 and 2 back-to-back. Because the due stage only climbs, once stage 2 is logged the session goes silent permanently — which is exactly what let the 45-day session rot under the old two-nudges-then-stop design. The 24h auto-close is what closes that gap.
- **24h auto-close** (the operator's escalation choice over "daily re-nudge only" and over "two nudges then stop"). Past 24h wall-clock a session is treated as abandoned rather than overrunning: `status = COMPLETED`, `endedByUserId = 'system'`, `actualDurationMin = durationMin` (the **booked** value — nothing measured it).
  - `endedAt` is set to the **booked end** (`startedAt + durationMin`), not the moment of the cron pass, so the row stays internally consistent: `endedAt - startedAt == actualDurationMin`. A 45-day-old row would otherwise claim a 60-minute duration across a 45-day span.
  - The real close time, the true open duration, and `durationSource: 'BOOKED'` are recorded in the audit entry, which is the record of truth for what actually happened.
  - Both the trainer **and the branch admins** are notified, precisely because the duration is a guess someone may want to correct.
- **Auto-close deliberately skips badge evaluation** (unlike `endSession`). `evaluateStreakBadges` / `evaluateSessionMilestoneBadges` recompute from the client's full `COMPLETED` history, so an auto-closed session still counts the next time a real session ends. A session nobody bothered to close should not mint achievements at 3am.
- **Audit actor is the trainer, not `'system'`.** `audit_logs.actorId` is FK-constrained to `users.id`, so a literal `'system'` string would violate the constraint (and `auditLog()` swallows write failures, so it would fail _silently_). The entry is attributed to the owning trainer with `metadata.autoClosed = true` + `metadata.closedBy = 'system'` marking it system-initiated. `session_instances.endedByUserId` has **no** FK, so the `'system'` sentinel is safe there.
- **Dedup via `notification_logs`, no migration.** A `findMany` with Postgres JSON-path filters (`metadata.type` + an OR-fan over `metadata.sessionInstanceId`) fetches every already-sent stage for the whole batch in **one** query, rather than a `findFirst` per session per stage. Chosen over a schema column (Neon/Docker migration-history drift — see the `workout-migration-prod-divergence` note) and over Redis (durability: the open-ended stage-2 must never re-fire every 15 minutes). **Verified against real local Postgres**, including numeric `stage` equality — mocks cannot catch a malformed JSON filter.
- **External pinger, not Vercel Cron.** Vercel Hobby caps crons at once/day. `GET` and `POST` are both exported since cron-job.org defaults to GET and the handler is idempotent.

**Consequences:**

- **Session accounting shifts for auto-closed sessions.** `getSessionCounts` computes `used = completed + noShow` and `remaining = scheduled + inProgress`. An abandoned session currently counts as _remaining_ — i.e. the client is being credited a session they actually attended (attendance was already marked `PRESENT` at start). After auto-close it counts as _used_. This is a **correction**, not a regression, but it is real: each affected client's remaining count drops by one, and `carryforward.service` / `analytics.service` / `pt-package.service` all count `COMPLETED`, so package windows and utilisation numbers move too.
- **The first production run will auto-close the entire backlog at once** (9 sessions locally; prod is likely similar), each firing a trainer notification plus one per branch admin. Recommended: hit the endpoint **manually once** to drain the backlog under observation, then wire the 15-minute schedule.
- No schema change, no migration, no new dependency. Reminders cost one `sessionInstance.findMany` + one `notificationLog.findMany` per pass.
- Wall-clock is used throughout, deliberately ignoring `accumulatedPausedSec`: the question is "was this left open?", not "how much training happened" (that remains `actualDurationMin` via `endSession`, which does net out pauses).

**Files:** `lib/sessionOverrun.ts` (policy constants + pure helpers, shared with the admin Sessions page), `services/session.service.ts` (`processOverrunReminders` + private `sendDueOverrunReminders` / `autoCloseStaleSessions`), `services/notification.service.ts` (3 triggers), `lib/notification-routing.ts` (deep links), `app/api/cron/session-overrun-reminders/route.ts`.

**Operational (NOT done — required before this does anything):**

1. Deploy to `main` → Vercel.
2. `curl -H "Authorization: Bearer $CRON_SECRET" https://<prod-origin>/api/cron/session-overrun-reminders` once, manually, to drain the backlog and confirm the response shape.
3. Create a cron-job.org job hitting that URL every 15 minutes with the same bearer header.

**Migrations:** none.

---

## ADR-049: Client Weigh-In Nudge — Motivational, Dismissible, Client-Side Snooze

**Date:** 2026-08-26
**Status:** Accepted
**Context:** Clients stop logging their weight, so their progress charts go flat and
the platform loses the one self-reportable metric that makes progression legible.
Trainers and admins already see a "No measurements" badge for stale clients, but
nothing ever told the _client_.

**Decision:**

1. **The nudge lives on the client dashboard (PWA), shown as a dismissible modal
   after login.** Not a blocker, not a route guard, not a push notification. The
   Flutter mobile client is deliberately out of scope for v1 — it has all the data
   it needs locally (`progressEntriesProvider` carries `recordedAt`), so it can be
   added later without any further backend work.

2. **Reuse `BranchSettings.measurementReminderDays` (default 30) as the threshold**
   rather than introducing a second, client-facing number. Operators tune one value
   and the client prompt, the trainer client list, and the admin client list all
   agree on what "stale" means.

3. **Only `weightKg` starts the clock.** A progress entry carrying just a body-fat
   reading or a tape measurement does not reset `daysSinceLastWeighIn`. Weight is
   the metric a client can self-report accurately without a trainer present, so it
   is the only one worth nudging them about.

4. **The payload rides on `GET /api/client/dashboard` as a `weighIn` block**, not a
   dedicated endpoint. That route already loads every progress entry for the
   per-metric latest/previous logic, so the nudge costs exactly one extra small
   query (`BranchSettings`) and zero extra round trips on the page that shows it.

5. **The pitch is progression, not compliance.** The modal leads with net change
   since the first weigh-in, the number of weigh-ins and the span they cover, a
   sparkline whose dashed tail renders the current silence as a visible gap, and
   supporting stats (session count, streak, top PR). Saving pays the client back
   immediately with their recalculated total change.

6. **Dismissal state is client-side only** — `localStorage`
   (`sector7.weighInNudge.snoozedUntil`, 7 days). The server holds no per-client
   nudge state. A reinstall or a second device simply asks again.

7. **No goal-weight ring.** `ClientProfile.fitnessGoals` is free text and there is
   no numeric target field, so "% to goal" is not expressible today. Rejected for
   v1 rather than faked. Adding `targetWeightKg` remains the highest-leverage
   follow-up if a real progress ring is wanted.

**Consequences:**

- Zero schema change, zero migration.
- The nudge cannot be centrally suppressed or A/B'd — there is no server-side flag
  or per-client state. If it proves annoying, the fix is a code change or an
  operator raising `measurementReminderDays` for the branch.
- Snooze does not sync across devices; a client using both phone and laptop can be
  asked twice in the same week.
- The prompt is queued behind the existing badge celebration so the two overlays
  never stack.
- `ClientProfile.currentWeight` remains admin-entered and unsynced from progress
  entries — it is effectively the intake weight, and nothing in this feature reads
  it. Treat it as untrustworthy for "current" anywhere else too.
  **Superseded same day by ADR-050**, which renamed it to `intakeWeight` and made
  client creation seed `ProgressEntry` with the intake numbers.

---

## ADR-050: Intake Measurements Seed the Progress Timeline; `currentWeight` Renamed

**Date:** 2026-08-26
**Status:** Accepted
**Supersedes:** the `ClientProfile.currentWeight` consequence noted in ADR-049.

**Context:** `ClientProfile.currentWeight` and `ClientProfile.bodyFatPercentage` were
written in exactly two places — `createUser` and `updateUser`, both admin-only — and
read in exactly one: pre-filling the admin edit form that writes them. Nothing else in
the codebase consumed either field. `progress.service.ts` never touched `ClientProfile`
at all, so neither column was ever updated when a real measurement was logged.

They were effectively write-only fields whose names claimed to be live values. Nothing
was broken by this yet, but `currentWeight` sitting next to `height` in the schema is an
obvious trap for the next feature that wants "the client's weight today".

It also had a concrete cost: the ADR-049 weigh-in nudge computes "how far you've come"
from the client's _first `ProgressEntry`_. A client whose admin recorded 80 kg at signup
in January but whose first logged weigh-in was 75 kg in June was told they had lost
1 kg, not 6 — their best number was invisible because intake never entered the timeline.

**Decision:**

1. **Rename** `currentWeight` -> `intakeWeight` and `bodyFatPercentage` -> `intakeBodyFat`
   (migration `20260826124934_rename_client_intake_measurements`). Hand-written as
   `ALTER TABLE ... RENAME COLUMN` — Prisma renders a field rename as DROP + ADD, which
   would have destroyed the 62 intake weights and 19 body-fat values already stored.

2. **Client creation seeds `ProgressEntry`.** When `createUser` is given an intake
   weight and/or body fat, it now also calls `createProgressEntry` with
   `notes: 'Recorded at signup'`, recorded by the creating admin. Reusing that service
   (rather than writing the row directly) means intake measurements get the same audit
   entry and body-composition badge evaluation as any other measurement.

3. **The seed is non-blocking.** Wrapped in try/catch — a failure to write the baseline
   must never stop a client from being created. It is logged, not thrown.

4. **`ProgressEntry` is the single source of truth for body measurements.** The two
   renamed columns are an immutable historical record of signup day and must not be read
   as current values anywhere.

5. **Admin form labels updated** — "Starting weight (kg)" / "Starting body fat %" on
   client creation, "Intake weight (kg)" / "Intake body fat %" on the edit form.

**Consequences:**

- The weigh-in nudge's baseline is now the day the client joined, for every client
  created from here on.
- **Existing clients are not backfilled.** Anyone already in the system whose intake
  weight predates their first `ProgressEntry` still has the truncated baseline. A
  one-off backfill (insert a `ProgressEntry` dated `clientProfile.createdAt` from
  `intakeWeight`, where the client has no entry at or before that date) is a follow-up
  and was deliberately not run as part of this change.
- Editing `intakeWeight` on the admin form after signup corrects the column but does
  **not** rewrite the seeded `ProgressEntry`. Correcting an actual measurement is done
  where measurements live (`PUT /api/trainer/progress/[id]`). This is a deliberate
  split: the column is a historical record, the entry is a measurement.
- `createUser` requests now send `intakeWeight` / `intakeBodyFat`. Any external caller
  still posting `currentWeight` / `bodyFatPercentage` will have those fields silently
  ignored by Zod. The admin UI is the only known caller.
- `user.service.ts` now imports `progress.service.ts`. Verified non-circular
  (progress -> badge -> libs only).

---

## ADR-052: Per-Exercise Trainer Notes on the Workout Log

**Date:** 2026-10-12
**Status:** Accepted
**Agent:** @architect + @backend + @ui

**Context:**

Trainers asked for "a field in the workout enter page where they can add notes about
that particular workout — nothing specific, just some kind of notes." The driver is the
things that never fit a numeric cell: _went light, shoulder niggle_, _form broke down on
set 3_, _skipped — knee pain_.

The schema already had two `notes` columns and neither could carry it:

| Column                  | Scope         | Why it doesn't fit                                                                                                                |
| ----------------------- | ------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `SessionInstance.notes` | whole session | written by the scheduling / reschedule paths; an admin field, and one note per session is too coarse to say which lift went badly |
| `WorkoutSet.notes`      | one set       | **already occupied** — it stores CARDIO distance in km/m (see `colsFor`), so it renders as a numeric column, not free text        |

So the per-exercise level — one note per `WorkoutLog` — was genuinely missing.

**Decision:**

1. **New nullable column `WorkoutLog.notes TEXT`.** Migration
   `20261010120000_add_workout_log_trainer_notes`. No backfill: NULL reads as "no note".
   Capped at 1000 chars in `workoutEntrySchema`, mirrored by the textarea's `maxLength`
   so the field cannot compose a payload the server would 422.

2. **Trainer-private.** The operator's call: the trainer said "for their own
   requirements", so it is a working memo, not client-facing feedback. Two independent
   guards, because `WorkoutLogger` is shared by the trainer and client session pages:
   - **Write/render:** the new `allowExerciseNotes` prop, default `false`. Only
     `/trainer/session/[id]` passes it. The client page renders no note UI.
   - **Read:** `/api/client/sessions/[id]` switched from `include` to an explicit
     `select` on `workoutLogs`. `include` returns every scalar, so it would have leaked
     the column the moment it was added. **Any new trainer-facing field on `WorkoutLog`
     must now be opted into that select deliberately.**

3. **Absent means preserve; `''` means clear.** Same contract as ADR-037's
   `isCompleted`, with one addition. The service treats `notes === undefined` as "leave
   the stored value alone" and `''`/whitespace as "clear to NULL". This is what stops
   the **client's** autosave — which omits the key entirely — from blanking the
   trainer's note on the shared write path (ADR-036). Verified live: a client save of a
   set left the trainer's note intact.

4. **The payload key tracks _ownership_, not content.** `buildSavePayload` takes
   `{ includeNotes }`, mirroring `allowExerciseNotes`. When false the key is omitted and
   the payload is byte-identical to the pre-ADR-052 shape. When true the key is
   **always** written, `''` included — omitting an empty note would make clearing one
   impossible, since the server would read the absence as "preserve".

**Consequences:**

- Notes ride the existing ADR-036 dirty-scoping: a note-only edit marks its exercise
  dirty and saves on the standard ~5s debounce, with no immediate flush (notes are prose;
  per-keystroke flushes would hammer the endpoint the way the set cells deliberately
  avoid).
- Outbox recovery now compares stored notes explicitly. Per-set signatures don't cover
  notes, so a note-only edit lost to a killed PWA would otherwise have been judged
  "already synced" and dropped.
- The note is only readable with the card expanded, so a collapsed card shows an amber
  "Note" chip in its header — otherwise a note written last week is invisible.

**Read-back in the History tab (added same day, on operator feedback).** A note nobody
can read back is useless, so `WorkoutHistoryList` renders it under the set chips of each
exercise. This forced a third access rule:

`GET /api/trainer/clients/[id]/workout-history` is readable by **the client
themselves** (ADR-036) — their own session page renders the same History tab through
the same endpoint. Route access therefore cannot be the gate. The note is gated on a
new `canReadTrainerPrivateNotes(user)` helper (staff roles only), passed to
`listWorkoutHistory` as `includeNotes`, which drives the Prisma `select` so the column
**never leaves the database** for a client caller rather than being nulled in the
mapper. The admin route passes `true` unconditionally — it is already role-gated.

The rule to remember: **`canReadClientTrainingData` ≠ permission to read notes.** A
client may read their own sets and history; they may not read what was written about
them. Any future endpoint serving both roles must gate notes separately.

- **Admin surfaces still use `include`** and therefore now receive the column
  (`/admin/sessions` detail sheet, scheduling). Nothing renders it today. Admins are
  staff, not the client, so this was left alone rather than widened in scope.
- **Still not surfaced on the trainer's past-session review page**
  (`/trainer/sessions/[id]`) or the admin session detail sheet. The History tab covers
  the main read-back need; those two pages build their own layouts from separate reads.

---

## ADR-053: Training Routines — Library Templates, Per-Client Copies, Applied to a Session

**Date:** 2026-10-18
**Status:** Accepted

**Context:** The gym admin asked for "a training routine like Hevy has, that we can
assign to a client". Hevy's model (researched 2026-10-18):

- A **routine** is a template of exercises with per-set type (warm-up / normal /
  failure / drop), target reps or rep range, weight or time, per-exercise rest and notes.
- **Folders** group routines.
- **Start Routine** seeds a live workout that stays fully editable, with a PREVIOUS
  column (tap to copy).
- On finish, Hevy offers to update the routine.
- **Hevy Coach** copies a program to a client ("Copy Program to Client"), one program
  per client at a time.

Sector 7 constraints shaped the design:

1. Workouts only exist inside a `SessionInstance`.
2. Logging is shared between trainer and client, with diff-scoped writes (ADR-036/041).
3. `hasDraftRows()` treats more than one unsaved row per exercise as a draft, which
   pauses the poll and Pusher rehydration.
4. The logger dedupes exercises per session.

Live data (1,930 sessions, 2026-03 → 2026-10) showed the gym already runs Push / Pull /
Legs: 74% of consecutive sessions follow the P→P→L rotation, at a house standard of 3 × 15.

**Decision:**

- **Four tables** (`RoutineProgram → Routine → RoutineExercise → RoutineSet`), plus
  `SessionInstance.routineId` (nullable, SET NULL). No change to `WorkoutLog` or
  `WorkoutSet`.
- **Library vs client copy in the same tables** (`clientProfileId` null vs set).
  **Assign = deep copy** in one transaction, which also deactivates the previous copy,
  so a client has one active program. A copy is never a live link: editing one client's
  plan, or the template, never changes another client's.
- **Applying a routine is server-side.** `POST /api/sessions/[id]/routine` sets
  `routineId` and creates **zero-set `WorkoutLog` rows** (the ADR-041 "added, not yet
  logged" shape) for the routine's exercises that are not already in the session. It is
  idempotent and fires `WORKOUT_UPDATED`, so the client's device picks it up through the
  existing refetch. No new client-side merge logic.
- **Targets are display-only.**
  - The logger shows a per-card target strip.
  - Planned sets beyond the existing rows are **ghost rows** rendered from the routine
    and never put in `exercises` state, so `hasDraftRows`, the save payload and the
    poll guard are untouched.
  - **Tapping a set number fills that row's target.** Nothing is ever auto-filled, so
    planned numbers cannot land in history as performed. The input placeholders keep
    showing the client's "previous" values.
- **Rotation, not fixed weekdays.** "Next up" = the routine after the one used in the
  client's most recent session with a `routineId` from that copy, wrapping around.
  Reschedules, leaves and carry-forwards would make weekday pinning drift.
- **Permissions (operator decisions):**
  - Library authoring: TRAINER + admins (parity with ADR-039).
  - Assign or edit a client's copy: admins for any branch client; trainers only with an
    **active `PtPackage`** for that client.
  - **Only the session's trainer applies a routine.** Clients cannot start one, but they
    see the targets on their shared session page and their program read-only on
    `/client/workouts`.
- **The session page is the entry point, not the client page** (operator feedback
  2026-10-19). When the client has no program, the logger's Start-routine card falls
  back to the branch library and previews each routine's exercises with their targets.
  Starting one assigns that program (a per-client copy) and applies the matching
  routine from the copy, matched by `orderIndex`. These are two existing endpoints
  composed client-side, so there is no new contract. Assigning from the client page
  still works. The card always shows the full exercise list with targets, and day chips
  switch the routine.
- **Editable after start.** Routine exercises are ordinary logs once applied. The trainer
  can add, remove, reorder and add sets freely, because the routine is guidance.
- `RoutineSetType` is a template label only. Recording it on `WorkoutSet` would change
  PR, volume and badge semantics, which needs its own decision.

**Consequences:**

- Zero change for clients without a program. The "Start routine" card only renders when
  the client has an active copy, which makes adoption opt-in per client.
- Applying a routine needs connectivity (one POST). Logging afterwards is as
  offline-capable as before.
- `routineId` lets a later phase report planned vs done per routine (adherence).
- Deferred:
  - the end-of-session "update routine?" prompt
  - "save session as routine"
  - supersets
  - set type on logged sets
  - auto-progression
  - per-exercise rest defaulting the rest timer
  - Flutter support
    See `tasks/phase-28-training-routines.md`.

**Migrations:** `20261018120000_add_training_routines` (additive). It must be applied to
prod Neon **before** the code deploys, because `getSessionById` selects
`SessionInstance.routineId`.

**Amendment (2026-10-22): edge cases #2 and #5**

- **Switch / remove a routine mid-session.** A "Change" control next to the routine title
  (trainer only) opens a sheet to switch day or remove the routine. The server removes
  only the previous routine's **untouched** exercises: no sets, not completed, no note,
  and not shared with the new routine. Logged work is never deleted. The logger is keyed
  by `session.id + routine.id` on both session pages so it rebuilds from the server on
  any routine change. Its normal hydration keeps local state, and skips entirely when the
  server returns zero logs, which would have left removed exercises on screen.
- **Rotation counts trained sessions only.** "Next up" ignores routine sessions that are
  not IN_PROGRESS/COMPLETED or have no logged set, so an abandoned or emptied session
  doesn't advance the rotation.
- **Concurrent assigns** (left as is): a program can only be assigned per client, from that
  client's page or from the session's library fallback, and only by admins or that
  client's trainers. Two simultaneous assigns can leave two active copies; the newest wins.

---

## ADR-054: Per-Person Staff Accounts, Head Coach as Admin + Trainer, Role Revalidation

**Date:** 2026-10-22
**Status:** Accepted (operator choices made 2026-10-22, all four recommended options)

**Context:** The gym ran on one shared admin login (`admin@sector7.com`). Sarath wants each
person to have their own account with an access level: Admin, Trainer, Client, and a
"Head Coach" who can use both the trainer and admin sides. `User.roles` was already an
array, but login collapsed it to one "primary" `role` (admin beats trainer) and ~185 checks
across routes, middleware and nav read only that, so an admin + trainer user was locked out
of every `/trainer` page and `/api/trainer/*` route. There was no UI to create admins.

**Decision:**

- **No HEAD_COACH enum value.** A head coach is a user holding an admin role
  (`BRANCH_ADMIN`/`SUPER_ADMIN`) AND a trainer role, with a TrainerProfile. "Access level"
  (ADMIN / HEAD_COACH / TRAINER) is a UI preset computed by `accessLevelOf()` in
  `src/lib/roles.ts`. No migration; every existing admin and trainer permission applies as is.
- **Authorise on all roles.** Every route handler now calls
  `hasRole(session.user.roles, …)`. `session.user.role` survives for display and legacy
  callers only. Middleware allows the union of surfaces the roles grant.
- **One surface at a time.** The shell derives the surface (admin / trainer / client) from
  the URL and renders only that surface's nav and tab bar. A segmented "Admin | Trainer"
  switch appears in the top bar for multi-surface users. The last surface is remembered in
  the `s7_surface` cookie, which `/`, the login redirect and the `/login` bounce honour.
  Notification deep links follow the active surface.
- **Staff & Access page** (`/admin/staff`, `GET /api/admin/staff`,
  `PATCH /api/admin/staff/[id]`): list staff, change access level, deactivate/reactivate,
  reset password, create Admin / Head Coach accounts (trainers still use the trainer form
  for shifts). Any admin or head coach may grant or remove admin access.
- **Guards** (`assertAdminAccessChangeAllowed`, also wired into `PUT`/`DELETE
/api/admin/users/[id]`): you cannot remove your own admin access, and the branch's last
  active admin cannot lose it. Dropping the trainer side is refused while the person still
  has active packages (`HAS_ACTIVE_CLIENTS`).
- **Role revalidation.** The JWT lives 7 days and rolls on activity, so a revoked admin,
  or the old shared login once deactivated, would otherwise keep working indefinitely. The
  `jwt` callback re-reads `roles`/`isActive`/`deletedAt`/profile ids from the DB, cached
  in-memory per server instance for 60s. Inactive or deleted users resolve to `roles: []`.
  A DB error keeps the existing token (no mass logout mid-deploy). App Router
  `getServerSession` cannot write the refreshed cookie, which is why the cache exists:
  without it every API call after the first minute would hit the DB.

**Consequences:**

- Revocation latency is up to ~60s per server instance. The middleware only sees the new
  roles once the client next refreshes `/api/auth/session` (window focus), but every API
  call is authorised on fresh roles, so a revoked user sees empty/403 pages until then.
- Cost: one indexed `users` lookup per active user per minute per warm instance.
- Role changes take effect without re-login, including promotion to head coach (the
  trainerProfileId is picked up on revalidation).
- Any new route MUST check `session.user.roles`, never `session.user.role`.
- Test mocks of `hasRole` must accept arrays; `createMockSession` now sets `roles`.
- Not built: self-service password change (admins set temporary passwords and staff
  can't change them yet), per-person 2FA, and finer-grained permissions inside the admin side.

---

## ADR-055: Clients Who Left the Gym Are Deactivated, and Told Why at Login

**Date:** 2026-10-22
**Status:** Accepted

**Context:** Admins had no reversible way to cut off a client who left. The only button on
the client page ("Deactivate", trash icon) actually soft-deletes (`deletedAt`), which hides
the client from every list. And any blocked login showed "Invalid email or password", so a
former member had no idea why they couldn't get in.

**Decision:**

- Reuse `User.isActive` (no migration). `PATCH /api/admin/users/[id]/membership` toggles it
  for CLIENT-only users; anyone with a staff role is refused (`STAFF_ACCOUNT`), since Staff &
  Access owns that. The client page has an "App Access" section with Mark as left / Reactivate.
  The trash button's dialog now says Delete and points to Mark as left.
- `authorize()` checks the password FIRST, then throws `MEMBERSHIP_INACTIVE` (client) or
  `ACCOUNT_DISABLED` (staff). NextAuth returns the thrown message as `signIn().error`, and
  /login shows a renew notice and disables Sign in until the email is edited. A wrong
  password on an inactive account still gets the generic error, so the form can't be used
  to find out which emails belong to past members. Deleted users still get the generic error.
- Signed-in users: role revalidation (ADR-054) also sets `token.accessBlocked`. The
  dashboard layout signs them out to `/login?reason=<code>`, and the middleware adds the same
  `reason` when it bounces a role-less token. Codes and copy live in `src/lib/access-blocked.ts`.

**Consequences:**

- Deactivating does NOT end PT packages or cancel future sessions; those stay on trainer
  calendars until handled by an admin.
- Cut-off latency for an open app is up to ~60s (same as ADR-054).
- The Flutter app (separate branch) does not use NextAuth credentials and doesn't show this notice.

---

## ADR-056: Routine Library Ownership: Private by Default, Gym Routines Admin-Only

**Date:** 2026-11-28
**Status:** Accepted (amends ADR-053's "library authoring: TRAINER + admins")

**Context:** The head coach reported that one trainer's routine edits were changing other
trainers' routines. A local repro confirmed it. ADR-053 made the library a single branch
pool: any staff member could edit or archive any library program. `createdByUserId` was
stored but never checked. Library edits never reached client copies, since those are
deep copies. Separately, a client has one copy, so two trainers with active packages for
the same client share it, and either one can replace it.

**Decision (operator, 2026-11-28):**

- **Ownership.** A library program belongs to its creator.
  - **See:** admins, the creator, or anyone when `isShared`.
  - **Edit and archive:** admins or the creator.
  - Unseen programs return 404, and seen-but-not-editable ones return 403.
- **Private by default.** Trainer-created programs start with `isShared = false`. The owner
  can tick "Share with all trainers". Others can then see and assign it, but only the owner
  and admins can change it.
- **Gym routines admin-only.** Admin-created programs default to shared. The migration
  marks existing admin-created library programs shared, including the seeded Push / Pull /
  Legs. Trainers can't edit them.
- **Duplicate** (`POST /api/routine-programs/[id]/duplicate`) creates a private copy that the
  actor owns. This is how a trainer customises a routine they can't edit.
- **One plan per client stays.** The plan is the client's, not the trainer's. The UI makes
  sharing visible instead: the client card shows "Set up by X. Last changed by Y". The
  replace confirmation names the person who set it up, and the editor banner says every
  trainer of the client sees the same plan.
- The session picker (`?detail=true`) lists shared programs plus the actor's own, admins
  included. The admin library page (`?scope=all`) also lists other trainers' private ones.

**Consequences:**

- On prod, trainer-created library programs become private to their creator after the
  migration. Other trainers lose sight of them. Clients who already have copies keep them.
- Not addressed: editing a client's plan still changes the targets shown on that client's
  past sessions linked to the edited routine. Session targets read live rows, with no
  snapshot.

---

## ADR-057: Expired PT Package Means View Only for the Trainer

**Date:** 2026-12-31
**Status:** Accepted

**Context:** A trainer reported losing access to a client once the PT package expired. A local
repro showed the progress page still opened, but the client vanished from the dashboard
calendar search, and booking and program changes returned 403. The page still offered
controls that could only fail, while body measurements could still be logged.

**Decision (operator, 2026-12-31):** view only until renewal.

- The trainer keeps full read access. Expired clients stay searchable in the dashboard
  Client Calendar, tagged "Package expired".
- Booking, program changes and body measurements are blocked until renewal. Measurements use
  `client-access.service.ts` and return 403 `PACKAGE_EXPIRED`. The UI hides these controls.
- Unaffected: admins (head coach included), trainers with an upcoming cover session for the
  client, and staff who never held a package with the client (e.g. kickboxing).

**Consequences:** Sessions already on the calendar before expiry can still be started and
logged. The Schedule page client picker lists active clients only, since it is for booking.

---

## ADR-058: A PT Package Is Active Through the End of Its Last Day

**Date:** 2026-12-31
**Status:** Accepted

**Context:** `PtPackage.endDate` is stored as midnight UTC of the chosen day. Expiry compared it
with the current time, so packages expired at 05:30 IST on their last day. The client
dashboard showed "Package Expired" for that whole day.

**Decision (operator, 2026-12-31):** the end date is inclusive. A package expires at 00:00 IST
the next day. `src/lib/package-expiry.ts` is the only place that decides this; new code must
use it rather than comparing `endDate` with the current time. Stored values are unchanged,
so there is no migration. Gym time is a fixed IST offset.

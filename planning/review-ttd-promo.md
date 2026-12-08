# Review TTD Promo — Ready for Approval flow

Clickable prototype (private, owner only): https://claude.ai/artifact/NbGYP5HVKEWz1nqZJmbzeo

## Context
In TDSLab, TTD Promo Assets currently only have the `draft` → `published` statuses, and anyone can download them at any time. Nobody reviews them before they go out. Goal: a **member** working on a TTD Promo Asset submits it as **Ready for Approval**. Every user flagged as **illustrator** is automatically notified **in-app**, and the illustrator **Approves** or **Requests changes** (with a note). Until it is approved, the member can't publish **or export** the asset.

Decisions:
- Scope: **only the `TTD Promo Asset` category**. Other categories stay as they are today.
- Notifications: **in-app only** (bell + inbox; no Slack/email).
- Approver: an **`isIllustrator` flag**, separate from role. An admin can also be an illustrator.
- Flow: **Approve / Request changes**.
- **Admins and illustrators skip the gate** for their own work (no submit needed; they can publish and export directly).
- The whole system can be **turned on/off by an admin** in Settings. The plan is to turn it off once the team's output is consistently good.

## Who needs approval? (one rule)
```
requiresApproval(banner, actor, settings) =
     settings.approval[banner.category]?.enabled      // feature switch, per category
  && !(actor.isAdmin || actor.isIllustrator)          // privileged actor → bypass

canPublish = !requiresApproval || banner.status === 'approved'
canExport  = !requiresApproval || banner.status in ('approved', 'published')
```
- The check is based on the **actor** (the person clicking the button), not the creator. If a member makes a draft and an admin exports it, that's allowed.
- When the switch is **off**: `requiresApproval` is always false and the app behaves exactly like today. The Submit button is hidden, and assets still in `ready_for_approval` can be published/exported normally. No data migration is needed.
- Illustrators can always download, so they can check the real export before approving.

## Flow / state machine (when it applies)
```
draft ──Submit for approval──▶ ready_for_approval ──Approve──▶ approved ──Publish──▶ published
  ▲                                   │
  └────── Request changes (+note) ◀───┘
```
- Submit → notify all active illustrators (except the submitter).
- Approve / Request changes → notify the submitter.
- Editing an `approved` asset → back to `draft` (the approval becomes invalid).

## Changes

### 1. Data model — `src/types/banner.ts`
- `BannerStatus` += `"ready_for_approval" | "approved"`.
- `Banner` += optional `approval?: { submittedById, submittedByName, submittedAt, reviewedById?, reviewedByName?, reviewedAt?, decision?: 'approved'|'changes_requested', note? }`.

### 2. Illustrator flag — access layer
- `supabase/functions/server/index.tsx` `AccessMember` += `isIllustrator: boolean`.
  - `/access/me` returns `isIllustrator`.
  - `POST /access/members` accepts `isIllustrator` (keeps the previous value if it isn't sent), recorded in the audit log.
- `src/services/accessService.ts`: `AccessState` += `isIllustrator`; `useAccess()` exposes it.
- Settings › Members: an "Illustrator" toggle per member.

### 3. Feature switch — admin setting (new)
- KV key `settings:approval` → `{ "TTD Promo Asset": { enabled: true } }`. **Default (key missing) is OFF**, so deploying the server does not change live behaviour (dev and live share one Supabase project); an admin turns it on in Settings. A **per-category map**, so later another category can join by adding one entry, with no code change.
- `GET /settings/approval` (any logged-in user) and `PUT /settings/approval` (`requireAdmin`, written to the access audit log).
- Client: `src/services/settingsService.ts` + exposed through `AccessContext` (fetched once alongside `/access/me`).
- Settings page (admin): the toggle "Require illustrator approval — TTD Promo Asset".

### 4. Policy helper (single source of truth)
- `src/utils/approvalPolicy.ts`: `requiresApproval`, `canPublish`, `canExport`, `canReview`.
- Every publish/export button calls these functions and never repeats the rule inline. To change the rule later (e.g. a new "trusted member" flag), you only edit this file.
- The server keeps a copy of the same rule for **publish** (`/banners` POST/PATCH reject `status: 'published'` with a 403 if the rule isn't met). **Export** happens in the browser (`bannerCapture.ts`), so it can only be gated in the UI. That makes it a process guardrail, not a security boundary.

### 5. Approval endpoints (edge function, next to the banner routes)
- `POST /banners/:id/submit-approval` → `ready_for_approval`, fill `approval.submitted*`, notify illustrators, log activity.
- `POST /banners/:id/review` `{ decision, note }` → the caller must be an illustrator (403 otherwise) → `approved` / `draft`, notify the submitter, log activity.
- Both return 409 if the switch is off for that category.

### 6. In-app notifications (new KV entity)
- Key `notif:{userId}:{timestamp}:{uuid}` → `{ type: 'approval_requested'|'approved'|'changes_requested', bannerId, bannerName, actorName, note?, read, createdAt }`.
- `GET /notifications`, `POST /notifications/:key/read`, `POST /notifications/read-all`.
- `src/services/notificationService.ts`; a bell + badge in the **sidebar, directly above the User Info block** (`Sidebar.tsx` ~L644; decided via Agentation feedback), polling every ~30s. Collapsed-sidebar behaviour is still open.
- The bell stays even when the switch is off (old history is still readable, and it can be reused for other notifications).

### 7. UI
- `TtdPromoAssetFlow.tsx`: a **Submit for approval** button (only when `requiresApproval`). Publish and the download buttons (per-card download, "Download as ZIP" ~line 863-896) are disabled while `!canExport`, with the tooltip "Waiting for illustrator approval".
- `InspectorPanel.tsx`: status badge + approval panel (Approve / Request changes for illustrators); the download button there uses the same `canExport` check.
- `BannerListPage.tsx`: "Ready for approval" / "Approved" filters + "Waiting for my review" for illustrators. Bulk download skips items where `!canExport` and shows how many were skipped.

## Scalability / turning it off later
- Turning it off = one admin toggle. No deploy, no migration; existing statuses can simply stay.
- Adding other categories = one entry in `settings:approval`.
- Changing who bypasses = edit only `approvalPolicy.ts` (and its server mirror).
- Risk: the rule existing in two places (client + server). Mitigation: keep both short and identical, with a comment pointing to each other.

## Verification
- `pnpm build`.
- Switch ON, accounts: Member (B), Yoj (admin + illustrator).
  - B creates a TTD asset → Publish/Download disabled → Submit → Yoj's bell shows a badge → Request changes → B is notified, status back to draft → resubmit → Approve → B can publish and download.
  - Yoj creates their own TTD asset → can publish/download directly, no Submit button.
  - A non-TTD category as B → behaves like today.
- Switch OFF → B can publish/download TTD directly; the Submit button disappears.
- A non-admin calling `PUT /settings/approval` → 403; a non-illustrator calling `/review` → 403; B calling publish via the API while unapproved → 403.

# Review TTD Promo + Dev Mode — handoff (2026-12-08)

Use this to continue in a fresh chat. Start with: "read planning/review-ttd-promo-handoff.md, then continue".
Older docs: `review-ttd-promo.md` (spec) and `review-ttd-promo-session-notes.md` (decisions; some "open question" text there is stale, this file wins).

## Where we are, in one paragraph
Everything is **implemented and builds (`pnpm build` OK)**, and the **edge function is already deployed** to Supabase (the repo's `supabase/functions/server/index.tsx` is identical to what was deployed). Nothing is **committed or pushed**: all work sits uncommitted on branch `review-ttd-promo` (based on `main` @ `ffec488`, which already contains Agentation, PR #27). Manual testing of the approval flow has just started with three accounts; one visibility bug is open (see "Open issues").

## Important facts about this project
- **Dev and live share ONE Supabase project** (`rrrcbsjmcwlkndolwgst`, edge function `make-server-67753e13`). Anything created locally lands in the real database. That is why Dev mode exists.
- The edge function is deployed **by hand** (Supabase dashboard > Edge Functions > make-server-67753e13 > Code > paste `index.tsx` > Deploy updates). There is no CLI config in the repo. Before this work the deployed code was *older than `main`* (missing PR #22 and #23 server changes); the new deploy brought those too. A backup of the old function is at `~/Downloads/make-server-67753e13.zip`.
- The user cannot run a local server for Deno; server code is only syntax-checked (esbuild) and tested via the live endpoints. Node is installed (`/usr/local/bin`), pnpm is not global: use `npx pnpm@latest <cmd>`.
- Accounts used for testing: `yoga.pambayun@tiket.com` (admin, name "Yoj"), `yoj@tiket.com` (regular, non-whitelisted, shows as "Yoja"), `ryan.setiawan@tiket.com` (admin, main admin).

## What was built
### 1. Illustrator approval (TTD Promo Asset)
- Member submits a TTD asset -> illustrators of that category are notified in-app -> they **Approve** or **Request changes** (note required, asset returns to Draft, submitter notified). Until approved a member can't publish or download. Admins and that category's illustrators bypass the gate (the check is on the actor, not the creator).
- **Illustrators are per category**: `AccessMember.illustratorCategories: string[]`. Adding a category = one entry in `APPROVAL_CATEGORIES` in **both** `src/utils/approvalPolicy.ts` and `supabase/functions/server/index.tsx` (+ redeploy).
- On/off switch per category in KV `settings:approval`; **default is OFF** (an admin turns it on). Rule lives in `src/utils/approvalPolicy.ts`; the server mirrors it (`actorRequiresApproval`, `enforceApprovalOnSave` wired into `POST /banners` and `PUT /banners/:id`).
- Statuses added: `ready_for_approval`, `approved`. Editing an approved asset sends it back to draft. Approval state can only change via `POST /banners/:id/submit-approval` and `/review`.
- `bannerService.saveBanner/updateBanner` now send the user's session token (server needs the actor).

### 2. Notifications
- KV `notif:{userId}:{ts}:{uuid}`; routes `GET /notifications`, `POST /notifications/read`, `POST /notifications/read-all`. Bell (`src/app/components/NotificationBell.tsx`) sits in the sidebar above User Info, always visible (empty state "No notifications yet"), polls every 30s, icon-only when the sidebar is collapsed. Clicking a notification opens `/banners/drafts?highlight=<id>` (selects the asset, opens Inspector).

### 3. Dev mode (keeps test data out of Analytics)
- Settings > **Dev Mode** page (admin only, `/settings/dev-mode`): switch + list of accounts (all accounts, grouped Admins / Users; email on hover). KV `settings:devmode` = `{enabled, userIds}`.
- While enabled, a banner **newly created** by a listed user is tagged `is_test` by the **server** (tag is fixed at creation; edits never add/remove it). Analytics always skips `is_test`; people not in dev mode never see test records (lists, sidebar counts, Home activity).
- Top bar (`DevModeLabel.tsx`): red on localhost ("Localhost - Dev mode", plus "- analytics untracked" when the toggle is on); orange on the live site when the toggle is on. Hidden on live when off.
- Localhost is **no longer auto-test**: with the toggle off, things created locally ARE counted in Analytics.
- Caveats: only new records are tagged; editing existing real banners still counts; asset-library uploads aren't tagged (Analytics doesn't read them).

### 4. UI changes along the way
- Access Management: one "Illustrator approval" section (row per category: switch + illustrator chips + "Add illustrator"), humanized Access history (15 per page with `TiketPagination`, dev-mode events hidden), role label "Member - Design".
- Banner list: Drafts page now includes my draft / ready_for_approval / approved items, plus items waiting for me if I'm an illustrator; extra filter tabs (Ready for approval / Approved / Waiting for my review); status badges on cards/rows; bulk download/publish skip items that need approval; Inspector has an Approval panel and a "Submit" button for gated members.

## Files (all uncommitted)
Modified: `App.tsx`, `BannerCard.tsx`, `BannerRow.tsx`, `InspectorPanel.tsx`, `Sidebar.tsx`, `TtdPromoAssetFlow.tsx`, `AccessManagementPage.tsx`, `AnalyticsPage.tsx`, `BannerListPage.tsx`, `AccessContext.tsx`, `accessService.ts`, `bannerService.ts`, `types/banner.ts`, `supabase/functions/server/index.tsx`.
New: `ApprovalPanel.tsx`, `DevModeLabel.tsx`, `NotificationBell.tsx`, `DevModePage.tsx`, `notificationService.ts`, `utils/approvalPolicy.ts`, plus the two planning docs (`review-ttd-promo.md`, `review-ttd-promo-session-notes.md`) and this file.

## Open issues / next steps (in priority order)
1. **Commit, push, open a PR to `main`** (org `PTGlobalTiketNetwork/TDSLab`; push needs `git -c credential.helper='!gh auth git-credential' push`, git has no HTTPS credentials; never force-push; do not merge for the user). **Until this is merged and the frontend is deployed, the live site doesn't hide/skip `is_test` data** (the server tags it, the old live frontend ignores the tag), so don't switch Dev mode on for testing on the live site before then.
2. **Visibility bug (unconfirmed cause):** an asset created and submitted as `yoj@` was not visible when logged in as `yoga.pambayun@`. Most likely cause: it was created while Dev mode was on, so it is tagged `is_test`, and `yoga.pambayun@` had Dev mode **off** (or isn't in the list) at that moment, so the test asset is hidden from them by design. Check: Settings > Dev Mode, put `yoga.pambayun@` in the list, switch ON, reload, open Drafts. Other possibility: the asset was only saved as draft (drafts are private to the creator until submitted). If neither explains it, inspect the `GET /banners` response for the asset's `status`, `category`, `is_test`.
3. Finish the manual scenarios in `review-ttd-promo.md` > Verification (member submit -> illustrator request changes -> resubmit -> approve -> member publishes and downloads; admin bypass; switch off restores old behaviour; non-TTD categories unchanged).
4. **Pulsing thumbnails** on the TTD list: the card shimmer shows while key-visual PNGs load. All sampled image URLs return 200, so likely slow loading of large images; unconfirmed. Check if it stops after ~20s; otherwise inspect the Network tab for failing images.
5. Not done / decided against for now: Transport (or any second) approval category (just add an entry), a deep link per notification beyond Drafts, server-side pagination of access history (all events are still sent, UI paginates), a "Dev mode" sidebar badge on live.
6. Optional hardening: the approval rule exists in two places (client + server), keep them identical (comments point to each other).

## Quick test recipe
1. `yoga.pambayun@`: Settings > Access Management > switch ON "TTD Promo Asset", add yourself as illustrator. Settings > Dev Mode: add test accounts, switch ON.
2. `yoj@`: create a TTD asset -> button reads "Submit for approval", downloads disabled.
3. `yoga.pambayun@`: bell shows a badge -> click -> Inspector opens in Drafts -> Approve / Request changes.
4. `ryan.setiawan@`: publish/download directly, no Submit button.

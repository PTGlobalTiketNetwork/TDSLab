# Review TTD Promo — session notes / handoff

Backup of the planning chat (2026-12-07) so the work can continue on another device.
Full technical spec: [`review-ttd-promo.md`](./review-ttd-promo.md). This file covers decisions, open questions and next steps.

## Links
- Canvas (private to Yoj, open while logged in to claude.ai): https://claude.ai/artifact/NbGYP5HVKEWz1nqZJmbzeo
  - Page **Interactive wireframe** (opens first): a clickable wireframe like TDSLab, with a "View as" switch for Dimas / Sari (Member), Yoj (Admin · Illustrator), Ryan (Admin) and a Reset button.
  - Page **Wireframe**: 4 static screens; orange dashed = new elements.
  - Page **Prototype**: the first simple prototype.
- Branch: `review-ttd-promo` (from `main` @ `70baa86`).

## What we want
In TDSLab, a **member** working on a **TTD Promo Asset** must get **illustrator** approval before they can **publish or export (download)**. Illustrators are notified automatically in-app.

## Decisions taken
| Topic | Decision |
| --- | --- |
| Scope | Only the `TTD Promo Asset` category. Other categories don't change. |
| Notifications | In-app only (bell + dropdown). No Slack/email. |
| Who approves | A new `isIllustrator` flag, separate from role. Admins can also be illustrators (Yoj = admin + illustrator; Ryan = admin). |
| Review outcome | **Approve** or **Request changes** (with a required note → back to Draft, submitter notified). |
| Export | Download / "Download as ZIP" stay locked for members until `approved`. Illustrators can always download. |
| Bypass | Admins and illustrators skip the gate (no submit; publish/export directly). The check is on the **actor** (who clicks), not the creator. |
| On/off | An admin toggle in Settings › Access Management, stored **per category** (`settings:approval`). Off = behaves like today, no migration. Expected to be turned off in 1–2 months once quality is consistent. |
| Edit after approval | Editing/saving an approved asset puts it back to Draft (needs approval again). |
| Rule location | A single helper `src/utils/approvalPolicy.ts` (+ a copy of the rule on the server for publish). Export is client-side, so it's a UI guardrail only. |
| Notification scope | The bell is global: it sits in the **sidebar, directly above the User Info block** (not the header), so it is on every page. For now it's only triggered by the 3 TTD approval events; the `type` field makes it easy to add triggers later. |

## Decided (2026-12-08)
- **Bell visibility:** the bell icon is always shown for everyone. With no notifications the dropdown is empty ("No notifications yet"); the unread badge and the list only appear once there are notifications. (Option 1; replaces the earlier "show only after the first notification" recommendation.)
- **Triggers:** TTD approval events only for now (assumed default; the `type` field keeps it extensible).

## Open
- **Collapsed sidebar:** User Info is hidden when the sidebar is collapsed (`!isCollapsed`). Proposed: keep the bell as an icon-only item (with its badge) in that mode.

## Implementation status (2026-12-08, branch `review-ttd-promo`, not committed yet)
Steps 1-6 are implemented; `pnpm build` passes and `pnpm check:ai-access` passes. Not yet exercised against a live Supabase (the edge function must be deployed first) so the manual scenarios in the spec are still to be run.
- Server (`supabase/functions/server/index.tsx`): `isIllustrator`, `GET/PUT /settings/approval`, `POST /banners/:id/submit-approval`, `POST /banners/:id/review`, `/notifications` routes, and `enforceApprovalOnSave` wired into `POST /banners` and `PUT /banners/:id`.
- Client: `approvalPolicy.ts`, `notificationService.ts`, `NotificationBell.tsx` (sidebar, above User Info; icon-only when collapsed), `ApprovalPanel.tsx` (+ status badge), switch + illustrator toggles in Access Management, Submit/gated download in the TTD flow, Inspector, and the list page (Drafts now includes waiting/approved items + filters).
- `bannerService.saveBanner/updateBanner` now send the user's session token (the server needs it to know the actor).
- **Illustrators are per category** (e.g. Yoj reviews TTD and, later, Transport): `AccessMember.illustratorCategories: string[]` replaces the boolean flag. Access Management shows one card per category in `APPROVAL_CATEGORIES` (on/off switch + illustrator chips). A new category = one entry in `APPROVAL_CATEGORIES` (client `approvalPolicy.ts` + server `index.tsx`) and one `settings:approval` key.
- The bell now uses the same markup as the Settings menu item.
- Assumptions: an approved asset is published via Edit → Finish or bulk Publish; a member editing a published TTD asset must resubmit; clicking a notification opens `/banners` (no deep link yet).

## Next steps
1. Confirm the collapsed-sidebar behaviour; update the wireframe + spec if needed.
2. Implement on `review-ttd-promo`, in this order:
   1. `isIllustrator` flag (edge function `AccessMember`, `/access/me`, `POST /access/members`, `accessService.ts`, `AccessContext`, Access Management UI).
   2. The `settings:approval` switch (`GET/PUT /settings/approval`, admin-only PUT + audit log, Settings toggle).
   3. `approvalPolicy.ts` + wire it into every publish/download button (TtdPromoAssetFlow summary ~L863-896, InspectorPanel download ~L515, BannerListPage bulk download).
   4. Status `ready_for_approval` / `approved` + the `approval` field in `src/types/banner.ts`; `submit-approval` / `review` endpoints.
   5. Notifications (`notif:{userId}:…` KV, routes, `notificationService.ts`, bell in `Sidebar.tsx`, above the User Info block).
   6. UI: Submit for approval (replaces Finish for members), approval panel in the Inspector, status badges + "Waiting for my review" filter.
3. Verify with `pnpm build` + the manual scenarios in the spec.

## Resuming on another device
```bash
git fetch origin
git switch review-ttd-promo
```
Then ask Claude Code: "read planning/review-ttd-promo.md and planning/review-ttd-promo-session-notes.md, then continue".

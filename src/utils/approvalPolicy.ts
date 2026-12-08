import type { Banner } from '../types/banner';
import type { ApprovalSettings } from '../services/accessService';

// Single source of truth for the "illustrator approval" rule (TTD Promo Asset).
// KEEP IN SYNC with the server mirror: `actorRequiresApproval` / `enforceApprovalOnSave`
// in supabase/functions/server/index.tsx. Every publish/export button must call these
// helpers instead of repeating the rule inline.

// Categories that can be put behind illustrator approval. Adding a category = one entry here
// (and in APPROVAL_CATEGORIES in supabase/functions/server/index.tsx).
export const APPROVAL_CATEGORIES = ['TTD Promo Asset'] as const;

// Illustrators are per category: someone can review TTD Promo Asset and (later) another category.
export type ApprovalActor = { isAdmin: boolean; illustratorCategories: string[] };

export const isIllustratorFor = (actor: ApprovalActor, category?: string) =>
  Boolean(category && actor.illustratorCategories.includes(category));
type BannerLike = Pick<Banner, 'status'> & { category?: string };

/** Switch on for the category AND the actor (the person clicking) is not an admin/illustrator. */
export function requiresApproval(category: string | undefined, actor: ApprovalActor, settings: ApprovalSettings): boolean {
  if (!category || !settings[category]?.enabled) return false;
  return !(actor.isAdmin || isIllustratorFor(actor, category));
}

export function canPublish(banner: BannerLike, actor: ApprovalActor, settings: ApprovalSettings): boolean {
  return !requiresApproval(banner.category, actor, settings) || banner.status === 'approved';
}

export function canExport(banner: BannerLike, actor: ApprovalActor, settings: ApprovalSettings): boolean {
  return !requiresApproval(banner.category, actor, settings) || banner.status === 'approved' || banner.status === 'published';
}

/** Only illustrators review; an asset must be waiting for approval and the switch must be on. */
export function canReview(banner: BannerLike, actor: ApprovalActor, settings: ApprovalSettings): boolean {
  return isIllustratorFor(actor, banner.category) && Boolean(banner.category && settings[banner.category]?.enabled) && banner.status === 'ready_for_approval';
}

export const WAITING_FOR_APPROVAL_TOOLTIP = 'Waiting for illustrator approval';

// ---- Where an item is listed (client only: Drafts vs Approval pages and their sidebar counts) ----
type ListedItem = { status: string; category?: string; createdBy?: string; approval?: { decision?: string }; unreviewed_changes?: unknown[] };

/** Approval page tabs, in display order. */
export type ApprovalTab = 'to_review' | 'changes' | 'submitted' | 'approved';
export const APPROVAL_TABS: { id: ApprovalTab; label: string }[] = [
  { id: 'to_review', label: 'To review' },
  // Minor changes members published without approval (copy, small nudges): FYI for illustrators
  { id: 'changes', label: 'Changes' },
  { id: 'submitted', label: 'Submitted' },
  { id: 'approved', label: 'Approved' },
];

/** Drafts page: my own work that is still being edited (includes assets sent back with "Request changes"). */
export const isMyDraft = (b: ListedItem, myId?: string) => Boolean(myId) && b.createdBy === myId && b.status === 'draft';

/** Approval page: which tab the item belongs to, or null when it is not in the approval flow for me. */
export function approvalTabOf(b: ListedItem, myId: string | undefined, actor: ApprovalActor): ApprovalTab | null {
  if (!myId) return null;
  if (b.status === 'published' && (b.unreviewed_changes?.length ?? 0) > 0 && isIllustratorFor(actor, b.category)) return 'changes';
  if (b.status === 'ready_for_approval' && b.createdBy !== myId && isIllustratorFor(actor, b.category)) return 'to_review';
  if (b.createdBy === myId && b.status === 'ready_for_approval') return 'submitted';
  if (b.createdBy === myId && b.status === 'approved') return 'approved';
  return null;
}

/** Tabs that need an action from me (they count in the sidebar badge); "Submitted" is only waiting. */
export const APPROVAL_ACTION_TABS: ApprovalTab[] = ['to_review', 'changes', 'approved'];

/** A draft an illustrator sent back. */
export const isChangesRequested = (b: ListedItem) => b.status === 'draft' && b.approval?.decision === 'changes_requested';

// ---- Minor vs major edits of an approved, published asset ----
// KEEP IDENTICAL in src/utils/approvalPolicy.ts and supabase/functions/server/index.tsx (the server enforces it).
// Compared against the LAST REVIEWED version (so small changes can't add up unnoticed):
// - ignored (not the illustrator's business): project name, T&C, logos / brand icon;
// - minor (publishes straight away, listed in To review > Changes): copy and benefit text, font size within ±15%,
//   key visual nudges (position ±5, scale ±10, rotation ±5°);
// - major (needs a new approval): everything else (template, colours, background, key visual image, elements on/off,
//   bigger moves, added/removed ratios). Unknown fields are major until listed here.
const COPY_FIELDS = [
  "headline", "subHeadline", "secondHeadline", "ctaText",
  "prefixType", "mainBenefitPrefix", "customPrefixText",
  "discountType", "customCurrency", "discountAmount", "unit",
  "secondPrefixType", "secondBenefitPrefix", "secondCustomPrefixText", "secondDiscountType", "secondCustomCurrency", "secondDiscountAmount", "secondDiscountUnit",
  "labelDiscountText", "additionalLabelText",
  "mainBenefitValue", "mainBenefitUnit", "secondaryBenefit", "additionalBadgeText",
];
const FIELD_LABEL: Record<string, string> = {
  headline: "Headline", subHeadline: "Sub-headline", secondHeadline: "Headline 2", ctaText: "CTA",
  prefixType: "Nudge", mainBenefitPrefix: "Nudge text", customPrefixText: "Custom nudge",
  discountType: "Currency", customCurrency: "Currency", discountAmount: "Benefit", unit: "Unit",
  secondPrefixType: "2nd nudge", secondBenefitPrefix: "2nd nudge text", secondCustomPrefixText: "2nd custom nudge",
  secondDiscountType: "2nd currency", secondCustomCurrency: "2nd currency", secondDiscountAmount: "2nd benefit", secondDiscountUnit: "2nd unit",
  labelDiscountText: "Perks", additionalLabelText: "Label",
  keyVisualScale: "Key visual scale", keyVisualRotation: "Key visual rotation", keyVisualPosition: "Key visual position",
  keyVisualUrl: "Key visual image", ttdTemplate: "Template",
};
// "headlineFontSize" -> "Headline font size"
const humanize = (key: string) => key.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/^./, (c) => c.toUpperCase()).replace(/ ([A-Z])/g, (_, c) => ` ${c.toLowerCase()}`);
const EDIT_ITEM_LABEL: Record<string, string> = { banner2x1: "2:1", banner3x1: "3:1", banner5x1: "5:1" };
// Absolute tolerances for key visual nudges
const NUDGE_LIMIT: Record<string, number> = { keyVisualScale: 10, keyVisualRotation: 5, x: 5, y: 5 };
const FONT_SIZE_TOLERANCE = 0.15;

const editStableStringify = (v: any): string => {
  if (v === undefined) return "undefined";
  if (v === null || typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return `[${v.map(editStableStringify).join(",")}]`;
  return `{${Object.keys(v).filter((k) => v[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${editStableStringify(v[k])}`).join(",")}}`;
};
/** path -> leaf value (arrays are leaves) */
function flattenForm(value: any, path: string[] = [], out: Map<string, { path: string[]; value: any }> = new Map()) {
  if (value !== null && typeof value === "object" && !Array.isArray(value)) {
    for (const k of Object.keys(value)) flattenForm(value[k], [...path, k], out);
  } else if (value !== undefined) {
    out.set(path.join("."), { path, value });
  }
  return out;
}
const isIgnoredPath = (path: string[]) => path.some((seg) =>
  seg === "bannerName" || seg === "settingsVersion" || seg === "keyVisualFile" ||
  /logo/i.test(seg) || /^terms/i.test(seg) || /^verticalIcon/.test(seg) || seg === "partnerLogos");
const show = (v: any) => (v === undefined || v === null || v === "" ? "-" : typeof v === "object" ? editStableStringify(v) : String(v));

export type EditLevel = "none" | "minor" | "major";
/** Classify the change from `before` to `after` (two form_data objects) and list it in plain words. */
export function classifyEdit(before: any, after: any): { level: EditLevel; minor: string[]; major: string[] } {
  const a = flattenForm(before || {}), b = flattenForm(after || {});
  const minor: string[] = [], major: string[] = [];
  // A ratio added to / removed from the set is one major change (not a line per field)
  const wholeItems = Object.keys(EDIT_ITEM_LABEL).filter((id) => Boolean(before?.ttd?.[id]) !== Boolean(after?.ttd?.[id]));
  for (const id of wholeItems) major.push(`${EDIT_ITEM_LABEL[id]} ${after?.ttd?.[id] ? "added" : "removed"}`);
  for (const key of new Set([...a.keys(), ...b.keys()])) {
    const from = a.get(key), to = b.get(key);
    if (editStableStringify(from?.value) === editStableStringify(to?.value)) continue;
    const path = (from || to)!.path;
    if (isIgnoredPath(path)) continue;
    if (path[0] === "ttd" && wholeItems.includes(path[1])) continue;
    const itemIdx = path.findIndex((s) => s in EDIT_ITEM_LABEL);
    const item = itemIdx >= 0 ? `${EDIT_ITEM_LABEL[path[itemIdx]]} ` : "";
    const langIdx = path.indexOf("content");
    const lang = langIdx >= 0 && path[langIdx + 1] ? `${path[langIdx + 1].toUpperCase()} ` : "";
    const field = path[path.length - 1];
    const parent = path[path.length - 2];
    const label = FIELD_LABEL[field] || FIELD_LABEL[parent] || humanize(field);
    const line = `${item}${lang}${label}: ${show(from?.value)} → ${show(to?.value)}`;
    const num = (v: any) => (typeof v === "number" ? v : NaN);
    const x = num(from?.value), y = num(to?.value);
    if (langIdx >= 0 && COPY_FIELDS.includes(field)) { minor.push(line); continue; }
    if (path.some((s) => /FontSize/.test(s)) && !isNaN(x) && !isNaN(y) && Math.abs(y - x) <= Math.abs(x) * FONT_SIZE_TOLERANCE) { minor.push(line); continue; }
    const limit = field in NUDGE_LIMIT && (field === "x" || field === "y" ? parent === "keyVisualPosition" : true) ? NUDGE_LIMIT[field] : undefined;
    if (limit !== undefined && !isNaN(x) && !isNaN(y) && Math.abs(y - x) <= limit) { minor.push(line); continue; }
    major.push(line);
  }
  return { level: major.length ? "major" : minor.length ? "minor" : "none", minor, major };
}

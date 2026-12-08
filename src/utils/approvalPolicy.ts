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

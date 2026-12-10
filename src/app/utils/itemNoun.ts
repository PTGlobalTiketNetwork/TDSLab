import type { Banner } from '../../types/banner';
import { getBannerCategory } from '../components/CategoryBadge';

/** DLP Assets and TTD Promo Asset entries are projects (a set of banners), not single banners. */
export const PROJECT_CATEGORIES = ['DLP Assets', 'TTD Promo Asset'];

export const isProject = (b: Banner) => PROJECT_CATEGORIES.includes(getBannerCategory(b));

/** "project"/"projects" when every item is a project, "banner"/"banners" otherwise. */
export function itemNoun(items: Banner[], count = items.length): string {
  const projects = items.length > 0 && items.every(isProject);
  const base = projects ? 'project' : 'banner';
  return count === 1 ? base : `${base}s`;
}

/** Creator or admin may delete (the server enforces the same rule). */
export const canDeleteBanner = (b: Banner, userId: string | undefined, isAdmin: boolean) =>
  isAdmin || (!!userId && (b.createdBy || (b as any).created_by) === userId);

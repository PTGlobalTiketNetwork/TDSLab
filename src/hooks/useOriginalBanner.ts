import { useCallback, useEffect, useRef, useState } from 'react';
import { BannerService } from '../services/bannerService';
import type { Banner } from '../types/banner';

/**
 * Snapshot of an existing project as it was when the editor opened, so "Discard Changes" can truly go back to it.
 * - published project: its record must never be overwritten by auto-save (that would turn it into a draft and bump
 *   versions), so `canAutoSave` is false and there is nothing to restore;
 * - draft project: auto-save may overwrite it, `restore()` puts the opening snapshot back;
 * - new project (no editingId): nothing to snapshot, auto-save as usual.
 */
export function useOriginalBanner(editingId?: string) {
  const [record, setRecord] = useState<Banner | null | undefined>(editingId ? undefined : null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    if (!editingId) { setRecord(null); return; }
    BannerService.getBanner(editingId)
      .then((b) => { if (alive.current) setRecord(b); })
      .catch(() => { if (alive.current) setRecord(null); });
    return () => { alive.current = false; };
  }, [editingId]);

  /** New project, or an existing draft whose snapshot is loaded. Existing published (or unknown) projects are never auto-saved over. */
  const canAutoSave = !editingId || (!!record && record.status !== 'published');

  /** Puts a draft back to how it was when opened. No-op for new and published projects. */
  const restore = useCallback(async () => {
    if (!editingId || !record || record.status === 'published') return;
    // Drop the fields getBanner derives for the UI; keep the stored record
    const { imageUrl, thumbnail, isPublished, createdBy, creatorName, dimension, fileSize, lastEditedById, lastEditedByName, updatedAt, ...stored } = record as any;
    try {
      await BannerService.updateBanner(editingId, stored);
    } catch (err) {
      console.error('Failed to restore the project to its previous state:', err);
    }
  }, [editingId, record]);

  return { record, canAutoSave, restore };
}

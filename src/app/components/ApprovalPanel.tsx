import { useEffect, useRef, useState } from 'react';
import { PenLine, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import type { Banner } from '../../types/banner';
import { BannerService } from '../../services/bannerService';
import { useAccess } from '../../context/AccessContext';
import { canReview, isIllustratorFor, requiresApproval } from '../../utils/approvalPolicy';
import { TiketSnackbar } from './ui/TiketSnackbar';
import { STATUS_COLORS } from '../../utils/statusColors';
import { REVIEW_ITEMS, formatReviewNote, parseReviewNote, reviewItemsOf, type MarkLang, type ReviewItemId, type ReviewMarks } from '../../utils/reviewNote';
import { OffscreenBannerRenderer, type OffscreenBannerRendererHandle } from './OffscreenBannerRenderer';
import { renderTtdVerticalIcon } from '../utils/bannerCapture';
import { MarkupDialog, MarkThumbs, flattenMarkup, type LangStrokes } from './ReviewMarkup';

const STATUS_STYLE: Record<string, { label: string; className: string }> = {
  ready_for_approval: { label: 'Ready for approval', className: STATUS_COLORS.waiting },
  approved: { label: 'Approved', className: STATUS_COLORS.approved },
  changes_requested: { label: 'Changes requested', className: STATUS_COLORS.changesRequested },
};

/** Small pill for the approval state (waiting / approved / sent back); renders nothing for any other status. */
export function ApprovalStatusBadge({ status, decision }: { status: Banner['status']; decision?: string }) {
  const style = STATUS_STYLE[status === 'draft' && decision === 'changes_requested' ? 'changes_requested' : status];
  if (!style) return null;
  return (
    <span className={`inline-flex shrink-0 items-center rounded-[6px] px-[8px] py-[2px] text-[12px] font-bold leading-[16px] whitespace-nowrap ${style.className}`}>
      {style.label}
    </span>
  );
}

/**
 * Approval section of the Inspector: status, who submitted, the last review note, and
 * Approve / Request changes for illustrators. Renders nothing when the switch is off for
 * the banner's category and the banner has no approval state.
 */
export function ApprovalPanel({ banner, onChanged }: { banner: Banner; onChanged?: () => void }) {
  const { isAdmin, illustratorCategories, approvalSettings } = useAccess();
  const actor = { isAdmin, illustratorCategories };
  const [asking, setAsking] = useState(false);
  const [note, setNote] = useState(''); // general note (optional when at least one ratio is marked)
  // Per-ratio marks for "Request changes": ratio -> comment ('' = marked, comment not written yet). Unmarked = OK.
  const [itemNotes, setItemNotes] = useState<Partial<Record<ReviewItemId, string>>>({});
  const [busy, setBusy] = useState(false);
  // "Mark on banner": rendered images per ratio (object URLs), the strokes drawn on them, and the open dialog
  const [markImages, setMarkImages] = useState<Partial<Record<ReviewItemId, Partial<Record<MarkLang, string>>>>>({});
  const [markStrokes, setMarkStrokes] = useState<Partial<Record<ReviewItemId, LangStrokes>>>({});
  const [marking, setMarking] = useState<ReviewItemId | null>(null);
  const [renderingMark, setRenderingMark] = useState<ReviewItemId | null>(null);
  const renderer = useRef<OffscreenBannerRendererHandle>(null);
  const navigate = useNavigate();

  // Free the rendered images when the panel goes away
  const markImagesRef = useRef(markImages);
  markImagesRef.current = markImages;
  useEffect(() => () => {
    Object.values(markImagesRef.current).forEach((m) => Object.values(m || {}).forEach((u) => u && URL.revokeObjectURL(u)));
  }, []);

  const enabled = Boolean(banner.category && approvalSettings[banner.category]?.enabled);
  const status = banner.status;
  const approval = banner.approval;
  const showsState = status === 'ready_for_approval' || status === 'approved';
  const lastChangesRequest = status === 'draft' && approval?.decision === 'changes_requested' ? approval : null;
  // Minor changes a member published without approval: shown to the category's illustrators (To review > Changes)
  const pendingChanges = status === 'published' && isIllustratorFor(actor, banner.category) ? banner.unreviewed_changes : undefined;
  if (pendingChanges?.length) return <UnreviewedChanges banner={banner} onChanged={onChanged} />;
  if (!enabled && !showsState) return null;
  if (!showsState && !lastChangesRequest) return null;

  const reviewable = canReview(banner, actor, approvalSettings);
  const items = REVIEW_ITEMS.filter((i) => reviewItemsOf((banner as any).form_data).includes(i.id));
  const marked = Object.keys(itemNotes) as ReviewItemId[];
  // Every marked ratio needs its comment; and there must be something to fix (a marked ratio or a general note)
  const strokeCount = (id: ReviewItemId) => (['en', 'id'] as const).reduce((n, l) => n + (markStrokes[id]?.[l]?.length || 0), 0);
  // A marked ratio needs a comment or a drawing on the banner
  const canSend = marked.every((id) => itemNotes[id]!.trim() || strokeCount(id) > 0) && (marked.length > 0 || !!note.trim());
  const parsedRequest = lastChangesRequest ? parseReviewNote(lastChangesRequest.note) : null;

  const resetForm = () => { setAsking(false); setNote(''); setItemNotes({}); setMarkStrokes({}); setMarking(null); };

  const openMark = async (id: ReviewItemId) => {
    if (markImages[id]) { setMarking(id); return; }
    const ttd = (banner as any).form_data?.ttd;
    setRenderingMark(id);
    try {
      let images: Partial<Record<MarkLang, string>>;
      if (id === 'vertical-icon') {
        images = { en: URL.createObjectURL(await renderTtdVerticalIcon(ttd, 3)) };
      } else {
        if (!renderer.current || !ttd?.[id]) throw new Error('Banner not available');
        const { en, id: idBlob } = await renderer.current.captureFormDataImages(ttd[id], 2);
        images = { en: URL.createObjectURL(en), id: URL.createObjectURL(idBlob) };
      }
      setMarkImages((p) => ({ ...p, [id]: images }));
      setMarking(id);
    } catch (err) {
      toast.custom((t) => <TiketSnackbar id={t} message={err instanceof Error ? err.message : 'Could not render the banner'} variant="error" />);
    } finally {
      setRenderingMark(null);
    }
  };

  // Flatten each drawn-on image and upload it; returns the URLs for the note
  const uploadMarks = async (): Promise<ReviewMarks> => {
    const marks: ReviewMarks = {};
    for (const id of marked) {
      for (const lang of ['en', 'id'] as const) {
        const strokes = markStrokes[id]?.[lang];
        const src = markImages[id]?.[lang];
        if (!strokes?.length || !src) continue;
        const blob = await flattenMarkup(src, strokes);
        const { url } = await BannerService.uploadImage(blob, `review-marks/${banner.id}/${Date.now()}-${id}-${lang}.png`);
        marks[id] = { ...marks[id], [lang]: url };
      }
    }
    return marks;
  };

  const review = async (decision: 'approved' | 'changes_requested') => {
    if (decision === 'changes_requested' && !canSend) return;
    setBusy(true);
    try {
      const sentNote = decision === 'changes_requested' ? formatReviewNote(itemNotes, note, await uploadMarks()) : note.trim();
      await BannerService.reviewBanner(banner.id, decision, sentNote || undefined);
      toast.custom((id) => <TiketSnackbar id={id} message={decision === 'approved' ? `${banner.name} approved and published` : `Changes requested on ${banner.name}`} />);
      resetForm();
      onChanged?.();
    } catch (err) {
      toast.custom((id) => <TiketSnackbar id={id} message={err instanceof Error ? err.message : 'Review failed'} variant="error" />);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-[8px] w-full rounded-[8px] border border-[#e8eaee] bg-[#f8f9fd] p-[12px]">
      <div className="flex items-center justify-between gap-2">
        <h4 className="font-bold leading-[22px] text-[#71747d] text-[16px]">Approval</h4>
        {showsState && <ApprovalStatusBadge status={status} />}
      </div>
      {showsState && approval?.submittedByName && (
        <p className="text-[13px] leading-[18px] text-[#303135]">Submitted by <b>{approval.submittedByName}</b></p>
      )}
      {status === 'approved' && approval?.reviewedByName && (
        <p className="text-[13px] leading-[18px] text-[#303135]">
          Approved by <b>{approval.reviewedByName}</b>{approval.note ? <span className="text-[#71747d]"> (adjusted before approving)</span> : null}
        </p>
      )}
      {lastChangesRequest && parsedRequest && (
        <div className="flex flex-col gap-[6px] text-[13px] leading-[18px] text-[#303135]">
          <p><b>{lastChangesRequest.reviewedByName}</b> requested changes:</p>
          {Object.keys(parsedRequest.items).length + Object.keys(parsedRequest.marks).length > 0 && (
            <ul className="flex flex-col gap-[4px]">
              {items.map((i) => {
                const comment = parsedRequest.items[i.id];
                const marks = parsedRequest.marks[i.id];
                return (
                  <li key={i.id} className="flex gap-[8px]">
                    <span className="w-[36px] shrink-0 font-bold">{i.label}</span>
                    {comment || marks ? (
                      <div className="flex min-w-0 flex-col gap-[4px]">
                        {comment && <span className="text-[#c62828]">{comment}</span>}
                        <MarkThumbs marks={marks} />
                      </div>
                    ) : <span className="text-[#12804a]">OK</span>}
                  </li>
                );
              })}
            </ul>
          )}
          {parsedRequest.general && <p className="text-[#71747d] whitespace-pre-line">“{parsedRequest.general}”</p>}
        </div>
      )}
      {status === 'ready_for_approval' && !reviewable && !isIllustratorFor(actor, banner.category) && requiresApproval(banner.category, actor, approvalSettings) && (
        <p className="text-[12px] text-[#71747d]">Waiting for an illustrator to review. You can publish and download once it is approved.</p>
      )}
      {reviewable && !asking && (
        <div className="flex gap-2">
          <button type="button" disabled={busy} onClick={() => review('approved')} className="flex-1 h-[36px] rounded-[8px] bg-[#007BFF] text-[14px] font-bold text-white hover:bg-[#0064D2] disabled:opacity-50">Approve &amp; publish</button>
          <button type="button" disabled={busy} onClick={() => setAsking(true)} className="flex-1 h-[36px] rounded-[8px] bg-[#e7f2ff] text-[14px] font-bold text-[#007bff] hover:bg-[#d1e6ff] disabled:opacity-50">Request changes</button>
        </div>
      )}
      {reviewable && !asking && banner.category === 'TTD Promo Asset' && (
        // Quicker than a round of "Request changes": fix it yourself, then Approve & publish in the editor
        <button
          type="button"
          disabled={busy}
          onClick={() => navigate(`/banners/ttd-promo-asset/create?edit=${encodeURIComponent(banner.id)}&review=1`)}
          className="h-[36px] rounded-[8px] bg-white border border-[#d8dce8] text-[14px] font-bold text-[#303135] hover:bg-[#f8f9fd] disabled:opacity-50"
        >
          Adjust &amp; approve
        </button>
      )}
      {reviewable && asking && (
        <div className="flex flex-col gap-2">
          {items.length > 0 && (
            <div className="flex flex-col gap-[6px]">
              <p className="text-[12px] text-[#71747d]">Tick each ratio that needs changes and say what to change. Unticked = OK.</p>
              {items.map((i) => {
                const isMarked = i.id in itemNotes;
                return (
                  <div key={i.id} className="flex flex-col gap-[4px]">
                    <label className="flex items-center gap-[8px] text-[13px] font-bold text-[#303135] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isMarked}
                        onChange={(e) => setItemNotes((p) => {
                          const next = { ...p };
                          if (e.target.checked) next[i.id] = ''; else delete next[i.id];
                          return next;
                        })}
                        className="accent-[#007BFF] w-[16px] h-[16px]"
                      />
                      {i.label}
                      {!isMarked && <span className="font-normal text-[#12804a]">OK</span>}
                    </label>
                    {isMarked && (
                      <div className="ml-[24px] flex flex-col gap-[4px]">
                        <div className="flex gap-[6px]">
                          <input
                            autoFocus
                            value={itemNotes[i.id]}
                            onChange={(e) => setItemNotes((p) => ({ ...p, [i.id]: e.target.value }))}
                            placeholder={strokeCount(i.id) ? `Anything to add on ${i.label}? (optional)` : `What to change on ${i.label}?`}
                            className="min-w-0 flex-1 h-[32px] rounded-[8px] border border-[#d8dce8] bg-white px-2 text-[13px] outline-none focus:border-[#007BFF]"
                          />
                          <button
                            type="button"
                            disabled={busy || renderingMark !== null}
                            onClick={() => openMark(i.id)}
                            title="Draw on the banner"
                            className="flex h-[32px] shrink-0 items-center gap-[4px] rounded-[8px] border border-[#d8dce8] bg-white px-2 text-[12px] font-bold text-[#303135] hover:bg-[#f8f9fd] disabled:opacity-50"
                          >
                            {renderingMark === i.id ? <Loader2 className="h-[14px] w-[14px] animate-spin" /> : <PenLine className="h-[14px] w-[14px] text-[#FF3B30]" />}
                            {strokeCount(i.id) ? 'Edit marks' : 'Mark'}
                          </button>
                        </div>
                        {strokeCount(i.id) > 0 && (
                          <p className="text-[11px] text-[#71747d]">
                            Marked {(['en', 'id'] as const).filter((l) => markStrokes[i.id]?.[l]?.length).map((l) => l.toUpperCase()).join(' & ')}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
          <textarea
            autoFocus={items.length === 0}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={items.length ? 'Other notes (optional)' : 'What needs to change? (required)'}
            rows={2}
            className="w-full resize-none rounded-[8px] border border-[#d8dce8] bg-white p-2 text-[13px] outline-none focus:border-[#007BFF]"
          />
          <div className="flex gap-2">
            <button type="button" disabled={busy} onClick={resetForm} className="flex-1 h-[36px] rounded-[8px] bg-white border border-[#d8dce8] text-[14px] font-bold text-[#4D4F56] disabled:opacity-50">Cancel</button>
            <button type="button" disabled={busy || !canSend} onClick={() => review('changes_requested')} className="flex-1 h-[36px] rounded-[8px] bg-[#007BFF] text-[14px] font-bold text-white hover:bg-[#0064D2] disabled:opacity-50">{busy ? 'Sending…' : 'Send'}</button>
          </div>
          <OffscreenBannerRenderer ref={renderer} />
        </div>
      )}
      {marking && markImages[marking] && (
        <MarkupDialog
          title={`Mark ${REVIEW_ITEMS.find((i) => i.id === marking)?.label} · ${banner.name}`}
          images={markImages[marking]!}
          initial={markStrokes[marking]}
          onCancel={() => setMarking(null)}
          onSave={(strokes) => { setMarkStrokes((p) => ({ ...p, [marking]: strokes })); setMarking(null); }}
        />
      )}
    </div>
  );
}


/**
 * Illustrator view of minor changes published without approval: every version since the last review with what
 * changed, the reviewed thumbnail next to the current one, and "Looks good" (mark as reviewed) or "Adjust" (edit it).
 */
function UnreviewedChanges({ banner, onChanged }: { banner: Banner; onChanged?: () => void }) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [reviewedThumb, setReviewedThumb] = useState<string | null>(null);
  const changes = banner.unreviewed_changes || [];
  const reviewed = banner.reviewed_version;

  useEffect(() => {
    // Thumbnail of the reviewed version comes from version history (older versions are kept there)
    setReviewedThumb(null);
    if (!reviewed || reviewed === (banner.version || 1)) return;
    let alive = true;
    BannerService.getHistory(banner.id)
      .then((h) => { const v = h.find((x: any) => x.version === reviewed); if (alive) setReviewedThumb(v?.image_url_en || v?.imageUrl || null); })
      .catch(() => {});
    return () => { alive = false; };
  }, [banner.id, reviewed, banner.version]);

  const looksGood = async () => {
    setBusy(true);
    try {
      await BannerService.ackChanges(banner.id);
      toast.custom((id) => <TiketSnackbar id={id} message={`${banner.name} marked as reviewed`} />);
      onChanged?.();
    } catch (err) {
      toast.custom((id) => <TiketSnackbar id={id} message={err instanceof Error ? err.message : 'Failed to mark as reviewed'} variant="error" />);
    } finally {
      setBusy(false);
    }
  };

  const from = reviewed ?? changes[0]?.version - 1;
  return (
    <div className="flex flex-col gap-[8px] w-full rounded-[8px] border border-[#e8eaee] bg-[#f8f9fd] p-[12px]">
      <div className="flex items-center justify-between gap-2">
        <h4 className="font-bold leading-[22px] text-[#71747d] text-[16px]">Changes since your review</h4>
        <span className="inline-flex shrink-0 rounded-[6px] px-[8px] py-[2px] text-[12px] font-bold bg-[#e7f2ff] text-[#007BFF]">
          {from ? `v${from} → v${banner.version || 1}` : `v${banner.version || 1}`}
        </span>
      </div>
      {reviewedThumb && (
        <div className="grid grid-cols-2 gap-[8px]">
          <figure className="flex flex-col gap-[4px]">
            <img src={reviewedThumb} alt="Reviewed version" className="w-full rounded-[6px] border border-[#e8eaee] bg-white object-contain" />
            <figcaption className="text-[11px] text-[#71747d]">Reviewed (v{reviewed})</figcaption>
          </figure>
          <figure className="flex flex-col gap-[4px]">
            <img src={(banner as any).imageUrl || (banner as any).image_url_en} alt="Current version" className="w-full rounded-[6px] border border-[#e8eaee] bg-white object-contain" />
            <figcaption className="text-[11px] text-[#71747d]">Now (v{banner.version || 1})</figcaption>
          </figure>
        </div>
      )}
      <ol className="flex flex-col gap-[8px]">
        {changes.map((entry) => (
          <li key={`${entry.version}-${entry.at}`} className="text-[13px] leading-[18px] text-[#303135]">
            <p><b>v{entry.version}</b> · {entry.byName} · <span className="text-[#71747d]">{new Date(entry.at).toLocaleString()}</span></p>
            <ul className="mt-[2px] flex flex-col gap-[2px] text-[12px] text-[#4D4F56]">
              {entry.changes.map((line, i) => <li key={i}>{line}</li>)}
            </ul>
          </li>
        ))}
      </ol>
      <div className="flex gap-2">
        <button type="button" disabled={busy} onClick={looksGood} className="flex-1 h-[36px] rounded-[8px] bg-[#007BFF] text-[14px] font-bold text-white hover:bg-[#0064D2] disabled:opacity-50">Looks good</button>
        <button
          type="button"
          disabled={busy}
          // Plain edit: an illustrator publishing it makes that the reviewed version
          onClick={() => navigate(`/banners/ttd-promo-asset/create?edit=${encodeURIComponent(banner.id)}`)}
          className="flex-1 h-[36px] rounded-[8px] bg-[#e7f2ff] text-[14px] font-bold text-[#007bff] hover:bg-[#d1e6ff] disabled:opacity-50"
        >
          Adjust
        </button>
      </div>
    </div>
  );
}

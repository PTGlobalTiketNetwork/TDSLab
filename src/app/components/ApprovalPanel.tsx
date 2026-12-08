import { useState } from 'react';
import { toast } from 'sonner';
import type { Banner } from '../../types/banner';
import { BannerService } from '../../services/bannerService';
import { useAccess } from '../../context/AccessContext';
import { canReview, isIllustratorFor, requiresApproval } from '../../utils/approvalPolicy';
import { TiketSnackbar } from './ui/TiketSnackbar';

const STATUS_STYLE: Record<string, { label: string; className: string }> = {
  ready_for_approval: { label: 'Ready for approval', className: 'bg-[#fff4e0] text-[#b25e00]' },
  approved: { label: 'Approved', className: 'bg-[#e6f7ed] text-[#12804a]' },
};

/** Small pill for the two approval statuses; renders nothing for any other status. */
export function ApprovalStatusBadge({ status }: { status: Banner['status'] }) {
  const style = STATUS_STYLE[status];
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
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const enabled = Boolean(banner.category && approvalSettings[banner.category]?.enabled);
  const status = banner.status;
  const approval = banner.approval;
  const showsState = status === 'ready_for_approval' || status === 'approved';
  const lastChangesRequest = status === 'draft' && approval?.decision === 'changes_requested' ? approval : null;
  if (!enabled && !showsState) return null;
  if (!showsState && !lastChangesRequest) return null;

  const reviewable = canReview(banner, actor, approvalSettings);

  const review = async (decision: 'approved' | 'changes_requested') => {
    if (decision === 'changes_requested' && !note.trim()) return;
    setBusy(true);
    try {
      await BannerService.reviewBanner(banner.id, decision, note.trim() || undefined);
      toast.custom((id) => <TiketSnackbar id={id} message={decision === 'approved' ? `"${banner.name}" approved` : `Changes requested on "${banner.name}"`} />);
      setAsking(false);
      setNote('');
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
        <p className="text-[13px] leading-[18px] text-[#303135]">Approved by <b>{approval.reviewedByName}</b></p>
      )}
      {lastChangesRequest && (
        <div className="text-[13px] leading-[18px] text-[#303135]">
          <p><b>{lastChangesRequest.reviewedByName}</b> requested changes:</p>
          <p className="mt-1 text-[#71747d]">“{lastChangesRequest.note}”</p>
        </div>
      )}
      {status === 'ready_for_approval' && !reviewable && !isIllustratorFor(actor, banner.category) && requiresApproval(banner.category, actor, approvalSettings) && (
        <p className="text-[12px] text-[#71747d]">Waiting for an illustrator to review. You can publish and download once it is approved.</p>
      )}
      {reviewable && !asking && (
        <div className="flex gap-2">
          <button type="button" disabled={busy} onClick={() => review('approved')} className="flex-1 h-[36px] rounded-[8px] bg-[#007BFF] text-[14px] font-bold text-white hover:bg-[#0064D2] disabled:opacity-50">Approve</button>
          <button type="button" disabled={busy} onClick={() => setAsking(true)} className="flex-1 h-[36px] rounded-[8px] bg-[#e7f2ff] text-[14px] font-bold text-[#007bff] hover:bg-[#d1e6ff] disabled:opacity-50">Request changes</button>
        </div>
      )}
      {reviewable && asking && (
        <div className="flex flex-col gap-2">
          <textarea
            autoFocus
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="What needs to change? (required)"
            rows={3}
            className="w-full resize-none rounded-[8px] border border-[#d8dce8] bg-white p-2 text-[13px] outline-none focus:border-[#007BFF]"
          />
          <div className="flex gap-2">
            <button type="button" disabled={busy} onClick={() => { setAsking(false); setNote(''); }} className="flex-1 h-[36px] rounded-[8px] bg-white border border-[#d8dce8] text-[14px] font-bold text-[#4D4F56] disabled:opacity-50">Cancel</button>
            <button type="button" disabled={busy || !note.trim()} onClick={() => review('changes_requested')} className="flex-1 h-[36px] rounded-[8px] bg-[#007BFF] text-[14px] font-bold text-white hover:bg-[#0064D2] disabled:opacity-50">Send</button>
          </div>
        </div>
      )}
    </div>
  );
}

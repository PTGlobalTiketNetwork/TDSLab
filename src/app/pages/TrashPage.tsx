import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Loader2, RotateCcw, Trash2, X } from 'lucide-react';
import { BannerService, type TrashedBanner } from '../../services/bannerService';
import { useAccess } from '../../context/AccessContext';
import { TiketSnackbar } from '../components/ui/TiketSnackbar';
import { getBannerCategory } from '../components/CategoryBadge';
import { itemNoun } from '../utils/itemNoun';

const daysLeft = (purgeAt: string) => Math.max(0, Math.ceil((new Date(purgeAt).getTime() - Date.now()) / 86_400_000));
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

// Deleted banners and projects. Kept for 30 days, then the server purges them.
// Members see what they created; admins see everyone's.
export function TrashPage({ searchQuery = '', onDataChange }: { searchQuery?: string; onDataChange?: () => void }) {
  const { isAdmin, devModeActive } = useAccess();
  const [items, setItems] = useState<TrashedBanner[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<TrashedBanner | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      setItems(await BannerService.listTrash());
    } catch (e) {
      console.error(e);
      toast.custom((id) => <TiketSnackbar id={id} message="Failed to load Trash" variant="error" />);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { void load(); }, [devModeActive]);

  const visible = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return q ? items.filter((i) => (i.name || '').toLowerCase().includes(q)) : items;
  }, [items, searchQuery]);

  const restore = async (item: TrashedBanner) => {
    setBusyId(item.id);
    try {
      await BannerService.restoreFromTrash(item.id);
      setItems((p) => p.filter((i) => i.id !== item.id));
      onDataChange?.();
      toast.custom((id) => <TiketSnackbar id={id} message={`"${item.name}" restored`} />);
    } catch (e: any) {
      toast.custom((id) => <TiketSnackbar id={id} message={e?.message || 'Failed to restore'} variant="error" />);
    } finally {
      setBusyId(null);
    }
  };

  const deleteForever = async (item: TrashedBanner) => {
    setBusyId(item.id);
    try {
      await BannerService.deleteForever(item.id);
      setItems((p) => p.filter((i) => i.id !== item.id));
      setConfirm(null);
      toast.custom((id) => <TiketSnackbar id={id} message={`"${item.name}" deleted for good`} />);
    } catch (e: any) {
      toast.custom((id) => <TiketSnackbar id={id} message={e?.message || 'Failed to delete'} variant="error" />);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="p-[32px]">
      <div className="mb-[24px]">
        <p className="text-[14px] text-[#4D4F56]">
          Deleted banners and projects stay here for 30 days, then they are deleted for good.
          {isAdmin ? ' As an admin you see everyone’s deleted items.' : ' You see the items you created.'}
        </p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-[80px] text-[#71747d]"><Loader2 className="animate-spin size-6" /></div>
      ) : visible.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-[80px] text-center">
          <Trash2 className="size-10 text-[#B0B3B8] mb-3" />
          <p className="text-[16px] font-bold text-[#303135]">Trash is empty</p>
          <p className="text-[14px] text-[#71747d] mt-1">{searchQuery ? 'No deleted item matches your search.' : 'Nothing has been deleted in the last 30 days.'}</p>
        </div>
      ) : (
        <div className="bg-white rounded-[12px] border border-[#e8eaee] overflow-hidden">
          <table className="w-full text-left">
            <thead>
              <tr className="text-[12px] text-[#71747d] border-b border-[#e8eaee]">
                <th className="font-medium px-[16px] py-[12px]">Name</th>
                <th className="font-medium px-[16px] py-[12px]">Category</th>
                <th className="font-medium px-[16px] py-[12px]">Creator</th>
                <th className="font-medium px-[16px] py-[12px]">Deleted</th>
                <th className="font-medium px-[16px] py-[12px]">Deleted for good in</th>
                <th className="px-[16px] py-[12px]" />
              </tr>
            </thead>
            <tbody>
              {visible.map((item) => (
                <tr key={item.id} className="border-b border-[#f0f1f5] last:border-0 text-[14px] text-[#303135]">
                  <td className="px-[16px] py-[12px]">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-[96px] h-[48px] rounded-[6px] bg-[#f0f1f5] overflow-hidden shrink-0">
                        {item.thumbnail && <img src={item.thumbnail} alt="" className="w-full h-full object-cover" />}
                      </div>
                      <span className="font-bold truncate">{item.name}</span>
                    </div>
                  </td>
                  <td className="px-[16px] py-[12px] text-[#4D4F56]">{getBannerCategory(item)}</td>
                  <td className="px-[16px] py-[12px] text-[#4D4F56]">{item.creatorName || '-'}</td>
                  <td className="px-[16px] py-[12px] text-[#4D4F56]">
                    {item.deletedAt ? fmtDate(item.deletedAt) : '-'}
                    {item.deletedByName && <span className="block text-[12px] text-[#71747d]">by {item.deletedByName}</span>}
                  </td>
                  <td className="px-[16px] py-[12px] text-[#4D4F56]">{item.purgeAt ? `${daysLeft(item.purgeAt)} days` : '-'}</td>
                  <td className="px-[16px] py-[12px]">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => restore(item)}
                        disabled={busyId === item.id}
                        className="h-[32px] px-[12px] flex items-center gap-2 rounded-[8px] text-[13px] font-bold text-[#007BFF] bg-[#e7f2ff] hover:bg-[#d4e8ff] disabled:opacity-50"
                      >
                        {busyId === item.id ? <Loader2 className="animate-spin size-4" /> : <RotateCcw className="size-4" />}
                        Restore
                      </button>
                      <button
                        onClick={() => setConfirm(item)}
                        disabled={busyId === item.id}
                        className="h-[32px] px-[12px] flex items-center gap-2 rounded-[8px] text-[13px] font-bold text-[#F15C59] bg-[#FFDFDF] hover:bg-[#FC9999] disabled:opacity-50"
                      >
                        <Trash2 className="size-4" />
                        Delete forever
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {confirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-[12px] w-[480px] shadow-2xl">
            <div className="flex items-center justify-between p-[24px] border-b border-[#e8eaee]">
              <h3 className="text-[20px] font-bold text-[#303135]">Delete forever</h3>
              <button onClick={() => setConfirm(null)} disabled={!!busyId} className="text-[#71747d] hover:text-[#303135]"><X size={24} /></button>
            </div>
            <div className="p-[24px]">
              <p className="text-[14px] text-[#4D4F56]">
                Delete this {itemNoun([confirm], 1)} for good? <span className="font-bold text-[#303135]">{confirm.name}</span> and its version history will be removed.
              </p>
              <p className="text-[14px] text-[#dc2626] mt-4">This action cannot be undone.</p>
            </div>
            <div className="flex items-center justify-end gap-3 p-[24px] border-t border-[#e8eaee]">
              <button
                onClick={() => deleteForever(confirm)}
                disabled={!!busyId}
                className="h-[40px] px-[24px] bg-[#FFDFDF] text-[#F15C59] text-[14px] font-bold rounded-[8px] hover:bg-[#FC9999] disabled:opacity-50 flex items-center gap-2"
              >
                {busyId && <Loader2 className="animate-spin w-4 h-4" />}
                Delete forever
              </button>
              <button onClick={() => setConfirm(null)} disabled={!!busyId} className="h-[40px] px-[24px] bg-[#007BFF] text-white text-[14px] font-bold rounded-[8px] hover:bg-[#0064D2] disabled:opacity-50">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { supabase } from '../../utils/supabase/client';
import { NotificationService, type AppNotification } from '../../services/notificationService';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';

const POLL_MS = 30_000;

function describe(n: AppNotification) {
  switch (n.type) {
    case 'approval_requested': return `${n.actorName} submitted "${n.bannerName}" for approval`;
    case 'approved': return `${n.actorName} approved "${n.bannerName}"`;
    case 'changes_requested': return `${n.actorName} requested changes on "${n.bannerName}"`;
    default: return n.bannerName;
  }
}

function timeAgo(iso: string) {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

// Always rendered. No notifications = empty dropdown and no badge.
export function NotificationBell({ isCollapsed = false }: { isCollapsed?: boolean }) {
  const navigate = useNavigate();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [open, setOpen] = useState(false);
  const unread = items.filter((n) => !n.read).length;

  const load = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) return;
    try { setItems(await NotificationService.list(session.access_token)); } catch { /* transient: keep the last list */ }
  }, []);

  useEffect(() => {
    load();
    const timer = window.setInterval(load, POLL_MS);
    return () => window.clearInterval(timer);
  }, [load]);

  useEffect(() => { if (open) load(); }, [open, load]);

  const openItem = async (n: AppNotification) => {
    setOpen(false);
    setItems((prev) => prev.map((x) => (x.key === n.key ? { ...x, read: true } : x)));
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.access_token && !n.read) NotificationService.markRead(session.access_token, n.key).catch(() => {});
    // Assets waiting for review / approved / sent back all live in Drafts; ?highlight selects the asset and opens its Inspector
    navigate(`/banners/drafts?highlight=${encodeURIComponent(n.bannerId)}`);
  };

  const markAll = async () => {
    setItems((prev) => prev.map((x) => ({ ...x, read: true })));
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.access_token) NotificationService.markAllRead(session.access_token).catch(() => {});
  };

  // Same structure and spacing as the other sidebar menu items (e.g. Settings): 20px icon + 14px label.
  // Same markup as the other menu items (grid + 10px vertical padding + 40px indicator slot), so it is exactly 40px tall.
  // Divider lines sit above and below it (separate 1px elements); User Info (later in the DOM, white background) must not overlap them.
  return (
    <div className="shrink-0 bg-white flex flex-col items-start w-full z-10">
      <div className="h-px w-full bg-[#d8dce8]" />
      <Popover open={open} onOpenChange={setOpen}>
        <div className="grid-cols-[max-content] grid-rows-[max-content] inline-grid leading-[0] place-items-start w-full">
          <div className={`[grid-area:1_/_1] bg-transparent flex flex-col items-start overflow-clip py-[10px] ${
            isCollapsed ? 'ml-[30px] pl-0 pr-0' : 'ml-[28px] pl-0 pr-[8px] w-[240px]'
          }`}>
            <PopoverTrigger asChild>
              <button
                type="button"
                aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
                className={`flex gap-[8px] items-start w-full cursor-pointer transition-colors ${
                  isCollapsed ? 'hover:bg-gray-100 rounded-lg p-1' : ''
                }`}
              >
                <div className="relative size-[20px] shrink-0">
                  <Bell size={20} color={open ? '#007BFF' : '#4D4F56'} fill={open ? '#007BFF' : '#4D4F56'} />
                  {isCollapsed && unread > 0 && <span className="absolute -right-[2px] -top-[2px] size-[8px] rounded-full bg-[#ef4444]" />}
                </div>
                {!isCollapsed && (
                  <>
                    <p className={`${open ? 'font-bold text-[#007BFF]' : 'font-normal text-[#303135]'} leading-[20px] text-[14px] w-[176px] text-left`}>
                      Notifications
                    </p>
                    {unread > 0 && (
                      <span className="flex min-w-[20px] h-[20px] items-center justify-center rounded-full bg-[#ef4444] px-[6px] text-[11px] font-bold leading-none text-white">
                        {unread > 9 ? '9+' : unread}
                      </span>
                    )}
                  </>
                )}
              </button>
            </PopoverTrigger>
          </div>
          {/* Indicator slot (kept transparent) so the row is 40px tall like the menu items */}
          <div className="[grid-area:1_/_1] bg-transparent h-[40px] ml-0 mt-0 w-[4px]" />
        </div>
        <PopoverContent side={isCollapsed ? 'right' : 'top'} align="start" className="w-[320px] p-0 overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#e8eaee] px-4 py-3">
            <span className="text-[14px] font-bold text-[#303135]">Notifications</span>
            {unread > 0 && <button type="button" onClick={markAll} className="text-[12px] font-bold text-[#007BFF] hover:underline">Mark all as read</button>}
          </div>
          {items.length === 0 ? (
            <p className="px-4 py-8 text-center text-[13px] text-[#71747d]">No notifications yet</p>
          ) : (
            <ul className="max-h-[360px] overflow-y-auto divide-y divide-[#e8eaee]">
              {items.map((n) => (
                <li key={n.key}>
                  <button type="button" onClick={() => openItem(n)} className={`w-full px-4 py-3 text-left hover:bg-gray-50 ${n.read ? '' : 'bg-[#f2f8ff]'}`}>
                    <p className="text-[13px] leading-[18px] text-[#303135]">{describe(n)}</p>
                    {n.note && <p className="mt-1 text-[12px] leading-[16px] text-[#71747d]">“{n.note}”</p>}
                    <p className="mt-1 text-[11px] text-[#9a9da6]">{timeAgo(n.createdAt)}</p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </PopoverContent>
      </Popover>
      <div className="h-px w-full bg-[#d8dce8]" />
    </div>
  );
}

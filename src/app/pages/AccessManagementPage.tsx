import { useEffect, useMemo, useState } from 'react';
import { ShieldCheck, UserPlus, History, Users, X } from 'lucide-react';
import { supabase } from '../../utils/supabase/client';
import { AccessService } from '../../services/accessService';
import { useAccess } from '../../context/AccessContext';
import { Switch } from '../components/ui/switch';
import { TiketPagination } from '../components/ui/TiketPagination';
import { APPROVAL_CATEGORIES } from '../../utils/approvalPolicy';
import { TiketSelect, type TiketSelectOption } from '../components/ui/TiketSelect';
import { TiketButton } from '../components/ui/TiketButton';
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '../components/ui/alert-dialog';

const BOOTSTRAP_ADMIN_EMAIL = 'ryan.setiawan@tiket.com';

const ROLE_OPTIONS: TiketSelectOption[] = [
  {
    id: 'member',
    label: 'Member',
    renderSelected: 'Member - Design',
    render: (
      <span className="flex flex-col gap-[2px]">
        <span className="text-[14px] leading-[1.43] text-[#303135]">Member</span>
        <span className="text-[12px] leading-[1.34] text-[#71747d]">Design</span>
      </span>
    ),
  },
  {
    id: 'admin',
    label: 'Admin',
    renderSelected: 'Admin — includes Settings management',
    render: (
      <span className="flex flex-col gap-[2px]">
        <span className="text-[14px] leading-[1.43] text-[#303135]">Admin</span>
        <span className="text-[12px] leading-[1.34] text-[#71747d]">Includes Settings management</span>
      </span>
    ),
  },
];

// Turns a raw audit event into a sentence a person would write. `nameOf` maps an email to a display name when we know one.
function describeEvent(e: any, nameOf: (email?: string) => string): string {
  const actor = e.actorEmail ? nameOf(e.actorEmail) : 'Someone';
  const target = e.targetEmail ? nameOf(e.targetEmail) : 'an account';
  const self = e.actorEmail && e.actorEmail === e.targetEmail;
  const them = self ? 'themselves' : target;
  const onOff = (on: boolean) => (on ? 'on' : 'off');
  const list = (items: string[]) => items.join(', ');
  switch (e.action) {
    case 'bootstrap_admin':
      return `${target} was set up as the main admin`;
    case 'added':
      return `${actor} gave ${them} ${e.role === 'admin' ? 'admin' : 'member'} access`;
    case 'revoke_member':
      return `${actor} removed ${them}'s access`;
    case 'approval_setting_changed': {
      let changes: { category: string; enabled: boolean }[] = Array.isArray(e.changes) ? e.changes : [];
      if (changes.length === 0) {
        // Older entries only stored the new settings as JSON in targetEmail
        try { changes = Object.entries(JSON.parse(e.targetEmail)).map(([category, v]: any) => ({ category, enabled: !!v?.enabled })); } catch { /* ignore */ }
      }
      if (changes.length === 0) return `${actor} changed the approval settings`;
      return `${actor} turned ${list(changes.map(c => `${onOff(c.enabled)} illustrator approval for ${c.category}`))}`;
    }
    case 'menu_visibility_changed':
      return `${actor} changed the menu settings`;
    case 'dev_mode_changed': {
      if (e.enabled !== e.previousEnabled) return `${actor} turned dev mode ${e.enabled ? 'on' : 'off'}`;
      return `${actor} changed who is in dev mode`;
    }
    case 'updated': {
      const before: string[] = e.previousIllustratorCategories || [];
      const after: string[] = e.illustratorCategories || [];
      const added = after.filter(c => !before.includes(c));
      const removed = before.filter(c => !after.includes(c));
      if (added.length) return `${actor} made ${them} an illustrator for ${list(added)}`;
      if (removed.length) return `${actor} removed ${them} as illustrator for ${list(removed)}`;
      if (e.previousRole && e.role && e.previousRole !== e.role) return `${actor} changed ${self ? 'their own' : `${target}'s`} role from ${e.previousRole} to ${e.role}`;
      return `${actor} updated ${self ? 'their own access' : `${target}'s access`}`;
    }
    default:
      return `${actor} ${String(e.action || 'made a change').replace(/_/g, ' ')}${e.targetEmail ? ` (${target})` : ''}`;
  }
}

export function AccessManagementPage() {
  const [members, setMembers] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [role, setRole] = useState<'member' | 'admin'>('member');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [currentUserId, setCurrentUserId] = useState('');
  const [revokeTarget, setRevokeTarget] = useState<any>(null);
  const [isRevoking, setIsRevoking] = useState(false);
  const { approvalSettings, refresh: refreshAccess } = useAccess();
  const [busyCategory, setBusyCategory] = useState<string | null>(null);
  const HISTORY_PAGE_SIZE = 15;
  const [historyPage, setHistoryPage] = useState(1);

  const toggleApproval = async (category: string, enabled: boolean) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;
    setBusyCategory(category);
    setError('');
    try {
      await AccessService.setApprovalSettings(session.access_token, { [category]: { enabled } });
      await Promise.all([refreshAccess(), load()]);
    } catch (err: any) {
      console.error('Failed to update approval setting:', err);
      setError(err.message || 'Could not update the approval setting');
    } finally {
      setBusyCategory(null);
    }
  };

  // Illustrators are per category: change one member's list of reviewed categories.
  const setIllustratorCategory = async (m: any, category: string, on: boolean) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;
    const current: string[] = m.illustratorCategories || [];
    const next = on ? [...new Set([...current, category])] : current.filter(c => c !== category);
    setBusyCategory(category);
    setError('');
    try {
      await AccessService.addMember(session.access_token, m.userId, m.role, next);
      await Promise.all([refreshAccess(), load()]);
    } catch (err: any) {
      console.error('Failed to update illustrators:', err);
      setError(err.message || 'Could not update illustrators');
    } finally {
      setBusyCategory(null);
    }
  };

  const load = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;
    setCurrentUserId(session.user.id);
    try {
      const [m, a, e] = await Promise.all([
        AccessService.getMembers(session.access_token),
        AccessService.getAccounts(session.access_token),
        AccessService.getAudit(session.access_token),
      ]);
      setMembers(m); setAccounts(a); setEvents(e);
    } catch (err: any) {
      console.error('Failed to load access management data:', err);
      setError(err.message || 'Could not load access data');
    }
  };

  useEffect(() => { load(); }, []);

  // Prefer a person's name over their email in the history; fall back to the email when we don't know them
  const nameOf = (email?: string) => {
    const known = [...members, ...accounts].find(x => x.email === email);
    return known?.displayName || email || 'Someone';
  };

  // Dev mode changes are not access changes (and carry no names), so they stay out of this list; the server still records them.
  const accessEvents = useMemo(() => events.filter(e => e.action !== 'dev_mode_changed'), [events]);
  const historyPages = Math.max(1, Math.ceil(accessEvents.length / HISTORY_PAGE_SIZE));
  const currentHistoryPage = Math.min(historyPage, historyPages);
  const pagedEvents = accessEvents.slice((currentHistoryPage - 1) * HISTORY_PAGE_SIZE, currentHistoryPage * HISTORY_PAGE_SIZE);

  const candidates = useMemo(
    () => accounts.filter(a => !members.some(m => m.userId === a.userId && m.active)),
    [accounts, members],
  );

  // Label carries both name and email so the dropdown's search matches either one.
  const accountOptions: TiketSelectOption[] = useMemo(() => candidates.map(a => ({
    id: a.userId,
    label: `${a.displayName || a.email} ${a.email}`,
    renderSelected: `${a.displayName || a.email} · ${a.email}`,
    render: (
      <span className="flex flex-col gap-[2px]">
        <span className="text-[14px] leading-[1.43] text-[#303135]">{a.displayName || a.email}</span>
        <span className="text-[12px] leading-[1.34] text-[#71747d]">{a.email}</span>
      </span>
    ),
  })), [candidates]);

  const add = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session || !selectedId) return;
    setIsSaving(true);
    setError('');
    try {
      await AccessService.addMember(session.access_token, selectedId, role);
      setSelectedId('');
      await load();
    } catch (err: any) {
      console.error('Failed to grant access:', err);
      setError(err.message || 'Could not grant access');
    } finally {
      setIsSaving(false);
    }
  };

  const revoke = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session || !revokeTarget) return;
    setIsRevoking(true);
    setError('');
    try {
      await AccessService.revokeMember(session.access_token, revokeTarget.userId);
      setRevokeTarget(null);
      await load();
    } catch (err: any) {
      console.error('Failed to revoke access:', err);
      setRevokeTarget(null);
      setError(err.message || 'Could not revoke access');
    } finally {
      setIsRevoking(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl p-8 text-[#303135]">
      <div className="mb-8 flex items-start justify-between">
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-[#007BFF]">Settings / Access management</p>
          <h1 className="text-3xl font-bold">Whitelist control</h1>
          <p className="mt-2 text-[#71747d]">Manage approved AI and Tools access. All changes are recorded.</p>
        </div>
        <ShieldCheck className="size-10 text-[#007BFF]" />
      </div>

      {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
        <section className="rounded-xl border border-[#d8dce8] bg-white p-6">
          <div className="mb-5 flex items-center gap-2">
            <UserPlus className="size-5 text-[#007BFF]" />
            <h2 className="text-lg font-bold">Add existing account</h2>
          </div>

          <label className="mb-2 block text-sm font-medium">Account</label>
          <div className="mb-4">
            <TiketSelect
              options={accountOptions}
              value={selectedId}
              onChange={setSelectedId}
              placeholder="Select an existing account"
              showSearch
            />
          </div>

          <label className="mb-2 block text-sm font-medium">Access role</label>
          <div className="mb-5">
            <TiketSelect
              options={ROLE_OPTIONS}
              value={role}
              onChange={value => setRole(value as 'member' | 'admin')}
              placeholder="Select access role"
              showSearch={false}
            />
          </div>

          <TiketButton
            className="w-full"
            disabled={!selectedId}
            isLoading={isSaving}
            onClick={add}
          >
            Grant access
          </TiketButton>
        </section>

        <section className="rounded-xl border border-[#d8dce8] bg-white">
          <div className="flex items-center justify-between border-b border-[#e9ebef] px-6 py-5">
            <div className="flex items-center gap-2">
              <Users className="size-5 text-[#007BFF]" />
              <h2 className="text-lg font-bold">Whitelisted accounts</h2>
            </div>
            <span className="text-sm text-[#71747d]">{members.filter(m => m.active).length} active</span>
          </div>
          <div className="divide-y divide-[#e9ebef]">
            {members.filter(m => m.active).map(m => (
              <div key={m.userId} className="flex items-center justify-between gap-3 px-6 py-4">
                <div>
                  <p className="font-semibold">{m.displayName || m.email}</p>
                  <p className="text-sm text-[#71747d]">{m.email}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`rounded-full px-3 py-1 text-xs font-bold ${m.role === 'admin' ? 'bg-blue-50 text-[#0064D2]' : 'bg-slate-100 text-slate-600'}`}>{m.role}</span>
                  {m.email?.toLowerCase() !== BOOTSTRAP_ADMIN_EMAIL && m.userId !== currentUserId && (
                    <TiketButton variant="tertiary" onClick={() => setRevokeTarget(m)}>Revoke access</TiketButton>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* General "Illustrator approval" section: one row per approvable category.
          To put another feature behind approval, add it to APPROVAL_CATEGORIES (src/utils/approvalPolicy.ts + the server list). */}
      <section className="mt-6 rounded-xl border border-[#d8dce8] bg-white">
        <div className="border-b border-[#e9ebef] px-6 py-5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="size-5 text-[#007BFF]" />
            <h2 className="text-lg font-bold">Illustrator approval</h2>
          </div>
          <p className="mt-1 text-sm text-[#71747d]">Members need an illustrator's approval before publishing or downloading.</p>
        </div>
        <div className="divide-y divide-[#e9ebef]">
          {APPROVAL_CATEGORIES.map(category => {
            const enabled = Boolean(approvalSettings[category]?.enabled);
            const active = members.filter(m => m.active);
            const illustrators = active.filter(m => (m.illustratorCategories || []).includes(category));
            const addable: TiketSelectOption[] = active
              .filter(m => !(m.illustratorCategories || []).includes(category))
              .map(m => ({
                id: m.userId,
                label: `${m.displayName || m.email} ${m.email}`,
                renderSelected: `${m.displayName || m.email} · ${m.email}`,
                render: (
                  <span className="flex flex-col gap-[2px]">
                    <span className="text-[14px] leading-[1.43] text-[#303135]">{m.displayName || m.email}</span>
                    <span className="text-[12px] leading-[1.34] text-[#71747d]">{m.email}</span>
                  </span>
                ),
              }));
            return (
              <div key={category} className="px-6 py-5">
                <div className="flex items-center justify-between gap-4">
                  <h3 className="font-semibold">{category}</h3>
                  <Switch checked={enabled} disabled={busyCategory === category} onCheckedChange={value => toggleApproval(category, value)} />
                </div>
                <p className="mb-2 mt-4 text-sm text-[#71747d]">Illustrators</p>
                <div className="mb-3 flex flex-wrap gap-2">
                  {illustrators.length === 0 && <span className="text-sm text-[#71747d]">No illustrator yet. Nobody can approve {category} until you add one.</span>}
                  {illustrators.map(m => (
                    <span key={m.userId} title={m.email} className="inline-flex items-center gap-2 rounded-full bg-blue-50 py-1 pl-3 pr-2 text-sm font-semibold text-[#0064D2]">
                      {m.displayName || m.email}
                      <button
                        type="button"
                        aria-label={`Remove ${m.displayName || m.email} as illustrator`}
                        disabled={busyCategory === category}
                        onClick={() => setIllustratorCategory(m, category, false)}
                        className="rounded-full p-[2px] hover:bg-blue-100 disabled:opacity-50"
                      >
                        <X className="size-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="max-w-sm">
                  <TiketSelect
                    options={addable}
                    value=""
                    onChange={userId => { const m = active.find(x => x.userId === userId); if (m) setIllustratorCategory(m, category, true); }}
                    placeholder="Add illustrator"
                    showSearch
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="mt-6 rounded-xl border border-[#d8dce8] bg-white">
        <div className="flex items-center gap-2 border-b border-[#e9ebef] px-6 py-5">
          <History className="size-5 text-[#007BFF]" />
          <h2 className="text-lg font-bold">Access history</h2>
        </div>
        <div className="divide-y divide-[#e9ebef]">
          {pagedEvents.map((e, i) => (
            <div key={i} className="flex items-baseline justify-between gap-4 px-6 py-3 text-sm">
              <span>{describeEvent(e, nameOf)}</span>
              <span className="shrink-0 text-[#71747d]">{new Date(e.timestamp).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</span>
            </div>
          ))}
        </div>
        {historyPages > 1 && (
          <div className="border-t border-[#e9ebef] px-6 py-3">
            <TiketPagination
              currentPage={currentHistoryPage}
              totalPages={historyPages}
              onPageChange={setHistoryPage}
              totalItems={accessEvents.length}
              itemsPerPage={HISTORY_PAGE_SIZE}
            />
          </div>
        )}
      </section>

      <AlertDialog open={!!revokeTarget} onOpenChange={open => { if (!open && !isRevoking) setRevokeTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revoke access?</AlertDialogTitle>
            <AlertDialogDescription>
              {revokeTarget?.displayName || revokeTarget?.email} ({revokeTarget?.email}) will lose {revokeTarget?.role} access. You can grant it again later.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <TiketButton variant="secondary" disabled={isRevoking} onClick={() => setRevokeTarget(null)}>Cancel</TiketButton>
            <TiketButton variant="alert" isLoading={isRevoking} onClick={revoke}>Revoke access</TiketButton>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

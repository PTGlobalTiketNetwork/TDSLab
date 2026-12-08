import { useEffect, useMemo, useState } from 'react';
import { FlaskConical, X } from 'lucide-react';
import { supabase } from '../../utils/supabase/client';
import { AccessService } from '../../services/accessService';
import { useAccess } from '../../context/AccessContext';
import { Switch } from '../components/ui/switch';
import { TiketSelect, type TiketSelectOption } from '../components/ui/TiketSelect';

// Admin-only. While Dev mode is on, whatever the listed people CREATE is tagged as test data (server-side):
// it is not counted in Analytics and is hidden from everyone who is not in dev mode.
export function DevModePage() {
  const { refresh: refreshAccess } = useAccess();
  // Every existing account, not only whitelisted members: a regular (non-whitelisted) account can be in dev mode too
  const [accounts, setAccounts] = useState<any[]>([]);
  const [members, setMembers] = useState<any[]>([]);
  const [devMode, setDevModeState] = useState<{ enabled: boolean; userIds: string[] }>({ enabled: false, userIds: [] });
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;
    try {
      const [a, m, d] = await Promise.all([
        AccessService.getAccounts(session.access_token),
        AccessService.getMembers(session.access_token),
        AccessService.getDevMode(session.access_token),
      ]);
      setAccounts(a);
      setMembers(m);
      setDevModeState({ enabled: Boolean(d.enabled), userIds: d.userIds || [] });
    } catch (err: any) {
      console.error('Failed to load dev mode:', err);
      setError(err.message || 'Could not load dev mode');
    }
  };
  useEffect(() => { load(); }, []);

  const save = async (changes: { enabled?: boolean; userIds?: string[] }) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;
    setIsSaving(true);
    setError('');
    try {
      const next = await AccessService.setDevMode(session.access_token, changes);
      setDevModeState({ enabled: Boolean(next.enabled), userIds: next.userIds || [] });
      await refreshAccess();
    } catch (err: any) {
      console.error('Failed to update dev mode:', err);
      setError(err.message || 'Could not update dev mode');
    } finally {
      setIsSaving(false);
    }
  };

  // Admins are accounts with an active admin role; everyone else (members and non-whitelisted accounts) is a user
  const adminIds = useMemo(() => new Set(members.filter(m => m.active && m.role === 'admin').map(m => m.userId)), [members]);
  const nameOf = (a: any) => a.displayName || a.email;

  const addable: TiketSelectOption[] = useMemo(() => accounts
    .filter(a => !devMode.userIds.includes(a.userId))
    .sort((x, y) => Number(adminIds.has(y.userId)) - Number(adminIds.has(x.userId)) || nameOf(x).localeCompare(nameOf(y)))
    .map(a => ({
      id: a.userId,
      label: `${nameOf(a)} ${a.email} ${adminIds.has(a.userId) ? 'admin' : 'user'}`,
      renderSelected: `${nameOf(a)} · ${a.email}`,
      render: (
        <span className="flex flex-col gap-[2px]">
          <span className="text-[14px] leading-[1.43] text-[#303135]">{nameOf(a)} <span className="ml-1 text-[11px] font-bold uppercase text-[#71747d]">{adminIds.has(a.userId) ? 'Admin' : 'User'}</span></span>
          <span className="text-[12px] leading-[1.34] text-[#71747d]">{a.email}</span>
        </span>
      ),
    })), [accounts, devMode.userIds, adminIds]);

  // Chips for one group of the people already in dev mode
  const chips = (ids: string[]) => ids.map(id => {
    const a = accounts.find(x => x.userId === id);
    const label = a ? nameOf(a) : 'Unknown account';
    return (
      <span key={id} title={a?.email} className="inline-flex items-center gap-2 rounded-full bg-blue-50 py-1 pl-3 pr-2 text-sm font-semibold text-[#0064D2]">
        {label}
        <button
          type="button"
          aria-label={`Remove ${label} from dev mode`}
          disabled={isSaving}
          onClick={() => save({ userIds: devMode.userIds.filter(x => x !== id) })}
          className="rounded-full p-[2px] hover:bg-blue-100 disabled:opacity-50"
        >
          <X className="size-3.5" />
        </button>
      </span>
    );
  });
  const adminChips = devMode.userIds.filter(id => adminIds.has(id));
  const userChips = devMode.userIds.filter(id => !adminIds.has(id));

  return (
    <div className="mx-auto w-full max-w-6xl p-8 text-[#303135]">
      <div className="mb-8 flex items-start justify-between">
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-[#007BFF]">Settings / Dev mode</p>
          <h1 className="text-3xl font-bold">Dev mode</h1>
          <p className="mt-2 text-[#71747d]">Try things out without touching Analytics. Everyone in the list below sees a red bar at the top while it is on.</p>
        </div>
        <FlaskConical className="size-10 text-[#007BFF]" />
      </div>

      {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <section className="rounded-xl border border-[#d8dce8] bg-white">
        <div className="flex items-start justify-between gap-4 border-b border-[#e9ebef] px-6 py-5">
          <div>
            <h2 className="text-lg font-bold">Dev mode</h2>
            <p className="mt-1 text-sm text-[#71747d]">While on, whatever the people below create is not counted in Analytics and stays hidden from everyone else. Existing items they edit are not changed.</p>
          </div>
          <Switch checked={devMode.enabled} disabled={isSaving} onCheckedChange={value => save({ enabled: value })} />
        </div>
        <div className="px-6 py-5">
          {devMode.userIds.length === 0 && <p className="mb-3 text-sm text-[#71747d]">Nobody yet. Dev mode does nothing until you add someone.</p>}
          {adminChips.length > 0 && (
            <div className="mb-4">
              <p className="mb-2 text-sm text-[#71747d]">Admins</p>
              <div className="flex flex-wrap gap-2">{chips(adminChips)}</div>
            </div>
          )}
          {userChips.length > 0 && (
            <div className="mb-4">
              <p className="mb-2 text-sm text-[#71747d]">Users</p>
              <div className="flex flex-wrap gap-2">{chips(userChips)}</div>
            </div>
          )}
          <div className="max-w-sm">
            <TiketSelect
              options={addable}
              value=""
              onChange={userId => { if (userId) save({ userIds: [...devMode.userIds, userId] }); }}
              placeholder="Add person"
              showSearch
            />
          </div>
        </div>
      </section>
    </div>
  );
}

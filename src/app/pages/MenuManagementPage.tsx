import { toast } from 'sonner';
import { TiketSnackbar } from '../components/ui/TiketSnackbar';
import { useMenuVisibility, MANAGED_MENU_ITEMS, ManagedMenuItem, BADGE_CAPABLE_MENU_ITEMS } from '../../context/MenuVisibilityContext';
import { Switch } from '../components/ui/switch';
import { LayoutList, PanelLeft, Sparkles } from 'lucide-react';

const MENU_DESCRIPTIONS: Record<ManagedMenuItem, string> = {
  'Promo Banner': 'Standard promotional banners for campaigns.',
  'Product Entry Point': 'Mobile and desktop entry point banners.',
  'DLP Assets': 'DLP header and entry point banners in one set.',
  'TTD Promo Asset': 'TTD promo asset banners.',
  'Auto Translate': 'Show the "Translate to EN / ID" button in the banner form.',
};

// Display-only labels — keys must stay the internal ManagedMenuItem values used for storage/comparison.
const MENU_LABELS: Record<ManagedMenuItem, string> = {
  'Promo Banner': 'Promo Banner',
  'Product Entry Point': 'Product Entry Point',
  'DLP Assets': 'DLP Assets',
  'TTD Promo Asset': 'TTD Promo Asset',
  'Auto Translate': 'Translate',
};

const BANNER_MENU_ITEMS = MANAGED_MENU_ITEMS.filter((item) => item !== 'Auto Translate');

export function MenuManagementPage(_props: { isSidebarCollapsed?: boolean }) {
  const { visibility, setVisibility, setAdminOnly, setShowNewBadge, loading } = useMenuVisibility();

  // Saves for everyone; on failure the switch flips back and the error is shown instead of a success toast.
  const save = async (fn: () => Promise<void>) => {
    try { await fn(); return true; } catch (err: any) {
      toast.custom((id) => <TiketSnackbar id={id} message={err?.message || 'Failed to save menu settings'} variant="error" />);
      return false;
    }
  };

  const handleToggle = async (item: ManagedMenuItem, value: boolean) => {
    if (!(await save(() => setVisibility(item, value)))) return;
    toast.custom((id) => (
      <TiketSnackbar
        id={id}
        message={`"${MENU_LABELS[item]}" is now ${value ? 'visible' : 'hidden'} ${item === 'Auto Translate' ? 'in the banner form' : 'in the sidebar'}.`}
      />
    ));
  };

  const handleAdminOnlyToggle = async (item: ManagedMenuItem, value: boolean) => {
    if (!(await save(() => setAdminOnly(item, value)))) return;
    toast.custom((id) => (
      <TiketSnackbar
        id={id}
        message={`"${MENU_LABELS[item]}" is now ${value ? 'visible to admins only' : `visible to ${item === 'Auto Translate' ? 'whitelisted members' : 'everyone'}`}.`}
      />
    ));
  };

  const handleBadgeToggle = async (item: ManagedMenuItem, value: boolean) => {
    if (!(await save(() => setShowNewBadge(item, value)))) return;
    toast.custom((id) => (
      <TiketSnackbar
        id={id}
        message={`"NEW" badge is now ${value ? 'on' : 'off'} for "${MENU_LABELS[item]}".`}
      />
    ));
  };

  const renderRow = (item: ManagedMenuItem) => {
    const cfg = visibility[item];
    const isOn = loading ? true : (cfg?.visible ?? true);
    const isAdminOnly = loading ? false : (cfg?.adminOnly ?? false);
    const hasNewBadge = loading ? false : (cfg?.showNewBadge ?? false);
    const canToggleBadge = BADGE_CAPABLE_MENU_ITEMS.includes(item);

    return (
      <div key={item} className="flex flex-col gap-3 px-6 py-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className={`font-semibold ${isOn ? 'text-[#303135]' : 'text-[#aeb2be]'}`}>{MENU_LABELS[item]}</h3>
            <p className="mt-1 text-sm text-[#71747d]">{MENU_DESCRIPTIONS[item]}</p>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <span className={`text-sm font-semibold ${isOn ? 'text-[#1a9e5f]' : 'text-[#aeb2be]'}`}>
              {loading ? '—' : !isOn ? 'Hidden' : item !== 'Auto Translate' ? 'Visible' : isAdminOnly ? 'Admins only' : 'Whitelisted members'}
            </span>
            <Switch checked={isOn} disabled={loading} onCheckedChange={(val) => handleToggle(item, val)} />
          </div>
        </div>
        <div className="flex items-center gap-6">
          <label className="flex cursor-pointer items-center gap-2">
            <Switch className="scale-75" checked={isAdminOnly} disabled={loading} onCheckedChange={(val) => handleAdminOnlyToggle(item, val)} />
            <span className="text-sm text-[#71747d]">Admin only</span>
          </label>
          {canToggleBadge && (
            <label className="flex cursor-pointer items-center gap-2">
              <Switch className="scale-75" checked={hasNewBadge} disabled={loading} onCheckedChange={(val) => handleBadgeToggle(item, val)} />
              <span className="text-sm text-[#71747d]">"NEW" badge</span>
            </label>
          )}
        </div>
      </div>
    );
  };

  // Same page frame and card style as Access Management / Dev Mode.
  return (
    <div className="mx-auto w-full max-w-6xl p-8 text-[#303135]">
      <div className="mb-8 flex items-start justify-between">
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-[#007BFF]">Settings / Menu management</p>
          <h1 className="text-3xl font-bold">Menu management</h1>
          <p className="mt-2 text-[#71747d]">Show, hide or restrict menus and features. Changes apply immediately to all users.</p>
        </div>
        <LayoutList className="size-10 text-[#007BFF]" />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <section className="rounded-xl border border-[#d8dce8] bg-white">
          <div className="border-b border-[#e9ebef] px-6 py-5">
            <div className="flex items-center gap-2">
              <PanelLeft className="size-5 text-[#007BFF]" />
              <h2 className="text-lg font-bold">Banner sub-menu items</h2>
            </div>
            <p className="mt-1 text-sm text-[#71747d]">Toggle to show or hide each item in the Banners section.</p>
          </div>
          <div className="divide-y divide-[#e9ebef]">
            {BANNER_MENU_ITEMS.map(renderRow)}
          </div>
        </section>

        <section className="rounded-xl border border-[#d8dce8] bg-white">
          <div className="border-b border-[#e9ebef] px-6 py-5">
            <div className="flex items-center gap-2">
              <Sparkles className="size-5 text-[#007BFF]" />
              <h2 className="text-lg font-bold">Features</h2>
            </div>
            <p className="mt-1 text-sm text-[#71747d]">Toggle to show or hide each feature.</p>
          </div>
          <div className="divide-y divide-[#e9ebef]">
            {renderRow('Auto Translate')}
          </div>
        </section>
      </div>
    </div>
  );
}

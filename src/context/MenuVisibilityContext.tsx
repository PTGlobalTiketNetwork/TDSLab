import { createContext, useContext, useEffect, useRef, useState, useCallback, ReactNode } from 'react';
import { supabase, getAuthToken } from '../utils/supabase/client';
import { projectId, publicAnonKey } from '../../utils/supabase/info';

export const MANAGED_MENU_ITEMS = [
  'Promo Banner',
  'Product Entry Point',
  'DLP Assets',
  'TTD Promo Asset',
  'Auto Translate',
] as const;

export type ManagedMenuItem = (typeof MANAGED_MENU_ITEMS)[number];

// Items that can show a "NEW" badge in the sidebar — toggled from Menu Management instead of code.
export const BADGE_CAPABLE_MENU_ITEMS: ManagedMenuItem[] = ['DLP Assets', 'TTD Promo Asset'];

export interface MenuItemConfig {
  visible: boolean;
  adminOnly: boolean;
  showNewBadge: boolean;
}

type VisibilityMap = Record<ManagedMenuItem, MenuItemConfig>;

const DEFAULT_VISIBILITY: VisibilityMap = {
  'Promo Banner': { visible: true, adminOnly: false, showNewBadge: false },
  'Product Entry Point': { visible: true, adminOnly: false, showNewBadge: false },
  'DLP Assets': { visible: true, adminOnly: false, showNewBadge: true },
  'TTD Promo Asset': { visible: true, adminOnly: true, showNewBadge: true },
  'Auto Translate': { visible: true, adminOnly: false, showNewBadge: false },
};

const LOCAL_KEY = 'menu_visibility_cache';
const CHANNEL_NAME = 'menu-visibility-settings';
// Stored in the edge function's KV store: readable by everyone, writable by admins only.
const SETTINGS_URL = `https://${projectId}.supabase.co/functions/v1/make-server-67753e13/settings/menu-visibility`;

interface MenuVisibilityContextValue {
  visibility: VisibilityMap;
  /** `isAdmin` gates items marked `adminOnly` — omit (or pass false) to check as a non-admin viewer. */
  isVisible: (item: ManagedMenuItem, isAdmin?: boolean) => boolean;
  showNewBadge: (item: ManagedMenuItem) => boolean;
  setVisibility: (item: ManagedMenuItem, visible: boolean) => Promise<void>;
  setAdminOnly: (item: ManagedMenuItem, adminOnly: boolean) => Promise<void>;
  setShowNewBadge: (item: ManagedMenuItem, showNewBadge: boolean) => Promise<void>;
  loading: boolean;
}

const MenuVisibilityContext = createContext<MenuVisibilityContextValue>({
  visibility: DEFAULT_VISIBILITY,
  isVisible: () => true,
  showNewBadge: () => false,
  setVisibility: async () => {},
  setAdminOnly: async () => {},
  setShowNewBadge: async () => {},
  loading: true,
});

function readLocalCache(): VisibilityMap | null {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (raw) return JSON.parse(raw) as VisibilityMap;
  } catch {}
  return null;
}

function writeLocalCache(v: VisibilityMap) {
  try { localStorage.setItem(LOCAL_KEY, JSON.stringify(v)); } catch {}
}

/** Saved settings from the server, or null when none are saved yet / the server can't be reached. */
async function fetchSettings(): Promise<unknown | null> {
  try {
    const res = await fetch(`${SETTINGS_URL}?t=${Date.now()}`, { headers: { Authorization: `Bearer ${publicAnonKey}` } });
    if (res.ok) return await res.json();
  } catch {}
  return null;
}

/** Saves for everyone; throws when the server refuses (e.g. not an admin) so the caller can tell the user. */
async function saveSettings(data: VisibilityMap) {
  const res = await fetch(SETTINGS_URL, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await getAuthToken()}` },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.error || `Failed to save menu settings (HTTP ${res.status})`);
  }
}

/** Each item's stored value may still be the legacy plain boolean (pre-adminOnly/showNewBadge) — normalize to a config object per item instead of overwriting a whole item with the default. */
function normalizeVisibilityMap(raw: unknown): VisibilityMap {
  const rawMap = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return MANAGED_MENU_ITEMS.reduce((acc, item) => {
    const existing = rawMap[item];
    if (typeof existing === 'boolean') {
      acc[item] = { ...DEFAULT_VISIBILITY[item], visible: existing };
    } else if (existing && typeof existing === 'object') {
      acc[item] = { ...DEFAULT_VISIBILITY[item], ...(existing as Partial<MenuItemConfig>) };
    } else {
      acc[item] = DEFAULT_VISIBILITY[item];
    }
    return acc;
  }, {} as VisibilityMap);
}

export function MenuVisibilityProvider({ children }: { children: ReactNode }) {
  const [visibility, setVisibilityState] = useState<VisibilityMap>(DEFAULT_VISIBILITY);
  const [loading, setLoading] = useState(true);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  const applyAndCache = useCallback((raw: unknown) => {
    if (raw && typeof raw === 'object') {
      const merged = normalizeVisibilityMap(raw);
      setVisibilityState(merged);
      writeLocalCache(merged);
    }
  }, []);

  useEffect(() => {
    // Realtime broadcast for instant propagation (no RLS needed for broadcast)
    const ch = supabase.channel(CHANNEL_NAME);
    channelRef.current = ch;
    ch.on('broadcast', { event: 'visibility-update' }, ({ payload }) => {
      if (payload?.data) applyAndCache(payload.data);
    });
    ch.subscribe();

    const load = async () => {
      const saved = await fetchSettings();
      if (saved) applyAndCache(saved);
      else {
        // Server unreachable or nothing saved yet: last known state, else the defaults
        const cached = readLocalCache();
        if (cached) applyAndCache(cached);
      }
      setLoading(false);
    };

    load();

    return () => {
      supabase.removeChannel(ch);
      channelRef.current = null;
    };
  }, [applyAndCache]);

  const updateItemConfig = useCallback(async (item: ManagedMenuItem, patch: Partial<MenuItemConfig>) => {
    const next = {
      ...visibility,
      [item]: { ...(visibility[item] ?? DEFAULT_VISIBILITY[item]), ...patch },
    };
    setVisibilityState(next);
    writeLocalCache(next);

    // Save first: if the server refuses, nothing is broadcast and the error reaches the caller
    try {
      await saveSettings(next);
    } catch (err) {
      setVisibilityState(visibility);
      writeLocalCache(visibility);
      throw err;
    }

    // Broadcast to currently connected users for immediate effect
    channelRef.current?.send({
      type: 'broadcast',
      event: 'visibility-update',
      payload: { data: next },
    });
  }, [visibility]);

  const setVisibility = useCallback(
    (item: ManagedMenuItem, visible: boolean) => updateItemConfig(item, { visible }),
    [updateItemConfig]
  );

  const setAdminOnly = useCallback(
    (item: ManagedMenuItem, adminOnly: boolean) => updateItemConfig(item, { adminOnly }),
    [updateItemConfig]
  );

  const setShowNewBadge = useCallback(
    (item: ManagedMenuItem, showNewBadge: boolean) => updateItemConfig(item, { showNewBadge }),
    [updateItemConfig]
  );

  const isVisible = useCallback(
    (item: ManagedMenuItem, isAdmin: boolean = false) => {
      const cfg = visibility[item] ?? DEFAULT_VISIBILITY[item];
      if (!cfg.visible) return false;
      if (cfg.adminOnly && !isAdmin) return false;
      return true;
    },
    [visibility]
  );

  const showNewBadge = useCallback(
    (item: ManagedMenuItem) => (visibility[item] ?? DEFAULT_VISIBILITY[item]).showNewBadge,
    [visibility]
  );

  return (
    <MenuVisibilityContext.Provider value={{ visibility, isVisible, showNewBadge, setVisibility, setAdminOnly, setShowNewBadge, loading }}>
      {children}
    </MenuVisibilityContext.Provider>
  );
}

export const useMenuVisibility = () => useContext(MenuVisibilityContext);

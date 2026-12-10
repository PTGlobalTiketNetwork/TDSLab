import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../utils/supabase/client';
import { AccessService, type AccessState, type ApprovalSettings } from '../services/accessService';
import { setShowTestData } from '../services/bannerService';

const BOOTSTRAP_ADMIN_EMAIL = 'ryan.setiawan@tiket.com';
// Matches the server default (settings:approval): approval is off until an admin turns it on.
const DEFAULT_APPROVAL_SETTINGS: ApprovalSettings = { 'TTD Promo Asset': { enabled: false } };
const defaultAccess: AccessState & { userId: string | null; devModeActive: boolean; approvalSettings: ApprovalSettings; loading: boolean; error: string | null; refresh: () => Promise<void> } = { userId: null, role: null, isWhitelisted: false, isAdmin: false, isIllustrator: false, illustratorCategories: [], devModeActive: false, approvalSettings: DEFAULT_APPROVAL_SETTINGS, loading: true, error: null, refresh: async () => {} };
const AccessContext = createContext(defaultAccess);

export function AccessProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState(defaultAccess);
  const refresh = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) { setState({ ...defaultAccess, loading: false, refresh }); return; }
    try {
      const [access, approvalSettings, devMode] = await Promise.all([
        AccessService.getMe(session.access_token),
        AccessService.getApprovalSettings(session.access_token).catch(() => DEFAULT_APPROVAL_SETTINGS),
        AccessService.getDevMode(session.access_token).catch(() => ({ active: false })),
      ]);
      const devModeActive = Boolean(devMode?.active);
      // Localhost creates test data (server tags it), so it must also show it, or local creations vanish from lists
      setShowTestData(devModeActive || import.meta.env.DEV);
      // An older server (not yet deployed with the approval workflow) omits these fields: default them safely.
      const illustratorCategories = Array.isArray(access.illustratorCategories) ? access.illustratorCategories : [];
      setState({ ...access, userId: session.user.id, illustratorCategories, isIllustrator: illustratorCategories.length > 0, devModeActive, approvalSettings: approvalSettings || DEFAULT_APPROVAL_SETTINGS, loading: false, error: null, refresh });
    } catch (error) {
      // Access checks can briefly fail during auth-token hydration or in an embedded
      // preview. Do not surface a noisy console error or collapse the UI while retrying.
      if (session.user.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL) {
        setState({ userId: session.user.id, role: 'admin', isWhitelisted: true, isAdmin: true, isIllustrator: false, illustratorCategories: [], devModeActive: false, approvalSettings: DEFAULT_APPROVAL_SETTINGS, loading: false, error: null, refresh });
      } else {
        setState({ ...defaultAccess, userId: session.user.id, loading: false, error: null, refresh });
      }
    }
  };
  useEffect(() => {
    refresh();
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => { setTimeout(refresh, 0); });
    return () => subscription.unsubscribe();
  }, []);
  return <AccessContext.Provider value={state}>{children}</AccessContext.Provider>;
}
export const useAccess = () => useContext(AccessContext);

import { projectId } from '../../utils/supabase/info';

const SERVER_URL = `https://${projectId}.supabase.co/functions/v1/make-server-67753e13`;

export type NotificationType = 'approval_requested' | 'approved' | 'changes_requested' | 'copy_edited' | 'minor_change';
export type AppNotification = {
  key: string;
  type: NotificationType;
  bannerId: string;
  bannerName: string;
  category?: string;
  actorName: string;
  note?: string;
  read: boolean;
  createdAt: string;
};

async function request(path: string, token: string, init: RequestInit = {}) {
  const response = await fetch(`${SERVER_URL}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...(init.headers || {}) },
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => ({} as any));
    throw new Error(payload.error || `Notification request failed with status ${response.status}`);
  }
  return response.json();
}

export const NotificationService = {
  list: (token: string) => request('/notifications', token) as Promise<AppNotification[]>,
  markRead: (token: string, key: string) => request('/notifications/read', token, { method: 'POST', body: JSON.stringify({ key }) }),
  markAllRead: (token: string) => request('/notifications/read-all', token, { method: 'POST' }),
};

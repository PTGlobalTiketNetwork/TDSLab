// Only tiket.com accounts may use TDS Lab. The edge function enforces the same
// rule (TIKET_EMAIL_RE in supabase/functions/server/index.tsx); keep them identical.
export const EMAIL_DOMAIN = '@tiket.com';

const TIKET_EMAIL_RE = /^[a-z0-9._%+-]+@tiket\.com$/;

export const isTiketEmail = (email: string | null | undefined) =>
  TIKET_EMAIL_RE.test((email || '').trim().toLowerCase());

/** Input → username: drops everything from "@" on (pasted full emails) and whitespace. */
export const toEmailUsername = (value: string) => value.replace(/@.*$/, '').replace(/\s+/g, '');

export const toTiketEmail = (username: string) => `${toEmailUsername(username).toLowerCase()}${EMAIL_DOMAIN}`;

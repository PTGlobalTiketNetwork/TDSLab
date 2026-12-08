// One colour per approval state, shared by the status badges (lists, Inspector) and the notification list,
// so the same state always looks the same everywhere.
export const STATUS_COLORS = {
  approved: 'bg-[#e6f7ed] text-[#12804a]',          // green: approved / published
  waiting: 'bg-[#fff6cc] text-[#8a6a00]',           // yellow: ready for (waiting on) approval
  changesRequested: 'bg-[#fff0e0] text-[#c25e00]',  // orange: sent back with changes requested
  deleted: 'bg-[#303135] text-white',               // black: the asset no longer exists
  info: 'bg-[#e7f2ff] text-[#007BFF]',              // blue: FYI (minor change, no approval needed)
  neutral: 'bg-[#f2f4f8] text-[#4D4F56]',
} as const;

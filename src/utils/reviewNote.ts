// Per-ratio review comments for "Request changes" (TTD Promo Asset).
// Stored inside the existing approval `note` string, one line per ratio ("[2:1] move the headline up"),
// followed by an optional general note. That keeps the server unchanged (it only stores `note`) and the
// note stays readable anywhere it is shown as plain text.

export type ReviewItemId = 'banner2x1' | 'banner3x1' | 'banner5x1' | 'vertical-icon';

export const REVIEW_ITEMS: { id: ReviewItemId; label: string }[] = [
  { id: 'banner2x1', label: '2:1' },
  { id: 'banner3x1', label: '3:1' },
  { id: 'banner5x1', label: '5:1' },
  { id: 'vertical-icon', label: 'Icon' },
];

export type MarkLang = 'en' | 'id';
/** Marked-up screenshots per ratio and language (the Icon has no language, it uses `en`). */
export type ReviewMarks = Partial<Record<ReviewItemId, Partial<Record<MarkLang, string>>>>;
export type ParsedReviewNote = { items: Partial<Record<ReviewItemId, string>>; marks: ReviewMarks; general: string };

/** The items a TTD project actually contains (from its saved form_data). */
export function reviewItemsOf(formData: any): ReviewItemId[] {
  const ttd = formData?.ttd || {};
  return REVIEW_ITEMS.map((i) => i.id).filter((id) => (id === 'vertical-icon' ? 'verticalIconUrl' in ttd : !!ttd[id]));
}

// Marks go on their own lines after the ratio's comment: "[2:1 EN mark] https://…"
export function formatReviewNote(items: Partial<Record<ReviewItemId, string>>, general: string, marks: ReviewMarks = {}): string {
  const lines: string[] = [];
  for (const i of REVIEW_ITEMS) {
    const comment = items[i.id]?.trim();
    if (comment) lines.push(`[${i.label}] ${comment.replace(/\s*\n\s*/g, ' ')}`);
    for (const lang of ['en', 'id'] as const) {
      const url = marks[i.id]?.[lang];
      if (url) lines.push(`[${i.label} ${lang.toUpperCase()} mark] ${url}`);
    }
  }
  if (general.trim()) lines.push(general.trim());
  return lines.join('\n');
}

export function parseReviewNote(note?: string): ParsedReviewNote {
  const items: ParsedReviewNote['items'] = {};
  const marks: ReviewMarks = {};
  const rest: string[] = [];
  for (const line of (note || '').split('\n')) {
    const m = line.match(/^\[(2:1|3:1|5:1|Icon)(?: (EN|ID) mark)?\]\s*(.*)$/);
    const item = m && REVIEW_ITEMS.find((i) => i.label === m[1]);
    if (item && m![2]) {
      const lang = m![2].toLowerCase() as MarkLang;
      marks[item.id] = { ...marks[item.id], [lang]: m![3].trim() };
    } else if (item) items[item.id] = m![3];
    else rest.push(line);
  }
  return { items, marks, general: rest.join('\n').trim() };
}

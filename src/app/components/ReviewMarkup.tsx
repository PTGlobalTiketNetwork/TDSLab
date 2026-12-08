import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { Undo2, Trash2, X } from 'lucide-react';
import type { MarkLang } from '../../utils/reviewNote';

// "Mark on banner" for Request changes: draw on a rendered ratio like Markup on Apple or WhatsApp
// (a few colours, three pen sizes, Undo, Clear), EN and ID each on their own.

export type Stroke = { color: string; size: number; points: [number, number][] };
export type LangStrokes = Partial<Record<MarkLang, Stroke[]>>;

const COLORS = ['#FF3B30', '#FF9500', '#FFCC00', '#34C759', '#007AFF', '#AF52DE', '#000000', '#FFFFFF'];
// Pen sizes as a fraction of the image width, so a stroke looks the same at any render scale
const SIZES = [{ label: 'Thin', k: 0.004 }, { label: 'Medium', k: 0.008 }, { label: 'Thick', k: 0.016 }];

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function drawStroke(ctx: CanvasRenderingContext2D, s: Stroke) {
  ctx.strokeStyle = s.color;
  ctx.fillStyle = s.color;
  ctx.lineWidth = s.size;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (s.points.length === 1) {
    const [x, y] = s.points[0];
    ctx.beginPath();
    ctx.arc(x, y, s.size / 2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  ctx.beginPath();
  ctx.moveTo(s.points[0][0], s.points[0][1]);
  for (let i = 1; i < s.points.length - 1; i++) {
    const [x, y] = s.points[i];
    const [nx, ny] = s.points[i + 1];
    ctx.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
  }
  const last = s.points[s.points.length - 1];
  ctx.lineTo(last[0], last[1]);
  ctx.stroke();
}

/** Flattens an image and its strokes into one PNG. */
export async function flattenMarkup(src: string, strokes: Stroke[]): Promise<Blob> {
  const img = await loadImage(src);
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0);
  strokes.forEach((s) => drawStroke(ctx, s));
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not export the marked image'))), 'image/png'));
}

/**
 * Full-screen markup editor. `images` are the rendered banner per language (object URLs); strokes are kept by
 * the caller so reopening the dialog continues where it left off. Save returns the strokes per language.
 */
export function MarkupDialog({ title, images, initial, onCancel, onSave }: {
  title: string;
  images: Partial<Record<MarkLang, string>>;
  initial?: LangStrokes;
  onCancel: () => void;
  onSave: (strokes: LangStrokes) => void;
}) {
  const langs = (['en', 'id'] as const).filter((l) => images[l]);
  const [lang, setLang] = useState<MarkLang>(langs[0] || 'en');
  const [strokes, setStrokes] = useState<LangStrokes>(() => ({ ...initial }));
  const [color, setColor] = useState(COLORS[0]);
  const [sizeIdx, setSizeIdx] = useState(1);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef<Stroke | null>(null);

  const current = strokes[lang] || [];

  useEffect(() => {
    let alive = true;
    setImg(null);
    const src = images[lang];
    if (src) loadImage(src).then((i) => alive && setImg(i)).catch(() => {});
    return () => { alive = false; };
  }, [lang, images]);

  const redraw = (extra?: Stroke | null) => {
    const canvas = canvasRef.current;
    if (!canvas || !img) return;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);
    current.forEach((s) => drawStroke(ctx, s));
    if (extra) drawStroke(ctx, extra);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !img) return;
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    redraw();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [img, strokes, lang]);

  const undo = () => setStrokes((p) => ({ ...p, [lang]: (p[lang] || []).slice(0, -1) }));
  const clear = () => setStrokes((p) => ({ ...p, [lang]: [] }));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const toPoint = (e: ReactPointerEvent<HTMLCanvasElement>): [number, number] => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return [((e.clientX - rect.left) / rect.width) * canvas.width, ((e.clientY - rect.top) / rect.height) * canvas.height];
  };

  const onDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!img) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = { color, size: Math.max(2, SIZES[sizeIdx].k * img.naturalWidth), points: [toPoint(e)] };
    redraw(drawing.current);
  };
  const onMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    drawing.current.points.push(toPoint(e));
    redraw(drawing.current);
  };
  const onUp = () => {
    const s = drawing.current;
    drawing.current = null;
    if (s) setStrokes((p) => ({ ...p, [lang]: [...(p[lang] || []), s] }));
  };

  const total = langs.reduce((n, l) => n + (strokes[l]?.length || 0), 0);

  return createPortal(
    <div className="fixed inset-0 z-[1000] flex flex-col bg-[#1d1e22]/95">
      <div className="flex items-center justify-between gap-4 px-6 py-3 text-white">
        <div className="flex items-center gap-3">
          <h3 className="text-[16px] font-bold">{title}</h3>
          {langs.length > 1 && (
            <div className="flex rounded-[8px] bg-white/10 p-[2px]">
              {langs.map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLang(l)}
                  className={`h-[28px] rounded-[6px] px-3 text-[13px] font-bold ${lang === l ? 'bg-white text-[#1d1e22]' : 'text-white/80 hover:text-white'}`}
                >
                  {l.toUpperCase()}{strokes[l]?.length ? ' •' : ''}
                </button>
              ))}
            </div>
          )}
        </div>
        <button type="button" onClick={onCancel} aria-label="Close" className="rounded-full p-1 text-white/80 hover:bg-white/10 hover:text-white"><X className="h-5 w-5" /></button>
      </div>

      <div className="flex min-h-0 flex-1 items-center justify-center px-6">
        {img ? (
          <canvas
            ref={canvasRef}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            className="max-h-full max-w-full cursor-crosshair touch-none rounded-[8px] bg-white shadow-lg"
          />
        ) : (
          <p className="text-[14px] text-white/70">Loading banner…</p>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-4 px-6 py-4">
        <div className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-2">
          {COLORS.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={`Colour ${c}`}
              onClick={() => setColor(c)}
              className={`h-[24px] w-[24px] rounded-full border-2 transition-transform ${color === c ? 'scale-125 border-white' : 'border-white/30'}`}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
        <div className="flex items-center gap-1 rounded-full bg-white/10 px-2 py-1">
          {SIZES.map((s, i) => (
            <button
              key={s.label}
              type="button"
              title={s.label}
              onClick={() => setSizeIdx(i)}
              className={`flex h-[32px] w-[32px] items-center justify-center rounded-full ${sizeIdx === i ? 'bg-white/25' : 'hover:bg-white/10'}`}
            >
              <span className="rounded-full" style={{ width: 4 + i * 5, height: 4 + i * 5, backgroundColor: color }} />
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1">
          <button type="button" onClick={undo} disabled={!current.length} title="Undo (⌘Z)" className="flex h-[36px] items-center gap-1 rounded-full px-3 text-[13px] font-bold text-white hover:bg-white/10 disabled:opacity-40"><Undo2 className="h-4 w-4" />Undo</button>
          <button type="button" onClick={clear} disabled={!current.length} className="flex h-[36px] items-center gap-1 rounded-full px-3 text-[13px] font-bold text-white hover:bg-white/10 disabled:opacity-40"><Trash2 className="h-4 w-4" />Clear</button>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={onCancel} className="h-[36px] rounded-[8px] bg-white/10 px-4 text-[14px] font-bold text-white hover:bg-white/20">Cancel</button>
          <button type="button" onClick={() => onSave(strokes)} className="h-[36px] rounded-[8px] bg-[#007BFF] px-4 text-[14px] font-bold text-white hover:bg-[#0064D2]">
            {total ? 'Done' : 'Done (no marks)'}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** Small thumbnails of marked images; click one to see it large. */
export function MarkThumbs({ marks }: { marks?: Partial<Record<MarkLang, string>> }) {
  const [open, setOpen] = useState<string | null>(null);
  const entries = (['en', 'id'] as const).filter((l) => marks?.[l]).map((l) => [l, marks![l]!] as const);
  if (!entries.length) return null;
  return (
    <>
      <div className="flex flex-wrap gap-[6px]">
        {entries.map(([l, url]) => (
          <button key={l} type="button" onClick={() => setOpen(url)} className="group relative overflow-hidden rounded-[6px] border border-[#f3c6c6] bg-white" title="Click to enlarge">
            <img src={url} alt={`Marked ${l.toUpperCase()}`} className="h-[56px] w-auto max-w-[180px] object-contain" />
            <span className="absolute left-[4px] top-[4px] rounded-[4px] bg-black/60 px-[4px] text-[10px] font-bold text-white">{l.toUpperCase()}</span>
          </button>
        ))}
      </div>
      {open && createPortal(
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/80 p-8" onClick={() => setOpen(null)}>
          <img src={open} alt="Marked banner" className="max-h-full max-w-full rounded-[8px] bg-white shadow-lg" />
          <button type="button" aria-label="Close" className="absolute right-6 top-6 rounded-full p-1 text-white/80 hover:bg-white/10 hover:text-white"><X className="h-6 w-6" /></button>
        </div>,
        document.body,
      )}
    </>
  );
}

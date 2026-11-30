import { useEffect, useRef } from 'react';

/**
 * True (in `.current`) once the user has really interacted with the page: typed, clicked, dragged, pasted or dropped.
 * Editors use it to tell "the user changed something" apart from state that got normalised on open (defaults, migrations):
 * until the user touches anything, a saved project that merely differs from its loaded snapshot is not "unsaved changes"
 * and must never be written back as a draft. Always starts false; a ref so listeners and effects read it synchronously.
 */
export function useUserTouched(enabled: boolean = true) {
  const touched = useRef(false);
  useEffect(() => {
    if (!enabled || touched.current) return;
    const mark = (e: Event) => {
      // Ignore plain navigation keys; every other key press may edit something
      if (e.type === 'keydown' && ['Tab', 'Shift', 'Control', 'Alt', 'Meta', 'Escape'].includes((e as KeyboardEvent).key)) return;
      touched.current = true;
      events.forEach((n) => document.removeEventListener(n, mark, true));
    };
    const events = ['pointerdown', 'keydown', 'input', 'change', 'paste', 'drop'];
    events.forEach((n) => document.addEventListener(n, mark, true));
    return () => events.forEach((n) => document.removeEventListener(n, mark, true));
  }, [enabled]);
  return touched;
}

import { useEffect } from 'preact/hooks';

/** Smaller changes than this are Safari's own bars, or the shortcut bar of a real keyboard. */
const KEYBOARD_MIN = 120;

/**
 * Fits the app to the part of the screen that's visible. Safari lays the on-screen keyboard over the page
 * and may slide the page up behind it, so both the height and the offset have to be followed.
 * Sets --h and --top, and the classes kb (keyboard open), short (little room left) and tiny (almost none).
 */
export function useVisibleScreen(): void {
  useEffect(() => {
    const view = window.visualViewport, root = document.documentElement;
    const fit = () => {
      if (view && view.scale > 1.01) return; // zoomed in with two fingers, not a keyboard
      const height = view?.height ?? innerHeight, open = innerHeight - height > KEYBOARD_MIN;
      root.style.setProperty('--h', `${height}px`);
      root.style.setProperty('--top', `${view?.offsetTop ?? 0}px`);
      root.classList.toggle('kb', open);
      root.classList.toggle('short', open && height < 620);
      root.classList.toggle('tiny', open && height < 270);
    };
    fit();
    const on: [EventTarget | null, string][] = [[view, 'resize'], [view, 'scroll'], [window, 'resize']];
    on.forEach(([t, e]) => t?.addEventListener(e, fit));
    return () => on.forEach(([t, e]) => t?.removeEventListener(e, fit));
  }, []);
}

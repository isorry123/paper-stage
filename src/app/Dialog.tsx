import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { Icon } from './icons';

/** A paper dialog. The browser's own <dialog> keeps focus inside and gives it back afterwards. */
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ComponentChildren }) {
  const box = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => { const el = box.current!; el.showModal(); return () => el.close(); }, []);
  return <dialog ref={box} aria-label={title} onCancel={e => { e.preventDefault(); onClose(); }} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
    <div class="sheet" tabIndex={-1} autofocus><div class="sheethead"><h1>{title}</h1><button type="button" class="ib" aria-label="Close" onClick={onClose}><Icon name="close" /></button></div><div class="pan">{children}</div></div>
  </dialog>;
}

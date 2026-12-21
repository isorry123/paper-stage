import { useRef } from 'preact/hooks';

/** Renames while typing. Left empty, it gets its old title back. */
export function TitleField({ title, onChange, onDone, focus }: { title: string; onChange: (title: string) => void; onDone?: () => void; focus?: boolean }) {
  const before = useRef(title);
  return <input class="titlefield" aria-label="Story title" value={title} maxLength={80} enterkeyhint="done"
    ref={el => { if (el && focus && document.activeElement !== el) { el.focus(); el.select(); } }}
    onInput={e => onChange(e.currentTarget.value)}
    onKeyDown={e => { if (e.key === 'Enter' && !e.isComposing) e.currentTarget.blur(); }}
    onBlur={e => { if (!e.currentTarget.value.trim()) onChange(before.current); onDone?.(); }} />;
}

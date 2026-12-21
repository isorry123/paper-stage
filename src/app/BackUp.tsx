import { useEffect, useState } from 'preact/hooks';
import { fileName, pack } from '../story/backup';
import { setBackedUp } from '../story/edits';
import type { Story } from '../story/types';
import { Icon } from './icons';
import { handOver } from './share';
import { filesOf } from './store';

/** If saving is broken, a story without files of its own can still be backed up. */
const filesFor = (story: Story) => filesOf(story.id).catch(e => { if (JSON.stringify(story).includes('"file:') || story.fonts.length) throw e; return []; });

/** The file is made before the tap, because Safari only opens the share sheet right after one. */
export function BackUp({ story, onDone }: { story: Story; onDone: (at: number) => void }) {
  const [ready, setReady] = useState<{ file: File; at: number; of: Story } | null>(null), [failed, setFailed] = useState(false), [busy, setBusy] = useState(false);
  useEffect(() => {
    let old = false;
    const timer = setTimeout(async () => {
      try {
        const at = Date.now(), bytes = await pack(setBackedUp(story, at), await filesFor(story));
        // A plain type: iPads add ".zip" to the name, or unpack it, if told it's a zip.
        if (!old) { setReady({ file: new File([bytes], fileName(story.title), { type: 'application/octet-stream' }), at, of: story }); setFailed(false); }
      } catch { if (!old) setFailed(true); }
    }, ready ? 300 : 0);
    return () => { old = true; clearTimeout(timer); };
  }, [story]);
  const now = ready?.of === story ? ready : null;
  return <>
    <button type="button" class="tx go wide" disabled={!now || busy} onClick={async () => {
      setBusy(true);
      try { if (await handOver(now!.file) === 'done') onDone(now!.at); } finally { setBusy(false); }
    }}><Icon name="share" />Back up</button>
    <p class="hint" role="status">{failed ? 'The backup couldn’t be made. Close this and try again.'
      : 'Makes a file with the whole story in it. Keep it in Files, or send it to another device and open it there to keep writing.'}</p>
  </>;
}

import { useState } from 'preact/hooks';
import { Icon } from './icons';

const SEEN = 'paper-stage-home-tip';
const remembered = () => { try { return !!localStorage.getItem(SEEN); } catch { return false; } };

/** Only iPads and iPhones have `standalone`. It's false in Safari and true when opened from the Home Screen. */
const inSafari = () => (navigator as { standalone?: boolean }).standalone === false;

/** The Home Screen app keeps its own stories, apart from Safari's, so it's best to start there. */
export function HomeTip() {
  const [show, setShow] = useState(() => inSafari() && !remembered());
  if (!show) return null;
  return <div class="note"><p><b>Put Paper Stage on your Home Screen before you write.</b> In Safari, tap Share, then Add to Home Screen, and open it from there. It keeps its own stories, so anything you write here in Safari stays in Safari. To move a story, back it up here and open the file there.</p>
    <button type="button" class="ib" aria-label="Close this tip" onClick={() => { try { localStorage.setItem(SEEN, '1'); } catch { /* it just shows again next time */ } setShow(false); }}><Icon name="close" /></button></div>;
}

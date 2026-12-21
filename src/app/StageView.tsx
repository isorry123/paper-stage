import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import { Player } from '../player/player';
import { Stage } from '../player/stage';
import { useDesk } from './desk';

/** The live preview: the real player stage, showing the selected line. */
export function StageView() {
  const desk = useDesk(), host = useRef<HTMLDivElement>(null), stage = useRef<Stage | null>(null);
  useLayoutEffect(() => {
    const s = stage.current = new Stage(host.current!, desk.story, undefined, option => {
      const { choice } = desk.scene; if (choice?.options[option]) desk.openPath(choice.options[option].path);
    });
    s.el.querySelector('.sr')?.setAttribute('aria-live', 'off'); // or it would read out every letter typed
    return () => s.el.remove();
  }, []);
  const { story } = desk, at = `${desk.path} ${desk.selected ?? desk.addAfter}`;
  useLayoutEffect(() => { stage.current!.story = story; stage.current!.draw(desk.scene); }, [story, at]);

  return <main class="set">
    <div class="fit" ref={host} />
    {desk.autosave.state === 'failed' && <div class="toast unsaved" role="alert"><span>This story isn’t saving. Back it up to keep it safe.</span><button type="button" onClick={() => desk.openShare()}>Back up</button></div>}
    {desk.toast && <div class="toast" role="status"><span>{desk.toast.text}</span>{desk.toast.undo && <button type="button" onClick={() => desk.undo()}>Undo</button>}</div>}
  </main>;
}

export function PlayView() {
  const desk = useDesk(), host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const player = new Player(host.current!, desk.story, { onClose: desk.stopPlaying, from: desk.playing?.from });
    return () => player.destroy();
  }, []);
  return <div class="playing" ref={host} />;
}

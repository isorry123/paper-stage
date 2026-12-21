import { useEffect, useMemo, useState } from 'preact/hooks';
import type { Story } from '../story/types';
import { Composer } from './Composer';
import { Desk, DeskContext, type Tab } from './desk';
import { Icon, type IconName } from './icons';
import { Messages, Trail } from './Messages';
import { CastPanel, PathsPanel, PlacesPanel, SoonPanel } from './Panels';
import { Sheets } from './Sheets';
import { PlayView, StageView } from './StageView';
import { saveStory } from './store';
import { TopBar } from './TopBar';

const TABS: [Tab, IconName, string][] = [['write', 'write', 'Write'], ['cast', 'cast', 'Cast'], ['places', 'places', 'Places'], ['sound', 'sound', 'Sound'], ['textbox', 'textbox', 'Text box'], ['paths', 'paths', 'Paths']];

export function Editor({ story, isNew, onLeave }: { story: Story; isNew: boolean; onLeave: () => void }) {
  const [, redraw] = useState(0);
  const desk = useMemo(() => new Desk(story, () => redraw(n => n + 1), saveStory, onLeave), []);
  useEffect(() => {
    // iPads can close an app in the background without a word, so save as soon as it's out of sight.
    const save = () => { if (document.hidden) void desk.autosave.flush(); };
    if (isNew) desk.autosave.queue(story);
    document.addEventListener('visibilitychange', save); window.addEventListener('pagehide', save);
    return () => { document.removeEventListener('visibilitychange', save); window.removeEventListener('pagehide', save); desk.autosave.stop(); };
  }, []);
  return <DeskContext.Provider value={desk}>
    <div class="app" inert={!!desk.playing}>
      <TopBar />
      <StageView />
      <aside>
        <nav role="tablist">{TABS.map(([tab, icon, name]) =>
          <button type="button" role="tab" key={tab} class={tab === desk.tab ? 'on' : ''} aria-selected={tab === desk.tab} onClick={() => desk.set({ tab })}><Icon name={icon} />{name}</button>)}</nav>
        <Panel desk={desk} />
      </aside>
      <Sheets />
    </div>
    {desk.playing && <PlayView />}
  </DeskContext.Provider>;
}

function Panel({ desk }: { desk: Desk }) {
  switch (desk.tab) {
    case 'write': return <><Trail /><Messages /><Composer /></>;
    case 'cast': return <CastPanel />;
    case 'places': return <PlacesPanel />;
    case 'sound': return <SoonPanel icon="sound" title="Sound" words="For now, add music and sounds with the Sound button on the Write tab." />;
    case 'textbox': return <SoonPanel icon="textbox" title="Text box" words="You’ll be able to change the box, the border and the font until it looks like your art." />;
    case 'paths': return <PathsPanel />;
  }
}

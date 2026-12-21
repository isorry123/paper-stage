import { useState } from 'preact/hooks';
import type { Story } from '../story/types';
import { Editor } from './Editor';
import { useVisibleScreen } from './screen';
import { askToKeep } from './store';
import { Stories } from './Stories';
import './app.css';
import './stories.css';

export function App() {
  const [open, setOpen] = useState<{ story: Story; isNew: boolean } | null>(null);
  useVisibleScreen();
  return open ? <Editor key={open.story.id} {...open} onLeave={() => setOpen(null)} />
    : <Stories onOpen={(story, isNew = false) => { askToKeep(); setOpen({ story, isNew }); }} />;
}

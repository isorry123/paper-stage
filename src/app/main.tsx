import '@fontsource/lilita-one/latin.css';
import '@fontsource/lilita-one/latin-ext.css';
import '@fontsource/zen-kaku-gothic-new/latin-500.css';
import '@fontsource/zen-kaku-gothic-new/latin-ext-500.css';
import '@fontsource/zen-kaku-gothic-new/latin-700.css';
import '@fontsource/zen-kaku-gothic-new/latin-ext-700.css';
import '@fontsource/zen-kaku-gothic-new/latin-900.css';
import '@fontsource/zen-kaku-gothic-new/latin-ext-900.css';
import { render } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { Player } from '../player/player';
import { sample } from '../story/sample';

// Opens straight into the sample story. Prompt 2 replaces this with the editor.
function App() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { const player = new Player(box.current!, sample); return () => player.destroy(); }, []);
  return <main ref={box} style="height:100dvh" />;
}
render(<App />, document.getElementById('app')!);

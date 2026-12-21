import { render } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { mountPlaceholder } from '../player/player';
import playerSource from '../generated/player.js?raw';

// Placeholder screen. Prompt 1 replaces the scene, Prompt 2 replaces this file.
function App() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => mountPlaceholder(box.current!), []);
  return <main style="height:100dvh;display:grid;place-items:center;background:#2b2440">
    <div ref={box} data-player-bytes={playerSource.length} style="width:min(100vw,133.33dvh);aspect-ratio:4/3" />
  </main>;
}
render(<App />, document.getElementById('app')!);

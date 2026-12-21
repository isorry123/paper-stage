// Built-in music and effects. All synthesised live, so there are no audio files or licences.
const Sound = (() => {
  let ac, master, musicBus, fxBus, timer, playing = null, muted = false, wantMusic = null, noiseBuf;
  const vol = { music: .6, fx: .8 };
  const bufs = new Map();
  function on() {
    if (!ac) {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return false;
      ac = new A(); master = ac.createGain(); master.connect(ac.destination);
      musicBus = ac.createGain(); fxBus = ac.createGain(); musicBus.connect(master); fxBus.connect(master); levels();
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      try { navigator.audioSession.type = 'playback'; } catch { } // lets sound play with the iPad on silent
    }
    if (ac.state !== 'running') ac.resume().catch(() => { });
    return true;
  }
  function levels() { if (!ac) return; master.gain.value = muted ? 0 : 1; musicBus.gain.value = vol.music * .5; fxBus.gain.value = vol.fx * .8; }
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  function tone(bus, t, f, len, v, type = 'sine', f2, atk = .008) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + len);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + atk); g.gain.exponentialRampToValueAtTime(.0001, t + Math.max(len, atk + .02)); o.connect(g).connect(bus); o.start(t); o.stop(t + len + .05);
  }
  function noise(bus, t, len, v, f = 1000, type = 'lowpass', f2, atk = .004) {
    const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; s.loop = true; q.type = type; q.frequency.setValueAtTime(f, t); if (f2) q.frequency.exponentialRampToValueAtTime(f2, t + len);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + atk); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(q).connect(g).connect(bus); s.start(t, Math.random()); s.stop(t + len + .05);
  }
  const fx = {
    pop: ['Pop', (b, t) => tone(b, t, 300, .12, .6, 'sine', 900)],
    sparkle: ['Sparkle', (b, t) => [84, 88, 91, 96, 100].forEach((n, i) => tone(b, t + i * .07, hz(n), .4, .22, 'triangle'))],
    boing: ['Boing', (b, t) => { tone(b, t, 140, .35, .5, 'triangle', 420); tone(b, t + .18, 380, .4, .35, 'triangle', 150); }],
    whoosh: ['Whoosh', (b, t) => noise(b, t, .6, .6, 300, 'bandpass', 3500, .2)],
    knock: ['Knock knock', (b, t) => [0, .18, .36].forEach(d => { tone(b, t + d, 190, .09, .8, 'sine', 90); noise(b, t + d, .05, .4, 900); })],
    door: ['Door creak', (b, t) => { tone(b, t, 180, .7, .14, 'sawtooth', 320, .1); tone(b, t + .75, 90, .2, .8, 'sine', 45); noise(b, t + .75, .12, .5, 500); }],
    steps: ['Footsteps', (b, t) => [0, .32, .64, .96].forEach((d, i) => { noise(b, t + d, .1, .6, i % 2 ? 420 : 560); tone(b, t + d, 90, .08, .5, 'sine', 55); })],
    bell: ['Bell', (b, t) => [880, 1320, 2210].forEach((f, i) => tone(b, t, f, 1.8 - i * .4, .25 / (i + 1)))],
    thunder: ['Thunder', (b, t) => { noise(b, t, .25, 1, 3000); noise(b, t + .08, 2.2, .9, 300, 'lowpass', 60); }],
    splash: ['Splash', (b, t) => { noise(b, t, .7, .7, 2600, 'lowpass', 400); tone(b, t + .1, 500, .15, .2, 'sine', 1200); }],
    heart: ['Heartbeat', (b, t) => [0, .22, .95, 1.17].forEach(d => tone(b, t + d, 70, .18, 1, 'sine', 40))],
    boom: ['Boom', (b, t) => { tone(b, t, 120, .9, 1, 'sine', 28); noise(b, t, .8, .8, 900, 'lowpass', 80); }],
    magic: ['Magic', (b, t) => { for (let i = 0; i < 12; i++) tone(b, t + i * .05, hz(72 + [0, 4, 7, 11][i % 4] + 12 * (i >> 2) / 1), .5, .13, 'sine'); }],
    tada: ['Ta-da!', (b, t) => { [60, 64, 67].forEach(n => tone(b, t, hz(n), .15, .2, 'sawtooth')); [65, 69, 72, 77].forEach(n => tone(b, t + .18, hz(n), .9, .17, 'sawtooth')); }],
    oops: ['Oh no', (b, t) => [67, 66, 65, 64].forEach((n, i) => tone(b, t + i * .24, hz(n - 7), i > 2 ? .8 : .22, .25, 'sawtooth'))],
    phone: ['Phone buzz', (b, t) => [0, .5].forEach(d => { for (let i = 0; i < 8; i++) tone(b, t + d + i * .04, i % 2 ? 1400 : 1100, .04, .2, 'square'); })],
  };
  // chords: one per bar (semitones from root). mel: 8 steps per bar, scale degrees in base 36, "." = rest.
  const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10], PEN = [0, 2, 4, 7, 9], INS = [0, 1, 5, 7, 8];
  const tunes = {
    sunny: ['Sunny day', { bpm: 112, root: 60, sc: MAJ, w: 'triangle', ch: [[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7]], mel: '4.2.4.57 5.4.2... 4.6.8.6. 7..4.2..', ba: '0...4...', dr: 'k.h.s.h.' }],
    cozy: ['Cozy', { bpm: 78, root: 57, sc: MAJ, w: 'sine', pad: 1, ch: [[0, 4, 7, 11], [9, 12, 16], [5, 9, 12, 16], [7, 11, 14]], mel: '4...6..7 9...7... 5..7.9.. 8...6...', ba: '0.....4.', dr: '' }],
    adventure: ['Adventure', { bpm: 132, root: 55, sc: MAJ, w: 'sawtooth', ch: [[0, 4, 7], [5, 9, 12], [9, 12, 16], [7, 11, 14]], mel: '0.0.4..4 7..6.5.. 4.5.7..9 8...6...', ba: '0.00.0.0', dr: 'k.hks.h.' }],
    sneaky: ['Sneaky', { bpm: 104, root: 57, sc: MIN, w: 'square', ch: [[0, 3, 7], [0, 3, 7], [5, 8, 12], [7, 10, 14]], mel: '0..2..1. 0...4... 3..5..4. 3.2.1...', ba: '0...0.4.', dr: 'h...h.h.' }],
    sad: ['Sad', { bpm: 62, root: 57, sc: MIN, w: 'sine', pad: 1, ch: [[0, 3, 7], [8, 12, 15], [3, 7, 10], [10, 14, 17]], mel: '7...6.4. 5...4... 4...2.1. 1...0...', ba: '0.......', dr: '' }],
    spooky: ['Spooky', { bpm: 70, root: 52, sc: MIN, w: 'triangle', pad: 1, ch: [[0, 3, 6], [1, 4, 7], [0, 3, 6], [11, 14, 17]], mel: '7..8..7. ....c... 7..8..6. ........', ba: '0.......', dr: '' }],
    battle: ['Big battle', { bpm: 156, root: 52, sc: MIN, w: 'sawtooth', ch: [[0, 3, 7], [8, 12, 15], [10, 14, 17], [0, 3, 7]], mel: '7.7678.7 5.5.4.5. 6.6567.8 9.8.7.4.', ba: '00000000', dr: 'k.hks.kh' }],
    festival: ['Festival', { bpm: 126, root: 62, sc: PEN, w: 'triangle', ch: [[0, 7], [0, 7], [9, 16], [7, 14]], mel: '5.565.3. 2.3.5... 7.565.32 3.2.0...', ba: '0..00.0.', dr: 'k..kk.s.' }],
    shrine: ['Quiet shrine', { bpm: 66, root: 62, sc: INS, w: 'sine', pad: 1, ch: [[0, 7], [0, 7], [5, 12], [0, 7]], mel: '5..4..3. ..2..... 3..4..5. 7.......', ba: '0.......', dr: '' }],
    lullaby: ['Lullaby', { bpm: 84, root: 65, sc: MAJ, w: 'sine', ch: [[0, 4, 7], [5, 9, 12], [0, 4, 7], [7, 11, 14]], mel: '4..4..2. 5..4.... 4..4..7. 6..5..4.', ba: '0..4..4.', dr: '' }],
  };
  function start(tr) {
    const step = 60 / tr.bpm / 2, mel = tr.mel.replace(/ /g, ''), bus = ac.createGain(); bus.connect(musicBus); bus.gain.value = 1;
    let i = 0, next = ac.currentTime + .08; const lead = { sawtooth: .1, square: .08, triangle: .28, sine: .32 }[tr.w];
    const deg = c => { const d = parseInt(c, 36), n = tr.sc.length; return tr.root + tr.sc[d % n] + 12 * Math.floor(d / n); };
    const tick = () => {
      if (next < ac.currentTime - 1) next = ac.currentTime + .05;
      while (next < ac.currentTime + .25) {
        const bar = Math.floor(i / 8) % 4, s = i % 8, ch = tr.ch[bar], c = mel[i % 32], loop = Math.floor(i / 32);
        if (c !== '.' && c && loop % 4 !== 3) { const n = deg(c) + (loop % 4 === 2 ? 12 : 0); tone(bus, next, hz(n), step * 2.4, lead, tr.w); if (tr.pad) tone(bus, next + step * 1.5, hz(n), step * 2, lead * .25, 'sine'); }
        if (s === 0) ch.forEach(n => tone(bus, next, hz(tr.root + n - (tr.pad ? 0 : 12)), step * (tr.pad ? 8.5 : 3), tr.pad ? .08 : .07, 'triangle', 0, tr.pad ? step * 2 : .01));
        else if (!tr.pad && s % 2 === 0) ch.forEach(n => tone(bus, next, hz(tr.root + n), step, .035, 'triangle'));
        const b = tr.ba[s]; if (b !== '.') tone(bus, next, hz(tr.root - 24 + ch[0] % 12 + (b === '4' ? 7 : 0)), step * 1.8, .3, 'triangle');
        const d = tr.dr[s]; if (d === 'k') tone(bus, next, 130, .16, .5, 'sine', 45); if (d === 's') noise(bus, next, .12, .2, 1800, 'highpass'); if (d === 'h') noise(bus, next, .04, .09, 7000, 'highpass');
        i++; next += step;
      }
    };
    tick(); timer = setInterval(tick, 90);
    return { stop() { clearInterval(timer); bus.gain.setTargetAtTime(0, ac.currentTime, .15); setTimeout(() => bus.disconnect(), 900); } };
  }
  async function decode(url) {
    if (!bufs.has(url)) { const b = atob(url.slice(url.indexOf(',') + 1)), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); bufs.set(url, await ac.decodeAudioData(a.buffer)); if (bufs.size > 12) bufs.delete(bufs.keys().next().value); }
    return bufs.get(url);
  }
  async function music(ref, asset) { // ref: "tune:sunny" | "file:<asset id>" | null
    if (ref === wantMusic && playing) return; wantMusic = ref; if (playing) { playing.stop(); playing = null; }
    if (!ref || !on()) return;
    if (ref.startsWith('tune:')) { const t = tunes[ref.slice(5)]; if (t) playing = start(t[1]); return; }
    const url = asset(ref.slice(5)); if (!url) return;
    try { const buf = await decode(url); if (wantMusic !== ref || playing) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf; s.loop = true; s.connect(g).connect(musicBus); s.start(); playing = { stop() { g.gain.setTargetAtTime(0, ac.currentTime, .15); s.stop(ac.currentTime + .8); } }; } catch { }
  }
  async function play(ref, asset) {
    if (!ref || !on()) return;
    if (ref.startsWith('fx:')) { const f = fx[ref.slice(3)]; if (f) f[1](fxBus, ac.currentTime + .02); return; }
    const url = asset(ref.slice(5)); if (!url) return;
    try { const buf = await decode(url), s = ac.createBufferSource(); s.buffer = buf; s.connect(fxBus); s.start(); } catch { }
  }
  const BLIPS = [['off', 'Silent'], ['soft', 'Soft'], ['beep', 'Beep'], ['type', 'Typewriter'], ['bubble', 'Bubbles']];
  function blip(kind, voice = 50) {
    if (!ac || kind === 'off' || muted) return; const t = ac.currentTime, f = 220 * 2 ** (voice / 40) * (.94 + Math.random() * .12);
    if (kind === 'soft') tone(fxBus, t, f, .06, .16, 'triangle'); if (kind === 'beep') tone(fxBus, t, f, .045, .07, 'square'); if (kind === 'bubble') tone(fxBus, t, f, .07, .2, 'sine', f * 1.7); if (kind === 'type') noise(fxBus, t, .025, .25, 2600, 'bandpass');
  }
  return { fx, tunes, BLIPS, on, music, play, blip, get muted() { return muted; }, set muted(v) { muted = v; levels(); }, volumes(v) { Object.assign(vol, v); levels(); }, get current() { return playing && wantMusic; } };
})();
export { Sound };

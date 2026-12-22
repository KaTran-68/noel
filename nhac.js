// Jingle Bells (J. Pierpont, 1857, phạm vi công cộng) tổng hợp bằng Web Audio.
window.Nhac = (() => {
  const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const freq = n => 440 * 2 ** ((SEMI[n[0]] + 12 * (+n[1] + 1) - 69) / 12);
  // nốt:số phách
  const CHORUS = `E5:1 E5:1 E5:2 E5:1 E5:1 E5:2 E5:1 G5:1 C5:1.5 D5:.5 E5:4
    F5:1 F5:1 F5:1.5 F5:.5 F5:1 E5:1 E5:1 E5:.5 E5:.5 E5:1 D5:1 D5:1 E5:1 D5:2 G5:2
    E5:1 E5:1 E5:2 E5:1 E5:1 E5:2 E5:1 G5:1 C5:1.5 D5:.5 E5:4
    F5:1 F5:1 F5:1.5 F5:.5 F5:1 E5:1 E5:1 E5:.5 E5:.5 G5:1 G5:1 F5:1 D5:1 C5:4`;
  const VERSE = `G4:1 E5:1 D5:1 C5:1 G4:4 G4:1 E5:1 D5:1 C5:1 A4:4
    A4:1 F5:1 E5:1 D5:1 B4:4 G5:1 G5:1 F5:1 D5:1 E5:4
    G4:1 E5:1 D5:1 C5:1 G4:4 G4:1 E5:1 D5:1 C5:1 A4:4
    A4:1 F5:1 E5:1 D5:1 G5:1 G5:1 G5:1 G5:1 A5:1 G5:1 F5:1 D5:1 C5:2 G5:2`;
  const BARS = 'CCCCFCDG CCCCFCGC CCCFFGGC CCCFFGGC'.replace(/ /g, '');
  const CHORD = { C: ['C3', 'E4', 'G4'], F: ['F3', 'F4', 'A4'], G: ['G3', 'D4', 'G4'], D: ['D3', 'D4', 'A4'] };
  const BEAT = 60 / 172, LENGTH = BARS.length * 4;

  const events = [];
  let at = 0;
  for (const tok of `${CHORUS} ${VERSE}`.trim().split(/\s+/)) {
    const [n, d] = tok.split(':');
    events.push({ at, kind: 'lead', f: freq(n), d: +d });
    at += +d;
  }
  [...BARS].forEach((c, bar) => {
    const [root, a, b] = CHORD[c];
    for (const o of [0, 2]) events.push({ at: bar * 4 + o, kind: 'bass', f: freq(root), d: 1.6 });
    for (const o of [1, 3]) for (const n of [a, b]) events.push({ at: bar * 4 + o, kind: 'pad', f: freq(n), d: .7 });
    for (const o of [0, 1, 2, 3]) events.push({ at: bar * 4 + o, kind: 'bell', d: .3 });
  });
  events.sort((x, y) => x.at - y.at);

  const TURNS = 2; // số lượt chơi trước khi sang bài kế (khoảng 90 giây)
  let ctx, master, noise, timer, origin, index, loop, muted = false;
  const VOICE = { lead: ['square', .1], bass: ['triangle', .22], pad: ['triangle', .06] };

  function play(e, when) {
    const g = ctx.createGain();
    g.connect(master);
    if (e.kind === 'bell') {
      const src = ctx.createBufferSource(), hp = ctx.createBiquadFilter();
      src.buffer = noise; hp.type = 'highpass'; hp.frequency.value = 7500;
      g.gain.setValueAtTime(.045, when);
      g.gain.exponentialRampToValueAtTime(.0005, when + .11);
      src.connect(hp).connect(g); src.start(when); src.stop(when + .12);
      return;
    }
    const [type, vol] = VOICE[e.kind], len = Math.max(.25, e.d * BEAT * 1.25);
    g.gain.setValueAtTime(.0001, when);
    g.gain.exponentialRampToValueAtTime(vol, when + .008);
    g.gain.exponentialRampToValueAtTime(.0005, when + len);
    const o = ctx.createOscillator();
    o.type = type; o.frequency.value = e.f;
    o.connect(g); o.start(when); o.stop(when + len + .02);
  }

  function schedule() {
    if (loop === TURNS) {
      if (ctx.currentTime < origin + TURNS * LENGTH * BEAT + .6) return;
      api.stop(); api.onend(); return;
    }
    while (loop < TURNS) {
      const e = events[index], when = origin + (loop * LENGTH + e.at) * BEAT;
      if (when > ctx.currentTime + .4) return;
      if (when >= ctx.currentTime - .03) play(e, Math.max(when, ctx.currentTime));
      if (++index === events.length) { index = 0; loop++; }
    }
  }

  const api = {
    onend() {},
    get running() { return !!ctx && ctx.state === 'running'; },
    start() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      // iPhone: cho phép phát cả khi gạt nút im lặng (iOS mới)
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
      if (ctx) { clearInterval(timer); ctx.close(); }
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : .7;
      const soft = ctx.createBiquadFilter();
      soft.type = 'lowpass'; soft.frequency.value = 9000;
      master.connect(soft).connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate * .15, ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      ctx.resume();
      origin = ctx.currentTime + .25; index = 0; loop = 0;
      schedule();
      timer = setInterval(schedule, 100);
    },
    stop() { if (ctx) { clearInterval(timer); ctx.close(); ctx = null; } },
    mute(m) {
      muted = m;
      if (ctx) { master.gain.setTargetAtTime(muted ? 0 : .7, ctx.currentTime, .03); if (!muted) ctx.resume(); }
    },
    hidden(h) { if (ctx) h ? ctx.suspend() : ctx.resume(); },
    beats: { lead: at, total: LENGTH },
  };
  return api;
})();

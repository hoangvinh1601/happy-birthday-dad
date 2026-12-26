// Nhạc nền và tiếng động tự tạo bằng Web Audio, không dùng tệp nào. Giai điệu sinh nhật là bài dân gian đã hết bản quyền.
window.makeSound = () => {
  let ac, bus, out, rainG, purrG, muted = false, score = null, tune = false, tick = 0, hb = 0, next = 0, pace = 1, song = null, songOn = false;
  const HB = [[67, 3], [67, 1], [69, 4], [67, 4], [72, 4], [71, 8], [67, 3], [67, 1], [69, 4], [67, 4], [74, 4], [72, 8], [67, 3], [67, 1], [79, 4], [76, 4], [72, 4], [71, 4], [69, 4], [77, 3], [77, 1], [76, 4], [72, 4], [74, 4], [72, 12]];
  const CH = [48, 48, 43, 43, 43, 43, 48, 48, 48, 48, 41, 41, 48, 43, 48, 48, 48], at = {}; let len = 0; for (const [m, d] of HB) { at[len] = m; len += d; }
  const SCORE = {
    wonder: { c: [[48, 55, 64, 67], [45, 52, 60, 64], [41, 48, 57, 60], [43, 50, 59, 62]], g: .7, step: 2 }, play: { c: [[48, 55, 64, 67], [43, 50, 59, 62], [45, 52, 60, 64], [41, 48, 57, 60]], g: .85, step: 1 },
    storm: { c: [[38, 45, 53, 57], [41, 48, 53, 57], [34, 41, 50, 53], [33, 40, 49, 52]], g: .8, step: 2, drum: 1 }, awe: { c: [[45, 52, 57, 64], [41, 48, 57, 60]], g: .55, step: 3 },
    father: { c: [[41, 48, 57, 60], [43, 50, 59, 62], [48, 55, 64, 67], [45, 52, 60, 64]], g: 1, step: 1 },
  };
  const note = (m, t, l, v, type = "sine", a = .01) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = 440 * 2 ** ((m - 69) / 12); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0004, t + l); o.connect(g).connect(bus); o.start(t); o.stop(t + l); };
  const piano = (m, t, v) => { note(m, t, 2.6, v); note(m + 12, t, 1.4, v * .3); note(m + 24, t, .6, v * .1); };
  const noise = s => { const b = ac.createBuffer(1, ac.sampleRate * s, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; };
  const loop = (freq, q, type) => { const r = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); g.gain.value = 0; r.buffer = noise(4); r.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; r.connect(f).connect(g).connect(bus); r.start(); return g; };
  const boom = (t, v, f = 60) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(f * 1.8, t); o.frequency.exponentialRampToValueAtTime(f * .6, t + .5); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + 1.4); o.connect(g).connect(bus); o.start(t); o.stop(t + 1.5); };
  const beat = t => {
    if (tune) { const n = hb++ % (len + 6), m = at[n]; if (m) { piano(m, t, .17); note(m + 12, t, 1.2, .06, "triangle"); } if (n % 4 === 0 && n < len) { const c = CH[Math.min(CH.length - 1, n / 6 | 0)]; note(c, t, 1.3, .12, "triangle"); } if (n % 4 === 2) { note(60, t, .3, .03, "triangle"); note(64, t, .3, .03, "triangle"); } return; }
    const s = SCORE[score]; if (!s) return; const n = tick % 16, ch = s.c[Math.floor(tick / 16) % s.c.length], v = s.g;
    if (n === 0) { ch.forEach(m => { note(m, t, 5.4, .05 * v, "triangle", 1.4); note(m + 12.04, t, 5, .016 * v, "sawtooth", 2); }); note(ch[0] - 12, t, 4, .12 * v, "sine", .05); }
    if (n % s.step === 0) piano(ch[[0, 1, 2, 3, 2, 1, 3, 2][n / s.step % 8 | 0]] + 12, t, (.05 + .03 * (n === 0)) * v);
    if (score === "father" && n % 8 === 0) piano(ch[(tick / 8 | 0) % 3 + 1] + 24, t, .055);
    if (s.drum && (n === 0 || n === 6 || n === 8)) boom(t, .16);
  };
  const S = {
    start() { // gọi trong lúc người xem bấm nút, trình duyệt mới cho phát tiếng
      if (ac) return ac.resume(); ac = new (window.AudioContext || window.webkitAudioContext)(); bus = ac.createGain(); out = ac.createGain(); const lim = ac.createDynamicsCompressor(), wet = ac.createConvolver(), wg = ac.createGain(), imp = ac.createBuffer(2, ac.sampleRate * 3, ac.sampleRate);
      for (let c = 0; c < 2; c++) { const d = imp.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; } wet.buffer = imp; wg.gain.value = .5; bus.gain.value = .8; bus.connect(lim); bus.connect(wet).connect(wg).connect(lim); lim.connect(out).connect(ac.destination);
      rainG = loop(1500, .4, "bandpass"); purrG = loop(120, 1.2, "lowpass"); const lfo = ac.createOscillator(), lg = ac.createGain(), am = ac.createGain(); lfo.frequency.value = 23; lg.gain.value = .5; am.gain.value = .5; lfo.connect(lg).connect(am.gain); purrG.disconnect(); purrG.connect(am).connect(bus); lfo.start();
      next = ac.currentTime + .1; setInterval(() => { if (ac.state !== "running") return; if (next < ac.currentTime) next = ac.currentTime + .05; while (next < ac.currentTime + .3) { beat(next); next += (tune ? .21 : .25) / pace; tick++; } }, 100);
    },
    score(k) { score = k; }, rate(r) { pace = r; }, tune(on) { if (on && !tune) hb = 0; tune = on; },
    rain(v) { if (ac) rainG.gain.setTargetAtTime(v, ac.currentTime, .4); }, purr(v) { if (ac) purrG.gain.setTargetAtTime(v, ac.currentTime, .6); },
    burst(v, f = 1600, l = 1.5) { if (!ac) return; const t = ac.currentTime, s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise(l + .1); q.type = "lowpass"; q.frequency.setValueAtTime(f, t); q.frequency.exponentialRampToValueAtTime(70, t + l * .9); g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(v, t + Math.min(.4, l * .08)); g.gain.exponentialRampToValueAtTime(.001, t + l); s.connect(q).connect(g).connect(bus); s.start(); },
    bird() { if (!ac) return; let t = ac.currentTime; for (let i = 0, n = 2 + Math.random() * 3; i < n; i++) { const o = ac.createOscillator(), g = ac.createGain(), f = 2300 + Math.random() * 1500; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * (1.15 + Math.random() * .3), t + .07); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.022, t + .02); g.gain.exponentialRampToValueAtTime(.0004, t + .12); o.connect(g).connect(bus); o.start(t); o.stop(t + .13); t += .13 + Math.random() * .08; } },
    ding() { if (ac) [72, 76, 79, 84].forEach((m, i) => note(m, ac.currentTime + i * .09, 1.4, .09)); },
    pop(n = 1) { if (ac) for (let i = 0; i < n; i++) { const t = ac.currentTime + i * .07, o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(420 + Math.random() * 300, t); o.frequency.exponentialRampToValueAtTime(1100 + Math.random() * 500, t + .06); g.gain.setValueAtTime(.09, t); g.gain.exponentialRampToValueAtTime(.0005, t + .12); o.connect(g).connect(bus); o.start(t); o.stop(t + .13); } }, whoosh() { S.burst(.16, 5200, .4); }, boing() { if (!ac) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = "triangle"; o.frequency.setValueAtTime(180, t); for (let i = 1; i < 9; i++) o.frequency.linearRampToValueAtTime(i % 2 ? 420 - i * 22 : 200, t + i * .055); g.gain.setValueAtTime(.13, t); g.gain.exponentialRampToValueAtTime(.0005, t + .5); o.connect(g).connect(bus); o.start(t); o.stop(t + .52); },
    song: url => { song = new Audio(url); song.preload = "auto"; song.loop = true; song.muted = true; const a = song; a.play().then(() => { if (!songOn) { a.pause(); a.currentTime = 0; } a.muted = muted; }).catch(() => { a.muted = muted; }); }, hasSong: () => !!song,
    async playSong() { if (!song) return false; songOn = true; song.muted = muted; try { await song.play(); return true; } catch { songOn = false; return false; } }, stopSong() { songOn = false; if (song) { song.pause(); song.currentTime = 0; } },
    mute(m) { muted = m; if (out) out.gain.setTargetAtTime(m ? 0 : 1, ac.currentTime, .08); if (song) song.muted = m; }, pause(p) { ac && (p ? ac.suspend() : ac.resume()); if (songOn) p ? song.pause() : song.play().catch(() => {}); },
  };
  return S;
};

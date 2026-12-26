{
const $ = i => document.getElementById(i), B = document.body, D = window.DATA, { min, max, sin, PI } = Math, pause = ms => new Promise(r => setTimeout(r, ms));
const M = { videos: new Set(), finale: new Set(), photos: [], music: "" }, vids = {};
let film = null, snd, fx, mode = "poster", T = 0, clock = 0, paused = false, muted = false, waiter = null, skipper = null, line = "", bigText = "", yt = null, playing = [], rate = 1, jump = null, autoPaused = false, chap = 0;
const RATES = [1, 1.5, 2], STOP = {};
const mark = i => $(i).classList;

// ---------- Tìm ảnh, video, nhạc ----------
const base = p => String(p?.file ?? p?.src ?? p).split("/").pop(), idOf = p => base(p).replace(/\.\w+$/, "");
const hasVideo = url => new Promise(r => { const v = document.createElement("video"), end = ok => { v.onloadedmetadata = v.onerror = null; v.removeAttribute("src"); v.load(); r(ok); }; v.preload = "metadata"; v.muted = true; v.onloadedmetadata = () => end(true); v.onerror = () => end(false); setTimeout(() => end(false), 15000); v.src = url; });
const loadImage = url => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = url; });
const findMedia = async () => {
  const j = await fetch("media/media.json", { cache: "no-cache" }).then(r => r.ok ? r.json() : null).catch(() => null);
  for (const [dir, k] of [["videos", "videos"], ["finale", "finale"]]) for (const p of j?.[k] ?? []) M[k].add(idOf(p));
  if (j?.music) M.music = "media/music/" + base(j.music);
  // Tệp mới chép vào mà media.json chưa kịp ghi thì vẫn tự nhận
  const probe = (k, id) => M[k].has(id) || hasVideo(`media/${k}/${id}.mp4`).then(ok => ok && M[k].add(id));
  const later = Promise.all([...D.kids.flatMap(k => [probe("videos", k.id), probe("finale", k.id)]), probe("videos", D.last), M.music || hasVideo("media/music/hbbd.mp3").then(ok => { if (ok) M.music = "media/music/hbbd.mp3"; })]);
  if (j?.photos) M.photos = (await Promise.all(j.photos.map(p => loadImage("media/photos/" + base(p))))).filter(Boolean); else for (let i = 1, im; i < 100 && (im = await loadImage(`media/photos/${String(i).padStart(2, "0")}.jpg`)); i++) M.photos.push(im);
  await Promise.race([later, pause(6000)]);
};
const video = (dir, id, copy = "") => vids[dir + id + copy] ??= Object.assign(document.createElement("video"), { src: `media/${dir}/${id}.mp4`, preload: "none", playsInline: true });

// ---------- Cảnh dựng sẵn: phim truyện và tranh nền ----------
const LAN = 7, pic = n => `media/phim/${n}.jpg?v=${LAN}`; // tăng LAN mỗi lần đổi phim để máy không chiếu bản cũ đã lưu
let scene = "";
const canh = (n, cls = "") => { // đổi tranh nền, tranh cũ mờ dần
  if (scene === n + cls) return; scene = n + cls; const old = [...$("canh").querySelectorAll("img")]; for (const o of old) { o.classList.add("tat"); setTimeout(() => o.remove(), 1000); }
  if (n) { const im = new Image(); im.alt = ""; im.className = cls; im.src = pic(n); $("canh").append(im); }
};
const PHIM = { cut: [0, 7.2, 11.4, 15.8, 20.2, 24.825, 29.825, 36.825, 43.425, 49.625, 54.625, 61.225, 65.025, 70.225], end: 78.225 };
const makeFilm = () => { const tall = innerHeight > innerWidth, v = $("truyen"); v.muted = v.defaultMuted = true; v.mute = true; v.playsInline = true; v.preload = "auto"; v.src = `media/phim/truyen${tall ? "-dung" : ""}.mp4?v=${LAN}`; v.load(); return vids.truyen = film = v; };

// ---------- Đồng hồ và lời kể ----------
let broke, breakP; const arm = () => { breakP = new Promise(r => { broke = r; }); }; arm();
const w = p => Promise.race([p, breakP]).then(r => { if (jump) throw STOP; return r; }); // bấm qua đoạn khác thì mọi chỗ đang chờ dừng ngay
const until = t => w(new Promise(r => { waiter = { t, r }; })), done = () => { const w = waiter; waiter = null; w?.r(); };
const go = m => { mode = m; T = 0; };
const say = tx => { if (tx !== line) { line = tx; if (tx) $("cap").textContent = tx; mark("cap").toggle("on", !!tx); } };
const big = (h, p = "", cls = "") => { const k = h + p; if (k !== bigText) { bigText = k; if (h || p) { $("big").children[0].textContent = p; $("big").children[1].textContent = h; $("big").className = cls; void $("big").offsetWidth; } mark("big").toggle("on", !!k); } };
const cues = [[0, () => snd.score("wonder")], [1.5, () => snd.bird()], [3.6, () => snd.bird()], [6, () => snd.bird()], [7.2, () => snd.score("play")], [9, () => snd.bird()], [12.6, () => snd.pop(2)], [17, () => snd.pop(3)], [20.5, () => snd.pop(3)], [21.6, () => snd.bird()], [23.2, () => snd.pop(4)], [25.625, () => snd.bird()], [28.025, () => snd.bird()],
  [29.625, () => { snd.score("storm"); snd.rain(.26); }], [30.325, () => snd.burst(.9)], [31.625, () => snd.burst(.8)], [33.225, () => snd.burst(.45)], [34.825, () => snd.rain(.12)], [36.825, () => { snd.rain(0); snd.score("wonder"); }], [37.625, () => snd.burst(.95, 260, 5)], [43.425, () => snd.score("awe")], [46.025, () => { snd.burst(.5, 420, 3); snd.ding(); }], [47.625, () => snd.ding()], [49.625, () => snd.purr(1.1)], [51.625, () => snd.ding()],
  [54.625, () => { snd.score("father"); snd.purr(.6); }], [60.625, () => snd.purr(0)], [61.225, () => snd.burst(.5, 3200, 2.4)], [65.025, () => { snd.burst(1, 420, 4); snd.burst(.6, 2200, 2.5); }], [65.925, () => snd.burst(.4, 1800, 1.2)], [66.525, () => snd.burst(.4, 1500, 1.2)], [67.325, () => snd.burst(.4, 1900, 1.2)], [67.925, () => snd.burst(.35, 1600, 1.2)], [68.725, () => snd.burst(.35, 1800, 1.2)], [70.225, () => snd.ding()]];
let cue = 0, last = 0;
const frame = now => {
  requestAnimationFrame(frame); const raw = min(.1, (now - last) / 1000), dt = raw * rate; last = now; if (paused) return; clock += dt; fx.step(dt); if (mode === "story") T = film.currentTime; else if (mode !== "poster") T += dt;
  if (mode === "story") {
    while (cue < cues.length && T >= cues[cue][0]) { if (T - cues[cue][0] < 1.5 || /score|rain\(0|purr/.test(cues[cue][1])) cues[cue][1](); cue++; }
    say(D.lines.find(([a, b]) => T >= a && T < b)?.[2] ?? ""); const b = [D.ahhh, D.sieu].find(([a, z]) => T >= a && T < z); b ? big(b[2], b[3], b === D.ahhh ? "low" : "phai") : big("");
  }
  if (mode === "photos") flow(T);
  if (cur && fx.tick(cur)) skipper?.();
  if (waiter && T >= waiter.t) done();
};

// ---------- Dòng ảnh ----------
let cards = [], gap = 1.8; const LIFE = 4.4;
const layPhotos = () => {
  const sizes = im => im.naturalWidth < 500 ? .5 : 1, vw = innerWidth, vh = innerHeight, tall = vh > vw, list = [...M.photos]; let hero = -1; list.forEach((im, i) => { if (sizes(im) === 1) hero = i; });
  gap = max(.55, min(1.9, 24 / max(1, list.length))); $("photos").replaceChildren();
  cards = list.map((im, i) => { const a = im.naturalWidth / im.naturalHeight, k = sizes(im), H = vh * (tall ? .5 : .66) * (k < 1 ? .42 : 1), Wd = vw * (tall ? .8 : .52) * (k < 1 ? .6 : 1), h = min(H, Wd / a, k < 1 ? im.naturalHeight * 1.1 : 1e4), el = im.cloneNode(); el.alt = ""; el.style.width = h * a + "px"; el.style.height = "auto"; el.style.marginLeft = -h * a / 2 + "px"; el.style.marginTop = -h / 2 + "px"; $("photos").append(el); return { el, i, hero: i === hero, small: k < 1, side: i % 2 ? 1 : -1, r: (i * 37 % 9 - 4) * .9 }; });
};
const photosEnd = () => cards.length ? (cards.length - 1) * gap + LIFE + 2.6 : 5;
const flow = t => {
  const vw = innerWidth, vh = innerHeight, tall = vh > vw;
  for (const c of cards) {
    const hold = c.hero || c.small && c.i > cards.findIndex(k => k.hero), u = max(0, (t - c.i * gap) / LIFE), a = min(1, u / .42), e = 1 - (1 - a) ** 3, out = hold ? 0 : max(0, (u - .62) / .38), o = out * out; let x = c.side * vw * (tall ? .05 : .17), y = tall ? c.side * vh * .1 : 0; if (c.hero) { x *= 1 - e; y *= 1 - e; } else if (hold) { x = vw * (tall ? .2 : .33); y = vh * (tall ? .22 : .2); }
    c.el.style.opacity = u <= 0 || u > 1 && !hold ? 0 : min(1, u * 5) * (1 - max(0, (out - .7) / .3)); c.el.style.zIndex = hold && c.small ? 60 : hold ? 50 : c.i;
    c.el.style.transform = `translate3d(${x * (1 + 2.6 * o) + sin(t * .7 + c.i) * 6}px,${y * (1 + 1.6 * o) + sin(t * .9 + c.i * 2) * 6}px,${-3600 * (1 - e) + u * 60 + o * 760}px) rotateZ(${c.r * (c.hero ? .3 : 1)}deg) rotateY(${-c.side * (hold ? 0 : 9) * (1 + o * 2)}deg)`;
  }
  const end = photosEnd(), h = end / 2; say(t > .6 && t < h - .4 ? D.photoLines[0] : t > h && t < end - .5 ? D.photoLines[1] : "");
};

// ---------- Video ----------
const askTap = () => new Promise(r => { $("tap").hidden = false; mark("hud").add("stay"); const end = () => { $("tap").hidden = true; mark("hud").remove("stay"); r(); }; $("tap").onclick = end; breakP.then(end); });
const start = async v => { v.playbackRate = v.defaultPlaybackRate = rate; v.muted = muted || v.mute === true; try { await v.play(); } catch (e) { if (e.name !== "NotAllowedError") throw e; await askTap(); await v.play(); } };
const ended = v => new Promise(r => { let still = 0, at = -1; const t = setInterval(() => { if (paused) return; if (v.ended || v.error) return end(); still = v.currentTime === at ? still + 1 : 0; at = v.currentTime; if (still > 40) end(); }, 300), end = () => { clearInterval(t); skipper = null; r(); }; skipper = end; });
const fit = v => { const a = (v.videoWidth || 16) / (v.videoHeight || 9), wide = innerWidth > innerHeight * 1.15, sideBySide = wide && a < 1, H = innerHeight - 188 - (yt?.className && !wide ? 214 : 0), w = min(innerWidth * (sideBySide ? .5 : .92), H * a, 1700, (v.videoWidth || 1700) * 1.7); $("frame").style.width = w + "px"; $("frame").style.height = w / a + "px"; mark("show").toggle("beside", sideBySide); fx.fit(); };
let cur = null; addEventListener("resize", () => { cur && fit(cur); mode === "photos" && layPhotos(); });
const project = async (v, name, role, id) => { // chiếu một video tới hết
  v.preload = "auto"; v.currentTime = 0; cur = v; playing = [v]; if (v.readyState < 1) { v.load(); await w(Promise.race([new Promise(r => { v.onloadedmetadata = v.onerror = r; }), pause(15000)])); } if (v.error || !v.videoWidth) { cur = null; playing = []; return false; }
  const cam = document.createElement("div"), ov = document.createElement("div"); cam.className = "cam"; ov.className = "ov"; cam.append(v, ov); $("frame").replaceChildren(cam);
  $("plate").children[0].textContent = name; $("plate").children[1].textContent = role; $("show").hidden = false; big(""); say(""); B.classList.add("dim"); fit(v); fx.load(v, id, { name, role }, cam, ov);
  await w(start(v).catch(() => {})); await w(ended(v)); hideShow(); return true;
};
const hideShow = () => { cur?.pause(); fx.clear(); cur = null; playing = []; $("show").hidden = true; B.classList.remove("dim"); };

// ---------- Nhiều khung hình cùng chúc một lúc ----------
const confetti = () => { const c = $("confetti"), x = c.getContext("2d"), P = Array.from({ length: 130 }, () => ({ x: Math.random(), y: -Math.random(), v: .1 + Math.random() * .16, s: 5 + Math.random() * 8, p: Math.random() * 9, c: ["#ffc861", "#ff7b6b", "#7fd3c7", "#fff3dd", "#f3a6c0"][Math.random() * 5 | 0] })); c.hidden = false; let l = performance.now(); const f = n => { if (c.hidden) return; const d = min(.05, (n - l) / 1000); l = n; if (c.width !== innerWidth) { c.width = innerWidth; c.height = innerHeight; } x.clearRect(0, 0, c.width, c.height); for (const p of P) { p.y += p.v * d; if (p.y > 1.05) p.y = -.05; p.p += d * 3; x.save(); x.translate((p.x + sin(p.p) * .012) * c.width, p.y * c.height); x.rotate(p.p); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 3 * Math.cos(p.p * 1.7), p.s, p.s * .66 * Math.cos(p.p * 1.7)); x.restore(); } requestAnimationFrame(f); }; requestAnimationFrame(f); };
const wall = async () => {
  go("wall"); say(""); big(""); snd.score(null); const clips = [];
  $("grid").replaceChildren(...[...D.kids, { name: "Cha", id: "_cha" }].map((k, i) => { const f = document.createElement("figure"), n = document.createElement("figcaption"); n.textContent = k.name; f.style.setProperty("--i", i); const lend = window.DIEM_NHAN.muon[k.id]; if (M.finale.has(k.id) || lend && M.videos.has(k.id)) { const v = M.finale.has(k.id) ? video("finale", k.id) : video("videos", k.id, "wall"); v.lend = M.finale.has(k.id) ? null : lend; v.preload = "auto"; v.currentTime = 0; clips.push(v); f.append(v, n); } else { const im = new Image(); im.alt = ""; im.src = pic("o-" + (k.animal ?? "cha")); f.append(im, n); } return f; }));
  await w(Promise.race([Promise.all(clips.map(v => v.readyState > 3 || new Promise(r => { v.oncanplaythrough = v.onerror = r; v.load(); }))), pause(8000)]));
  $("wall").hidden = false; confetti(); snd.ding(); snd.burst(.25, 2500, .8); playing = clips;
  // Ai cũng có giây cất lời riêng (from) và giây hết câu (to): canh cho mọi người nói cùng lúc, hết câu thì tắt tiếng người đó
  const N = window.DIEM_NHAN.noi, ok = clips.filter(v => !v.error), own = ok.filter(v => !v.lend), from = v => v.lend?.[0] ?? N[idOf(v.src)] ?? N.macdinh, to = v => v.lend?.[1] ?? 99, lead = max(0, ...ok.map(from)), len = max(4, ...own.map(v => (v.duration || 0) - from(v) + lead));
  const tick = setInterval(() => { for (const v of ok) if (v.lend && !v.paused && v.currentTime > to(v)) v.muted = true; }, 100);
  try {
    const t0 = T; let round = 0;
    if (ok.length) do {
      const t1 = T; await Promise.all(ok.map(async v => { v.pause(); v.currentTime = max(0, from(v) - lead); v.defaultPlaybackRate = v.playbackRate = rate; v.go = lead - from(v); v.on = false; }));
      const cueIn = setInterval(() => { if (!paused) for (const v of ok) if (!v.on && T - t1 >= v.go) { v.on = true; start(v).catch(() => { v.muted = true; v.play().catch(() => {}); }); } }, 40);
      try { fx.phao(round ? 120 : 200); snd.ding(); await until(t1 + len); } finally { clearInterval(cueIn); }
    } while (++round < 2); else { snd.tune(true); await until(12); }
    await until(T + 1.2);
  } finally { clearInterval(tick); hideWall(); }
};
const hideWall = () => { snd.tune(false); playing.forEach(v => v.pause()); playing = []; $("wall").hidden = true; $("confetti").hidden = true; };

// ---------- Bài hát sinh nhật: mp3 của nhà, hoặc YouTube hiện rõ trên trang, hoặc bản hoà tấu media/nhac/hbd.m4a ----------
let songId = 0;
const cmd = f => yt?.contentWindow?.postMessage(JSON.stringify({ event: "command", func: f, args: [] }), "*");
const birthdaySong = async () => {
  const n = ++songId, mine = async () => { if (!await snd.playSong() && n === songId) snd.tune(true); }; // bản hoà tấu của trang, rồi mới tới giai điệu tự chơi
  if (M.music && await snd.playSong()) return;
  if (!D.youtube || !/^http/.test(location.protocol)) return mine();
  yt = Object.assign(document.createElement("iframe"), { id: "yt", title: "Khúc hát mừng sinh nhật", allow: "autoplay; encrypted-media", referrerPolicy: "strict-origin-when-cross-origin", src: `https://www.youtube.com/embed/${D.youtube}?autoplay=1&enablejsapi=1&playsinline=1&rel=0&origin=${encodeURIComponent(location.origin)}` });
  const me = yt, off = () => { me.remove(); if (yt === me) { yt = null; mine(); } cur && fit(cur); }; let sung = false, wait = 0; yt.onload = () => yt?.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: 1 }), "*");
  addEventListener("message", e => { if (!yt || e.source !== yt.contentWindow) return; let d; try { d = JSON.parse(e.data); } catch { return; } if (d.event === "onError") return off(); if (d.info?.playerState === 1) { sung = true; me.className = "hat"; cur && fit(cur); } if (muted) cmd("mute"); });
  B.append(yt); cur && fit(cur); const t = setInterval(() => { if (yt !== me || sung) return clearInterval(t); if (!paused && ++wait >= 10) { clearInterval(t); off(); } }, 500); // khung YouTube chỉ hiện khi bài hát đã phát, 5 giây chưa phát thì đổi sang nhạc của trang
};
const stopSong = () => { songId++; snd.stopSong(); snd.tune(false); yt?.remove(); yt = null; };

// ---------- Cả bộ phim ----------
const reset = () => { for (const i of ["end", "again", "photos", "tap"]) $(i).hidden = true; mark("hud").remove("stay"); $("pause").hidden = false; hideShow(); hideWall(); stopSong(); B.classList.remove("dim", "story"); film?.pause(); $("truyen").hidden = true; canh(""); big(""); say(""); snd.rain(0); snd.purr(0); waiter = skipper = null; };
const kid = (k, i) => async () => {
  const have = M.videos.has(k.id), nx = D.kids.slice(i + 1).find(n => M.videos.has(n.id)); if (have) video("videos", k.id).preload = "auto"; if (nx) video("videos", nx.id).preload = "metadata";
  snd.score("play"); snd.ding(); go("kid"); canh("ban-" + k.animal, "ban"); big(k.name, k.role, "side"); say(i ? "" : D.kidsLine); await until(have ? 3 : 2); if (have) { snd.score(null); if (await project(video("videos", k.id), k.name, k.role, k.id)) return; } say(D.waiting.replace("{name}", k.name)); await until(have ? 5 : 4.6);
};
const CH = () => [
  film && { name: "Ngọn núi to ơi là to", run: async at => { go("story"); film.hidden = false; seek(at ?? 0); playing = [film]; await w(start(film)); await w(ended(film)); } },
  { name: "Cha qua năm tháng", run: async () => { snd.score("father"); layPhotos(); go("photos"); canh("nui", "mo"); $("photos").hidden = !cards.length; await until(photosEnd()); } },
  ...D.kids.map((k, i) => ({ name: k.name, run: kid(k, i) })),
  { name: "Cả nhà cùng chúc", run: async () => { snd.score("father"); go("party"); canh("tiec", "giua"); fx.phao(140); const l = setInterval(() => mode === "party" && say(T > 5 ? D.partyLine : ""), 200); try { await until(8.5); } finally { clearInterval(l); } await wall(); } },
  { name: "Bí mật", run: async () => { snd.score(null); go("black"); big(D.fakeEnd); await until(2.6); big(""); await until(3.2); snd.ding(); big(D.secret[0]); await until(5.8); big(""); await until(6.3); } },
  { name: "Nghệ sĩ của nhà mình", secret: true, run: async () => { snd.score(null); birthdaySong(); go("stage"); canh("san-khau", "giua"); fx.phao(160); await until(2.4); big(D.secret[1], "", "phai nho"); await until(6.5); const v = M.videos.has(D.last) && video("videos", D.last); if (v) { v.mute = v.muted = true; v.defaultMuted = true; await project(v, "Cha", "Nghệ sĩ của nhà mình", D.last); } } },
  { name: "Thương chúc cha", run: async () => { go("end"); canh(innerHeight > innerWidth ? "tiec" : "ket", "ket"); fx.phao(160); $("wish").textContent = D.wish; $("from").textContent = "Thương chúc cha: " + D.kids.map(k => k.name).join(", "); $("end").hidden = false; $("again").hidden = false; $("pause").hidden = true; await until(1e9); } },
].filter(Boolean);
let chapters = [];
const seek = t => { // tới giây t của câu chuyện, bật lại đúng nhạc và mưa của chỗ đó
  film.currentTime = t; T = t; cue = cues.findIndex(c => c[0] >= t); if (cue < 0) cue = cues.length; snd.rain(0); snd.purr(0); snd.score(null); for (const c of cues.slice(0, cue)) if (/score|rain|purr/.test(c[1])) c[1]();
};
const run = async (i = 0, at) => {
  chapters = CH(); $("doan").replaceChildren(...chapters.map((c, k) => { const b = document.createElement("button"); b.title = c.secret && !seen ? "?" : c.name; b.setAttribute("aria-label", b.title); b.onclick = () => leap(k); return b; }));
  while (i < chapters.length) {
    chap = i; if (chapters[i].secret) seen = true; [...$("doan").children].forEach((b, k) => { b.className = k < i ? "qua" : k === i ? "day" : ""; }); $("ten-doan").textContent = `${i + 1}/${chapters.length}  ${chapters[i].name}`; reset();
    try { await chapters[i].run(at); at = undefined; i++; } catch (e) { if (e !== STOP) console.error(e); if (jump) { ({ i, at } = jump); jump = null; arm(); } else i++; }
  }
};
let seen = false;
const leap = (i, at) => { if (paused) setPause(false); jump = { i: max(0, min(chapters.length - 1, i)), at }; waiter = null; broke(); };
const next = () => { if (mode === "poster") return; if (mode === "story") { const c = PHIM.cut.find(c => c > T + .3); if (c) { if (paused) setPause(false); return seek(c); } } leap(chap + 1); };
const back = () => { // vừa vào đoạn thì lùi về đoạn trước, đang giữa đoạn thì xem lại từ đầu đoạn
  if (mode === "poster") return; if (mode === "story") { const L = PHIM.cut.filter(c => c < T - 2.5); if (paused) setPause(false); return seek(L.at(-1) ?? 0); }
  if ((cur ? cur.currentTime + 3 : T) > 5 && mode !== "end") return leap(chap); leap(chap - 1, film && chap === 1 ? PHIM.cut.at(-1) : undefined);
};
const setRate = r => { rate = r; $("toc").textContent = "Tốc độ " + String(r).replace(".", ",") + "x"; mark("toc").toggle("nhanh", r > 1); snd.rate(r); fx.rate(r); for (const v of Object.values(vids)) v.playbackRate = v.defaultPlaybackRate = r; };
const setPause = p => { if (mode === "poster" || mode === "end" || p === paused) return; paused = p; $("pause").textContent = p ? "Chiếu tiếp" : "Tạm dừng"; mark("hud").toggle("stay", p); snd.pause(p); fx.pause(p); cmd(p ? "pauseVideo" : "playVideo"); for (const v of playing) p ? v.pause() : v.ended || v.on === false || v.play().catch(() => {}); };
const full = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});
$("start").onclick = () => { snd.start(); snd.song(M.music || "media/nhac/hbd.m4a"); for (const k of ["videos", "finale"]) for (const id of M[k]) video(k, id).load(); mark("intro").add("gone"); $("intro").style.opacity = 0; setTimeout(() => $("intro").hidden = true, 1200); B.classList.remove("pre"); wake(); run(); };
$("skip").onclick = next; $("prev").onclick = back; $("toc").onclick = () => setRate(RATES[(RATES.indexOf(rate) + 1) % RATES.length]); $("again").onclick = () => leap(0); $("pause").onclick = () => setPause(!paused);
$("snd").onclick = () => { muted = !muted; $("snd").textContent = muted ? "Bật tiếng" : "Tắt tiếng"; snd.mute(muted); cmd(muted ? "mute" : "unMute"); for (const v of Object.values(vids)) v.muted = muted || v.mute === true; };
$("fs").hidden = !document.fullscreenEnabled; $("fs").onclick = full;
addEventListener("keydown", e => { if (e.target.closest?.("button")) return; if (mode === "poster") { if ((e.key === " " || e.key === "Enter") && !$("start").hidden) $("start").click(); } else if (e.key === " ") { e.preventDefault(); setPause(!paused); } else if (e.key === "ArrowRight") next(); else if (e.key === "ArrowLeft") back(); else if (e.key >= "1" && e.key <= "3") setRate(RATES[e.key - 1]); else if (e.key === "f") full(); });
document.addEventListener("visibilitychange", () => { if (document.hidden) { if (!paused) { setPause(true); autoPaused = paused; } } else if (autoPaused) { autoPaused = false; setPause(false); } }); // quay lại trang thì tự chiếu tiếp
let idle; const wake = () => { B.classList.remove("idle"); clearTimeout(idle); idle = setTimeout(() => mode !== "poster" && mode !== "end" && B.classList.add("idle"), 2600); }; for (const e of ["pointermove", "pointerdown", "keydown"]) addEventListener(e, wake);

// ---------- Mở trang ----------
(async () => {
  B.classList.add("pre"); snd = makeSound(); fx = makeFx(snd); let n = 0; const media = findMedia(), step = async s => { $("load").textContent = s + "…"; $("prog").children[0].style.width = min(96, 4 + ++n * 12) + "%"; await pause(30); };
  await Promise.all([document.fonts.load('700 40px "Playfair Display"', "CHA NÚI ơ"), document.fonts.load('600 17px "Be Vietnam Pro"', "ươ"), document.fonts.load('700 90px "Amatic SC"', "CHÚC ươ"), document.fonts.load('90px "Paytone One"', "Yêu")]).catch(() => {});
  canh("nui"); await step("Đang vẽ khu rừng"); const v = makeFilm(); // chờ phim tải đủ để chạy liền mạch, tối đa 12 giây
  const bar = setInterval(() => { const b = v.buffered; $("prog").children[0].style.width = 16 + 80 * min(1, b.length ? b.end(b.length - 1) / 30 : 0) + "%"; }, 200);
  await Promise.race([new Promise(r => { v.oncanplaythrough = r; v.onerror = () => { film = null; r(); }; }), pause(12000)]); clearInterval(bar); if (v.error) film = null; await step("Đang gọi cả đàn tới");
  for (const n of [...D.kids.map(k => "ban-" + k.animal), "tiec", "san-khau", "ket"]) new Image().src = pic(n);
  await media; $("prog").hidden = true; $("load").textContent = "Một câu chuyện nhỏ cả nhà làm tặng cha. Cha bật loa lên rồi bấm nút nhé."; $("start").hidden = false; requestAnimationFrame(t => { last = t; frame(t); });
  window.phim = { stop: 0, to: t => { mode === "story" ? seek(t) : T = t; }, leap, next, back, setRate, get chap() { return chap; }, get cur() { return cur; }, get state() { return { mode, T, scene }; }, M, vids, fx }; // dùng khi kiểm tra
})();
}

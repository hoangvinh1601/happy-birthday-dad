// Rạp chiếu: 6 phần phim 3D, ảnh thật, 7 lời chúc, cả nhà cùng chúc, bí mật cuối.
{
const $ = i => document.getElementById(i), B = document.body, N = window.NOI, PH = window.PHIM, DN = window.DIEM_NHAN, { min, max, sin, PI } = Math, pause = ms => new Promise(r => setTimeout(r, ms)), mark = i => $(i).classList;
const LAN = 1; // tăng mỗi lần thay tệp phim, tranh, nhạc để máy không dùng bản cũ đã lưu
const G = "../media/", pic = n => `phim/${n}.jpg?v=${LAN}`, RATES = [1, 1.5, 2], STOP = {};
let snd, fx, mode = "poster", T = 0, paused = false, muted = false, waiter = null, skipper = null, yt = null, playing = [], rate = 1, jump = null, autoPaused = false, chap = 0, part = null, film = null, cur = null, chapters = [], seen = false, stuck = 0;

// ---------- Tệp ----------
const vids = {}, have = new Set(), haveF = new Set(), photos = {}; let song = "";
const video = (dir, id, copy = "") => vids[dir + id + copy] ??= Object.assign(document.createElement("video"), { src: `${G}${dir}/${id}.mp4`, preload: "none", playsInline: true });
const loadImage = url => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = url; });
const findMedia = async () => {
  const j = await fetch(G + "media.json", { cache: "no-cache" }).then(r => r.ok ? r.json() : null).catch(() => null), id = p => String(p?.file ?? p?.src ?? p).split("/").pop().replace(/\.\w+$/, "");
  for (const p of j?.videos ?? [...N.con.map(k => k.id), N.hat]) have.add(id(p)); for (const p of j?.finale ?? []) haveF.add(id(p));
  if (j?.music) song = G + "music/" + String(j.music?.file ?? j.music).split("/").pop();
  await Promise.all(N.anh.flatMap(g => g.so).map(async s => { photos[s] = await loadImage(`${G}photos/${s}.jpg`); }));
};
// Nhạc nền ngoài phim: giải mã sẵn để nối vòng không hụt nhịp
const music = (() => { const buf = {}; let now = null; const stop = (d = 1.2) => { if (!now) return; const { g, s } = now, c = snd.ctx; now = null; g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0, c.currentTime, d / 3); s.stop(c.currentTime + d * 1.6); };
  const get = n => buf[n] ??= fetch(`nhac/${n}.m4a?v=${LAN}`).then(r => r.arrayBuffer()).then(b => snd.ctx.decodeAudioData(b)).catch(() => { buf[n] = null; });
  return { get, stop, async play(n, vol = .8, loop = true) { if (now?.n === n) return; stop(); const want = now = { n, g: null }; now = null; const m = music.k = (music.k ?? 0) + 1, b = await get(n); if (!b || m !== music.k) return; const c = snd.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = loop; g.gain.value = 0; g.gain.setTargetAtTime(vol, c.currentTime, .25); s.connect(g).connect(snd.out); s.start(); want.g = g; want.s = s; now = want; }, off(d) { music.k = (music.k ?? 0) + 1; stop(d); } }; })();

// ---------- Đồng hồ, chờ và nhảy đoạn ----------
let broke, breakP; const arm = () => { breakP = new Promise(r => { broke = r; }); }; arm();
const w = p => Promise.race([p, breakP]).then(r => { if (jump) throw STOP; return r; }), until = t => w(new Promise(r => { waiter = { t, r }; })), go = m => { mode = m; T = 0; };

// ---------- Chữ ----------
let line = null, bigText = "", card = null;
const words = (box, tx, step = .055) => { let em = false, i = 0; box.replaceChildren(); for (const row of tx.split("\n")) { const r = document.createElement("span"); r.className = "hang"; for (const x of row.split(" ")) { const b = document.createElement("b"), o = x.startsWith("*"), c = /\*[.,:;!?…]*$/.test(x) && x.length > 1; if (o) em = true; b.textContent = x.replace(/\*/g, ""); if (em) b.className = "em"; if (c) em = false; b.style.transitionDelay = i++ * step / rate + "s"; r.append(b, " "); } box.append(r); } };
const say = l => { const k = l ? l.join?.("") ?? l : null; if (k === line) return; line = k; const c = $("cap"); if (!l) return c.classList.remove("on"); const tx = typeof l === "string" ? l : l[2]; c.className = typeof l === "string" ? "" : l[3] ?? ""; words(c, tx, l[3] === "lon" || l[3] === "hbd" ? .09 : .055); void c.offsetWidth; c.classList.add("on"); };
const big = (h, p = "", cls = "") => { const k = h + p; if (k !== bigText) { bigText = k; if (k) { $("big").children[0].textContent = p; $("big").children[1].textContent = h; $("big").className = cls; void $("big").offsetWidth; } mark("big").toggle("on", !!k); } };
const title = (p, h = "", s = "") => { const k = p ? p + h : null; if (k === card) return; card = k; if (k) { const [, a, b, c] = $("the").children; a.textContent = p; b.textContent = h; c.textContent = s; void $("the").offsetWidth; } mark("the").toggle("on", !!k); mark("vien").toggle("on", !!k); };
const SD = "SUPER DAD!"; let sdOn = false;
const superdad = on => { if (on === sdOn) return; sdOn = on; const e = $("sd"); e.classList.toggle("on", on); if (on) { e.replaceChildren(...SD.split(" ").map((x, j) => { const r = document.createElement("span"); [...x].forEach((c, i) => { const b = document.createElement("i"); b.textContent = c; b.style.animationDelay = (j * 5 + i) * .07 / rate + "s"; r.append(b); }); return r; })); fx.phao(170); } };

// ---------- Phim: hai khung thay phiên nhau, khung kia tải sẵn phần sau ----------
const F = [...document.querySelectorAll("#man video")], tall = () => innerHeight > innerWidth * 1.05, url = p => `phim/${p.id}${tall() ? "-dung" : ""}.mp4?v=${LAN}`;
const load = (p, el, pre = "auto") => { const u = url(p); if (el.dataset.u !== u) { el.dataset.u = u; el.preload = pre; el.src = u; el.load(); } else if (pre === "auto" && el.preload !== "auto") el.preload = "auto"; return el; };
const slot = i => F[i % 2], amb = $("quang").getContext("2d"); let ambAt = 0;
const glow = now => { if (now - ambAt < 90) return; ambAt = now; const s = mode === "film" ? film : null; if (s?.readyState > 1) { amb.globalAlpha = .35; amb.drawImage(s, 0, 0, 32, 24); } };
const start = async v => { v.playbackRate = v.defaultPlaybackRate = rate; v.muted = muted || v.mute === true; try { await v.play(); } catch (e) { if (e.name !== "NotAllowedError") return; await askTap(); await v.play().catch(() => {}); } };
const askTap = () => new Promise(r => { $("tap").hidden = false; mark("hud").add("stay"); const end = () => { $("tap").hidden = true; mark("hud").remove("stay"); r(); }; $("tap").onclick = end; breakP.then(end); });
const phim = i => ({ name: `Phần ${PH[i].phan}: ${PH[i].ten}`, dai: PH[i].dai, run: async at => {
  part = PH[i]; film = load(part, slot(i)); go("film"); const el = film; el.hidden = false; for (const f of F) f.classList.toggle("on", f === el); mocI = 0;
  if (el.readyState < 1) await w(Promise.race([new Promise(r => { el.addEventListener("loadedmetadata", r, { once: true }); el.addEventListener("error", r, { once: true }); }), pause(20000)]));
  el.currentTime = at ?? 0; T = at ?? 0; playing = [el]; await w(start(el));
  await w(new Promise(r => { const t = setInterval(() => { if (el.ended || el.error || mode !== "film" || film !== el || T >= part.dai - .02) { clearInterval(t); r(); } else if (PH[i + 1] && T > part.dai * .3 && el.readyState > 3) load(PH[i + 1], slot(i + 1)); }, 200); }));
} });
let mocI = 0; const story = () => {
  T = film.currentTime; const p = part, l = p.loi.find(([a, b]) => T >= a && T < b); say(l ?? null); title(T > .5 && T < 3.3 ? "Phần " + p.phan : null, p.ten, p.phu);
  const s = p.moc.find(m => m[0] === "superdad"); superdad(!!s && T >= s[1] && T < s[2]); while (mocI < p.moc.length && p.moc[mocI][1] <= T) { const m = p.moc[mocI++]; if (m[0] === "phao" && T - m[1] < 1.5) fx.phao(150); }
};
const seek = t => { film.currentTime = max(0, t); T = max(0, t); mocI = part.moc.findIndex(m => m[1] >= t); if (mocI < 0) mocI = 99; superdad(false); if (!paused) start(film); };

// ---------- Vòng lặp ----------
let last = 0;
const frame = now => {
  requestAnimationFrame(frame); const dt = min(.1, (now - last) / 1000) * rate; last = now; if (paused) return; fx.step(dt); if (mode === "film") { story(); glow(now); stuck = film.readyState < 3 && !film.ended ? stuck + dt : 0; $("cho").hidden = stuck < 1.2; } else { $("cho").hidden = true; if (mode !== "poster") T += dt; }
  if (mode === "anh") album(T); if (cur && fx.tick(cur)) skipper?.(); if (waiter && T >= waiter.t) { const q = waiter; waiter = null; q.r(); } bar();
};
const bar = () => { const c = chapters[chap], b = $("doan").children[chap]; if (!c || !b) return; const u = mode === "film" ? T / part.dai : cur ? cur.currentTime / (cur.duration || 9) : c.dai ? T / c.dai : 0; b.style.setProperty("--u", min(1, max(0, u)) * 100 + "%"); };

// ---------- Ảnh thật ----------
let slides = [], tEnd = 0; const STEP = 4.4;
const layAlbum = () => {
  const box = $("anh"), L = N.anh.flatMap(g => g.so.map(s => ({ im: photos[s], cau: g.cau }))).filter(s => s.im); box.replaceChildren(); const vw = innerWidth, vh = innerHeight, dung = vh > vw;
  slides = L.map((s, i) => { const a = s.im.naturalWidth / s.im.naturalHeight, big = i === L.length - 1, H = vh * (dung ? .56 : .70), Wd = vw * (dung ? .86 : .62), h = min(H, Wd / a), f = document.createElement("figure"), n = new Image(), m = s.im.cloneNode(); n.src = s.im.src; n.className = "nhoe"; n.alt = m.alt = ""; f.style.width = h * a + "px"; f.style.height = h + "px"; f.append(m); box.append(n, f); return { ...s, f, n, big, a, w: h * a, h, side: i % 2 ? 1 : -1 }; });
  tEnd = (slides.length - 1) * STEP + 11;
};
const album = t => { // mỗi tấm lướt vào chậm, dừng lại rồi nhường chỗ; tấm cả nhà ở lại, các tấm khác về đứng quanh
  const vw = innerWidth, vh = innerHeight, dung = vh > vw, n = slides.length, e3 = u => 1 - (1 - min(1, max(0, u))) ** 3, t2 = t - (n - 1) * STEP - 3.6;
  slides.forEach((s, i) => {
    const u = t - i * STEP, vis = u > -.2 && (s.big || u < STEP + 1.1), a = e3(u / 1.5), o = s.big ? 0 : max(0, (u - STEP) / 1.1); let op = vis ? min(1, max(0, u / .8)) * (1 - min(1, o)) : 0, x = s.side * vw * .10 * (1 - a) - s.side * vw * .08 * o * o, y = (dung ? -vh * .05 : -vh * .045), k = .90 + .10 * a + .012 * max(0, u) * (s.big ? .6 : 1), r = s.side * (1.2 - .5 * a);
    if (t2 > 0 && !s.big) { const q = e3((t2 - i * .16) / 1.3), m = n - 1, c = i - (m - 1) / 2; op = q; k = dung ? .26 : .36; if (dung) { const top = i < m / 2, j = top ? i : i - Math.ceil(m / 2), cnt = top ? Math.ceil(m / 2) : Math.floor(m / 2); x = (j - (cnt - 1) / 2) * vw * .24; y = (top ? -.40 : .29) * vh; k *= min(1, vw * .23 / (s.w * .26)); } else { const L = i < m / 2, j = L ? i : i - Math.ceil(m / 2), cnt = L ? Math.ceil(m / 2) : Math.floor(m / 2); x = (L ? -1 : 1) * vw * (.36 + (j % 2) * .035); y = (j - (cnt - 1) / 2) * vh * .235 - vh * .06; k *= min(1, vw * .17 / (s.w * .36)); } r = c * 2.2; y += (1 - q) * 60 + sin(t * .8 + i) * 4; s.f.style.zIndex = 2; } else s.f.style.zIndex = s.big ? 5 : 4;
    if (s.big && t2 > 0 && !dung) k *= 1 - .07 * e3(t2 / 1.6); if (s.big && t2 > 0 && dung) k *= 1 - .06 * e3(t2 / 1.6);
    s.f.style.opacity = op; s.f.style.transform = `translate(-50%,-50%) translate(${x}px,${y}px) scale(${k}) rotate(${r}deg)`; s.n.style.opacity = vis ? min(1, max(0, u / 1.1)) * (1 - min(1, o)) * .55 : 0; s.n.style.transform = `scale(${1.15 + .01 * max(0, u)})`;
  });
  const i = min(n - 1, max(0, Math.floor(t / STEP))), g = slides[i]?.cau, i0 = slides.findIndex(s => s.cau === g), l = slides.filter(s => s.cau === g).length, t0 = i0 * STEP + .7, t1 = g === slides.at(-1).cau ? tEnd - .9 : (i0 + l) * STEP - .3; say(t > t0 && t < t1 ? [0, 0, g, "tay"] : null);
};

// ---------- Lời chúc (giữ nguyên bàn hiệu ứng của bản trước) ----------
let scene = ""; const canh = (n, cls = "") => { if (scene === n + cls) return; scene = n + cls; for (const o of $("canh").querySelectorAll("img")) { o.classList.add("tat"); setTimeout(() => o.remove(), 1100); } if (n) { const im = new Image(); im.alt = ""; im.className = cls; im.src = pic(n); $("canh").append(im); } };
const ended = v => new Promise(r => { let still = 0, at = -1; const t = setInterval(() => { if (paused) return; if (v.ended || v.error) return end(); still = v.currentTime === at ? still + 1 : 0; at = v.currentTime; if (still > 50) end(); }, 300), end = () => { clearInterval(t); skipper = null; r(); }; skipper = end; });
const fit = v => { const a = (v.videoWidth || 16) / (v.videoHeight || 9), wide = innerWidth > innerHeight * 1.15, side = wide && a < 1, H = innerHeight - (innerHeight < 520 ? 34 : 188) - (yt?.className && !wide ? 214 : 0), wd = min(innerWidth * (side ? .5 : .92), H * a, 1700, (v.videoWidth || 1700) * 1.7); $("frame").style.width = wd + "px"; $("frame").style.height = wd / a + "px"; mark("show").toggle("beside", side); fx.fit(); };
const project = async (v, name, role, id) => {
  v.preload = "auto"; v.currentTime = 0; cur = v; playing = [v]; if (v.readyState < 1) { v.load(); await w(Promise.race([new Promise(r => { v.onloadedmetadata = v.onerror = r; }), pause(15000)])); } if (v.error || !v.videoWidth) { cur = null; playing = []; return false; }
  const cam = document.createElement("div"), ov = document.createElement("div"); cam.className = "cam"; ov.className = "ov"; cam.append(v, ov); $("frame").replaceChildren(cam); $("plate").children[0].textContent = name; $("plate").children[1].textContent = role; $("show").hidden = false; big(""); say(null); B.classList.add("dim"); fit(v); fx.load(v, id, { name, role }, cam, ov);
  await w(start(v)); await w(ended(v)); hideShow(); return true;
};
const hideShow = () => { cur?.pause(); fx.clear(); cur = null; playing = []; $("show").hidden = true; B.classList.remove("dim"); };
const kid = (k, i) => ({ name: k.ten, run: async () => {
  const ok = have.has(k.id), nx = N.con[i + 1]; if (ok) video("videos", k.id).preload = "auto"; if (nx) video("videos", nx.id).preload = "metadata"; music.play("tiec", .75); snd.ding(); go("con"); canh("ban-" + k.hinh, "ban"); big(k.ten, k.vai, "side"); await until(ok ? 2.8 : 2);
  if (ok) { music.off(.6); if (await project(video("videos", k.id), k.ten, k.vai, k.id)) return; } say(N.cho.replace("{ten}", k.ten)); await until(5);
} });
const wall = async () => {
  go("wall"); say(null); big(""); music.off(); const clips = [];
  $("grid").replaceChildren(...[...N.con, { ten: "Cha", id: "_cha", hinh: "cha" }].map((k, i) => { const f = document.createElement("figure"), n = document.createElement("figcaption"); n.textContent = k.ten; f.style.setProperty("--i", i); const lend = DN.muon[k.id], own = haveF.has(k.id); if (own || lend && have.has(k.id)) { const v = own ? video("finale", k.id) : video("videos", k.id, "wall"); v.lend = own ? null : lend; v.preload = "auto"; v.currentTime = 0; clips.push(v); f.append(v, n); } else { const im = new Image(); im.alt = ""; im.src = pic("o-" + k.hinh); f.append(im, n); } return f; }));
  await w(Promise.race([Promise.all(clips.map(v => v.readyState > 3 || new Promise(r => { v.oncanplaythrough = v.onerror = r; v.load(); }))), pause(8000)]));
  $("wall").hidden = false; fx.phao(200); snd.ding(); playing = clips;
  // Mỗi người cất lời ở một giây khác nhau trong clip: canh để mọi người nói cùng lúc
  const NO = DN.noi, ok = clips.filter(v => !v.error), idv = v => v.src.split("/").pop().replace(/\.\w+$/, ""), from = v => v.lend?.[0] ?? NO[idv(v)] ?? NO.macdinh, to = v => v.lend?.[1] ?? 99, lead = max(0, ...ok.map(from)), len = max(4, ...ok.filter(v => !v.lend).map(v => (v.duration || 0) - from(v) + lead));
  const tick = setInterval(() => { for (const v of ok) if (v.lend && !v.paused && v.currentTime > to(v)) v.muted = true; }, 100);
  try { for (let round = 0; round < 2; round++) { const t1 = T; for (const v of ok) { v.pause(); v.currentTime = max(0, from(v) - lead); v.defaultPlaybackRate = v.playbackRate = rate; v.go = lead - from(v); v.on = false; }
    const cue = setInterval(() => { if (!paused) for (const v of ok) if (!v.on && T - t1 >= v.go) { v.on = true; start(v); } }, 40); try { fx.phao(round ? 120 : 60); snd.ding(); await until(t1 + len); } finally { clearInterval(cue); } } await until(T + 1.2); } finally { clearInterval(tick); hideWall(); }
};
const hideWall = () => { playing.forEach(v => v.pause()); playing = []; $("wall").hidden = true; };

// ---------- Bài hát sinh nhật ----------
const cmd = f => yt?.contentWindow?.postMessage(JSON.stringify({ event: "command", func: f, args: [] }), "*");
const birthdaySong = async () => {
  if (song && await snd.playSong()) return; const mine = () => music.play("hbd", .95); if (!N.youtube || !/^http/.test(location.protocol)) return mine();
  yt = Object.assign(document.createElement("iframe"), { id: "yt", title: "Khúc hát mừng sinh nhật", allow: "autoplay; encrypted-media", referrerPolicy: "strict-origin-when-cross-origin", src: `https://www.youtube.com/embed/${N.youtube}?autoplay=1&enablejsapi=1&playsinline=1&rel=0&origin=${encodeURIComponent(location.origin)}` });
  const me = yt, off = () => { me.remove(); if (yt === me) { yt = null; mine(); } cur && fit(cur); }; let play = false; yt.onload = () => yt?.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: 1 }), "*");
  addEventListener("message", e => { if (!yt || e.source !== yt.contentWindow) return; let d; try { d = JSON.parse(e.data); } catch { return; } if (d.event === "onError") return off(); if (d.info?.playerState === 1) { play = true; me.className = "hat"; cur && fit(cur); music.off(.4); } if (muted) cmd("mute"); });
  B.append(yt); cur && fit(cur); setTimeout(() => { if (yt === me && !play) off(); }, 4000); // khung YouTube chỉ hiện khi bài hát đã phát; không phát được thì bản hoà tấu thay lời
};
const stopSong = () => { snd.stopSong(); yt?.remove(); yt = null; };

// ---------- Cả buổi chiếu ----------
const reset = () => { for (const i of ["end", "again", "anh", "tap"]) $(i).hidden = true; mark("hud").remove("stay"); $("pause").hidden = false; hideShow(); hideWall(); stopSong(); music.off(.8); B.classList.remove("dim"); for (const f of F) { f.pause(); f.classList.remove("on"); } canh(""); big(""); say(null); title(null); superdad(false); waiter = skipper = null; };
const CH = () => [
  ...PH.map((_, i) => phim(i)),
  { name: "Ảnh của cha và các con", dai: 40, run: async () => { layAlbum(); go("anh"); $("anh").hidden = false; music.play("anh", .95, false); chapters[chap].dai = tEnd; if (slides.length) await until(tEnd); } },
  ...N.con.map(kid),
  { name: "Cả nhà cùng chúc", run: async () => { music.play("tiec", .8); go("tiec"); canh("tiec", "giua"); fx.phao(140); say(N.cungChuc); await until(3.6); await wall(); } },
  { name: "Bí mật", run: async () => { go("den"); big(N.hetPhim); await until(2.6); big(""); await until(3.2); snd.ding(); big(N.biMat[0]); await until(5.8); big(""); await until(6.3); } },
  { name: "Nghệ sĩ của nhà mình", secret: true, run: async () => { birthdaySong(); go("san"); canh("san-khau", "giua"); fx.phao(160); await until(.6); big(N.biMat[1], "", "phai nho"); await until(5); const v = have.has(N.hat) && video("videos", N.hat); if (v) { v.mute = v.muted = true; v.defaultMuted = true; await project(v, "Cha", "Nghệ sĩ của nhà mình", N.hat); } } },
  { name: "Thương chúc cha", secret: true, run: async () => { go("end"); music.play("ket", .9); canh("ket", "ket"); fx.phao(160); $("wish").textContent = N.ket; $("from").textContent = "Thương chúc cha: " + N.con.map(k => k.ten).join(", ") + ". " + N.nguon; $("end").hidden = false; $("again").hidden = false; $("pause").hidden = true; await until(1e9); } },
];
{ const c7 = kid(N.con[0], 0), run = c7.run; N.con[0].mo = async () => { go("p7"); canh("tiec", "giua nhoe"); music.play("tiec", .75); fx.phao(120); title("Phần 7", ...N.phan7); await until(4.2); title(null); await run(); }; }
const run = async (i = 0, at) => {
  chapters = CH(); chapters[PH.length + 1].run = N.con[0].mo; $("doan").replaceChildren(...chapters.map((c, k) => { const b = document.createElement("button"); b.title = c.secret && !seen ? "?" : c.name; b.setAttribute("aria-label", b.title); b.style.flexGrow = c.dai > 41 ? 2.4 : 1; b.onclick = e => { const r = b.getBoundingClientRect(), u = (e.clientX - r.left) / r.width; k === chap && mode === "film" ? seek(u * part.dai) : leap(k); }; return b; }));
  while (i < chapters.length) {
    chap = i; if (chapters[i].secret) seen = true; [...$("doan").children].forEach((b, k) => { b.className = k < i ? "qua" : k === i ? "day" : ""; }); $("ten-doan").textContent = chapters[i].name; reset();
    try { await chapters[i].run(at); at = undefined; i++; } catch (e) { if (e !== STOP) console.error(e); if (jump) { ({ i, at } = jump); jump = null; arm(); } else i++; }
  }
};
const leap = (i, at) => { if (paused) setPause(false); jump = { i: max(0, min(chapters.length - 1, i)), at }; waiter = null; broke(); };
const next = () => { if (mode === "poster") return; if (mode === "film") { const c = part.cat.find(c => c > T + .4); if (c) { if (paused) setPause(false); return seek(c + .36); } } leap(chap + 1); };
const back = () => { if (mode === "poster") return; if (mode === "film") { const L = part.cat.filter(c => c < T - 2.8); if (paused) setPause(false); if (L.length) return seek(L.at(-1) + (L.length > 1 ? .36 : 0)); if (chap) return leap(chap - 1, PH[chap - 1].cat.at(-1) + .36); return seek(0); }
  if ((cur ? cur.currentTime + 3 : T) > 5 && mode !== "end") return leap(chap); leap(chap - 1, chap === PH.length ? PH.at(-1).cat.at(-1) + .36 : undefined); };
const setRate = r => { rate = r; $("toc").textContent = "Tốc độ " + String(r).replace(".", ",") + "x"; mark("toc").toggle("nhanh", r > 1); snd.rate(r); fx.rate(r); for (const v of [...F, ...Object.values(vids)]) v.playbackRate = v.defaultPlaybackRate = r; };
const setPause = p => { if (mode === "poster" || mode === "end" || p === paused) return; paused = p; $("pause").textContent = p ? "Chiếu tiếp" : "Tạm dừng"; mark("hud").toggle("stay", p); B.classList.toggle("dung", p); snd.pause(p); fx.pause(p); cmd(p ? "pauseVideo" : "playVideo"); for (const v of playing) p ? v.pause() : v.ended || v.on === false || v.play().catch(() => {}); };
const full = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});
$("start").onclick = () => { snd.start(); if (song) snd.song(song); for (const n of ["anh", "tiec", "ket"]) music.get(n); // trong lúc bấm nút: mở khoá tiếng cho mọi khung hình trên điện thoại
  for (const id of have) video("videos", id).load(); for (const id of haveF) video("finale", id).load(); F[1].load(); mark("intro").add("gone"); setTimeout(() => { $("intro").hidden = true; }, 1500); B.classList.remove("pre"); wake(); run(+new URLSearchParams(location.search).get("doan") || 0); };
$("skip").onclick = next; $("prev").onclick = back; $("toc").onclick = () => setRate(RATES[(RATES.indexOf(rate) + 1) % RATES.length]); $("again").onclick = () => leap(0); $("pause").onclick = () => setPause(!paused);
$("snd").onclick = () => { muted = !muted; $("snd").textContent = muted ? "Bật tiếng" : "Tắt tiếng"; snd.mute(muted); cmd(muted ? "mute" : "unMute"); for (const v of [...F, ...Object.values(vids)]) v.muted = muted || v.mute === true; };
$("fs").hidden = !document.fullscreenEnabled; $("fs").onclick = full;
addEventListener("keydown", e => { if (e.target.closest?.("button") && (e.key === " " || e.key === "Enter")) return; if (mode === "poster") { if ((e.key === " " || e.key === "Enter") && !$("start").hidden) $("start").click(); } else if (e.key === " " || e.key === "MediaPlayPause") { e.preventDefault(); setPause(!paused); } else if (e.key === "ArrowRight") next(); else if (e.key === "ArrowLeft") back(); else if (e.key >= "1" && e.key <= "3") setRate(RATES[e.key - 1]); else if (e.key === "f") full(); });
$("man").onclick = () => { if (matchMedia("(hover:hover)").matches) setPause(!paused); };
document.addEventListener("visibilitychange", () => { if (document.hidden) { if (!paused) { setPause(true); autoPaused = paused; } } else if (autoPaused) { autoPaused = false; setPause(false); } });
let idle; const wake = () => { B.classList.remove("idle"); clearTimeout(idle); idle = setTimeout(() => mode !== "poster" && mode !== "end" && B.classList.add("idle"), 2600); }; for (const e of ["pointermove", "pointerdown", "keydown"]) addEventListener(e, wake);
let wasTall = tall(); addEventListener("resize", () => { cur && fit(cur); if (mode === "anh") layAlbum(); if (tall() === wasTall) return; wasTall = tall(); if (mode === "film") { const at = film.currentTime, el = film; load(part, el); el.addEventListener("loadedmetadata", () => { el.currentTime = at; if (!paused) start(el); }, { once: true }); } else if (mode === "poster") load(PH[0], F[0]); }); // xoay máy thì đổi sang bản dọc hoặc ngang, đúng chỗ đang xem

// ---------- Mở trang ----------
(async () => {
  snd = window.makeSound(); fx = window.makeFx(snd); const media = findMedia(), v = load(PH[0], F[0]);
  await Promise.race([Promise.all([document.fonts.load('700 40px "Playfair Display"', "CHA NÚI ơ"), document.fonts.load('600 17px "Be Vietnam Pro"', "ươ"), document.fonts.load('700 90px "Amatic SC"', "CHÚC ươ"), document.fonts.load('90px "Paytone One"', "SUPER Yêu")]), pause(5000)]).catch(() => {});
  const b = setInterval(() => { const q = v.buffered; $("prog").children[0].style.width = 8 + 90 * min(1, q.length ? q.end(q.length - 1) / 25 : 0) + "%"; }, 200);
  await Promise.race([new Promise(r => { if (v.readyState > 3) r(); v.oncanplaythrough = v.onerror = r; }), pause(12000)]); clearInterval(b); await Promise.race([media, pause(8000)]);
  for (const n of [...N.con.map(k => "ban-" + k.hinh), "tiec", "san-khau", "ket"]) new Image().src = pic(n);
  $("prog").hidden = true; $("load").textContent = N.loiMo; $("start").hidden = false; requestAnimationFrame(t => { last = t; frame(t); });
  window.rap = { seek, leap, next, back, setRate, setPause, vids, F, fx, to: t => { mode === "film" ? seek(t) : T = t; }, get state() { return { mode, T, chap, name: chapters[chap]?.name, line, paused }; }, get cur() { return cur; } }; // dùng khi kiểm tra
})();
}

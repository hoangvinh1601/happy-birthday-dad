// Đạo diễn phần 3D: từ thời gian t suy ra toàn bộ khung hình. Muốn đổi nhịp phim thì sửa CUT.
{
const { sin, cos, PI, min, max, abs } = Math, S = (t, a, b) => { t = max(0, min(1, (t - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a + (b - a) * k;
const CUT = { glide: 0, meadow: 12, pups: 22, shelter: 31, storm: 42, older: 56, walk: 69, climb: 77, wake: 89, awe: 100, dive: 113, end: 118 };
const MOOD = {
  gold: { sky: "sky_gold", yaw: .23, top: "#3d5d92", hor: "#ffc896", sunC: "#ffd48a", sun: [1, .13, -.5], R: .9982, key: [.75, .5, .35], keyC: "#ffc98c", amb: "#7a6a78", fogC: "#f2b486", fog: .0052, star: 0, cloud: .8, rim: "#ffb566", g1: "#4d6426", g2: "#b99c3f", wind: .35 },
  day: { top: "#2f72c4", hor: "#cfe8f5", sunC: "#fff3d0", sun: [-.7, .75, .2], R: .9995, key: [-.55, .75, .5], keyC: "#ffefcb", amb: "#7f93a8", fogC: "#c3dcec", fog: .0044, star: 0, cloud: .75, rim: "#cfe6ff", g1: "#345a1e", g2: "#87993e", wind: .3 },
  storm: { sky: "sky_storm", yaw: .1, top: "#0b1118", hor: "#46555f", sunC: "#5b6a74", sun: [.3, .5, -1], R: 2, key: [.3, .8, .5], keyC: "#8fa6b5", amb: "#4a5862", fogC: "#3c4a54", fog: .0068, star: 0, cloud: 1, rim: "#7d98a8", g1: "#1f3a2c", g2: "#4c7358", wind: 1 },
  dusk: { sky: "sky_dusk", yaw: .493, top: "#1a2356", hor: "#ff9566", sunC: "#ffc38a", sun: [-.45, .1, -1], R: .9985, key: [-.35, .6, .75], keyC: "#ffcfa0", amb: "#6b5f88", fogC: "#b87388", fog: .0046, star: .55, cloud: .55, rim: "#ffa678", g1: "#34522f", g2: "#97944c", wind: .25 },
  dawn: { top: "#3f74bd", hor: "#ffdcb4", sunC: "#ffe6b0", sun: [-.9, .22, -.75], R: .9988, key: [.62, .55, .62], keyC: "#ffe0b0", amb: "#8d90b0", fogC: "#f3d9c4", fog: .0036, star: 0, cloud: .7, rim: "#ffd9a0", g1: "#456a26", g2: "#b3ad48", wind: .25 },
  night: { top: "#040818", hor: "#2a3f7a", sunC: "#fff0cf", sun: [-.62, .42, -1], R: .9905, key: [.45, .6, .65], keyC: "#b9c8f2", amb: "#4b5684", fogC: "#1f3060", fog: .0048, star: 1, cloud: .2, rim: "#9fb8ff", g1: "#1a3036", g2: "#46666a", wind: .2 },
};
const PAIR = { top: "uTop", hor: "uHor", sunC: "uSunC", keyC: "uKeyC", amb: "uAmb", fogC: "uFogC", rim: "uRim", g1: "uG1", g2: "uG2" };

window.makeFilm = W => {
  const { O, G, V, cam, ground, EYE, VEIL } = W, T3 = W.T3, KU = O.mount.material.uniforms, MU = O.mist.material.uniforms;
  for (const m in MOOD) for (const p in MOOD[m]) if (p !== "sky") { const v = MOOD[m][p]; if (typeof v === "string") MOOD[m][p] = new T3.Color().setStyle(v, "srgb-linear"); else if (Array.isArray(v)) MOOD[m][p] = V(...v); }
  const mood = (an, bn = an, k = 0) => {
    const a = MOOD[an], b = MOOD[bn]; G.uSkM.value = k; for (const [m, i] of [[a, "A"], [b, "B"]]) { G["uSk" + i].value = W.TEX[m.sky ?? "sky_gold"]; G["uAm" + i].value = m.sky ? 1 : 0; G["uSh" + i].value = m.yaw ?? 0; }
    for (const p in PAIR) G[PAIR[p]].value.copy(a[p]).lerp(b[p], k);
    for (const [p, u] of [["R", "uSunR"], ["fog", "uFog"], ["star", "uStar"], ["cloud", "uCloud"], ["wind", "uWind"]]) G[u].value = mix(a[p], b[p], k);
    G.uSun.value.copy(a.sun).lerp(b.sun, k); G.uKey.value.copy(a.key).lerp(b.key, k).normalize();
  };
  const mt = new T3.Object3D(), hd = new T3.Object3D(), tmp = V(0, 0, 0), sh = new T3.Matrix4(); mt.add(hd); hd.rotation.order = "YXZ"; hd.position.set(...W.HO);
  // rock 1 là núi, 0 là mèo; fur: lông mọc; lid 1 là nhắm mắt; big: núi cao thêm
  const giant = ({ shades = -1, rock = 1, fur = 0, lid = 1, snow = 1.45, big = 1, yaw = 0, nod = 0, pup = .3 }, c) => {
    const br = 1 + .008 * sin(c * 1.1) * (1 - rock); mt.position.copy(W.MP); mt.rotation.set(0, W.MRY, 0); mt.scale.set(W.MS, W.MS * big * br, W.MS); hd.rotation.set(0, -yaw, nod + sin(c * .9) * .03); hd.scale.setScalar(W.HK); mt.updateMatrixWorld(true);
    for (const o of [O.mount, O.fur]) { o.position.copy(mt.position); o.rotation.copy(mt.rotation); o.scale.copy(mt.scale); }
    O.mount.visible = true; KU.uRock.value = rock; KU.uFur.value = fur; KU.uSnow.value = snow; KU.uYaw.value = yaw; KU.uNod.value = nod; if (rock < .05) G.uFog.value *= .45; W.MTX.value.copy(mt.matrixWorld);
    O.fur.visible = fur > .02; O.fur.u.uForm.value = fur; O.fur.u.uYaw.value = yaw; O.fur.u.uNod.value = nod;
    O.eyes.visible = fur > .15; O.shades.visible = shades >= 0; O.chain.visible = fur > .3; for (const m of O.eyes.children) m.scale.setScalar(mix(.4, 1, S(fur, .15, .7)));
    for (const [o, m] of [[O.eyes, hd], [O.shades, hd], [O.chain, mt]]) { o.matrixAutoUpdate = false; o.matrix.copy(m.matrixWorld); if (o === O.shades) o.matrix.multiply(sh.makeTranslation(.02, .9 * (1 - S(shades, 0, 1)), 0)); if (o === O.chain) o.matrix.multiply(sh.makeScale(1, mix(.2, 1, S(fur, .3, 1)), 1)); o.matrixWorldNeedsUpdate = true; } EYE.uLid.value = lid; EYE.uPup.value = pup;
  };
  const at = (x, y, z) => mt.localToWorld(tmp.set(x, y, z)).toArray(), eye = s => hd.localToWorld(tmp.set(.36, .06, .16 * s)).toArray();
  // Đặt một con vật. walk: nhịp bước, sit: dáng nghỉ, hop: độ nảy
  const put = (i, x, z, ry, { walk = 0, sit = false, hop = 0, nod = 0, yaw = 0, s = 1, lift = 0 } = {}, c = 0) => {
    const k = O.kids[i]; if (!k) return; const o = sit ? k.s : k.w, u = o.u, z0 = k.size * s, ph = c * (walk > 0 ? 2.3 + .9 / Math.sqrt(k.size) : 1) + i * 2; o.visible = true; const j = hop * abs(sin(c * 4.2 + i * 1.9));
    o.position.set(x, ground(x, z) + j + lift, z); o.rotation.set(0, ry, walk ? Math.atan(ground(x + cos(ry) * .3, z - sin(ry) * .3) - ground(x - cos(ry) * .3, z + sin(ry) * .3)) : hop * .25 * cos(c * 8.4 + i * 3.8)); o.scale.setScalar(z0);
    u.uForm.value = 1; u.uWalk.value = walk; u.uPh.value = ph; u.uNod.value = nod + .04 * sin(c * 1.3 + i); u.uYaw.value = yaw + .1 * sin(c * .7 + i * 2); const bl = (c * .31 + i * .37) % 1; u.uLid.value = bl < .04 ? 1 : 0; return o;
  };
  const tree = (x, z, ry = 0, s = 1) => { for (const o of [O.bark, O.leaf]) { o.visible = true; o.position.set(x, ground(x, z), z); o.rotation.y = ry; o.scale.setScalar(s); o.u.uForm.value = 1; } O.leaf.u.uGlow.value = .1; O.leaf.u.uTint.value.set("#ffffff"); };
  const fly = (u, x, z) => { O.fly.visible = u > 0; O.fly.position.set(x, ground(x, z), z); O.fly.u.uGlow.value = u; };
  const lamp = (col, k, x, y, z, r) => { G.uLc.value.set(col).multiplyScalar(k); G.uLp.value.set(x, y, z); G.uLr.value = r; };
  const veil = (a, col) => { if (col) VEIL.set(...new T3.Color(col).toArray(), a); else VEIL.set(...G.uFogC.value.toArray(), a); };
  const N = () => O.kids.length;
  // Bãi cỏ dưới chân mèo già, và chỗ đứng của từng con ở đó: [dọc theo hướng mặt, lệch ngang]
  const F0 = [], base = () => { const p = at(2.72, 0, .06); F0[0] = p[0]; F0[1] = p[2]; }, dir = [sin(.42), cos(.42)], side = [dir[1], -dir[0]];
  const foot = (f, s) => [F0[0] + dir[0] * f + side[0] * s, F0[1] + dir[1] * f + side[1] * s];
  const SPOT = [[2.6, -.9], [2.9, .35], [1.6, -2.3], [1.5, .1], [.9, 2.7], [2.5, 1.55], [.2, -1.05], [3.4, -2.9], [3.3, 2.9]];

  const film = (t, c, o = {}) => { // o: { stage, kid, blown, age }
    let P, L, fov = 36, fade = 1, cut = 0; G.uT.value = c; G.uLc.value.set(0); G.uLr.value = .25; W.GROW.value = 1; MU.uBelt.value = 1; MU.uGate.value = 0; let vl = [0];
    for (const k of ["bark", "leaf", "cake", "flame", "fly", "rain", "fire", "dust", "birds"]) O[k].visible = false; O.bolt.forEach(b => b.visible = false); for (const k of O.kids) k.w.visible = k.s.visible = false;
    for (const k of ["grass", "soil", "far", "props", "forest", "range", "mist"]) O[k].visible = true;
    const go = (a, b, p0, p1, l0, l1) => { const k = max(0, min(1, (t - a) / (b - a))), e = k * k * (3 - 2 * k) * .6 + k * .4; P = p0.map((v, i) => mix(v, p1[i], e)); L = l0.map((v, i) => mix(v, l1[i], e)); };
    const edge = (a, b, i = .8, u = .8) => { fade = S(t, a, a + i) * (1 - S(t, b - u, b)); };
    const st = o.stage;
    if (st === "photos") { // bay trong ký ức: bụi sao vàng, ảnh nằm ở lớp HTML
      mood("night"); G.uFogC.value.set("#120a0c"); G.uTop.value.set("#120a0c"); G.uHor.value.set("#3a1c10"); G.uStar.value = .4; G.uSunC.value.set(0); giant({}, c); for (const k of ["grass", "soil", "far", "props", "forest", "range", "mist", "mount", "chain", "eyes"]) O[k].visible = false;
      O.dust.visible = true; O.dust.material.uniforms.uSpd.value = c * .16; P = [0, 200, 0]; L = [0, 200.4, -4]; fade = S(t, 0, 1);
    } else if (st) { // các màn sau khi mèo già thức dậy: đêm, trăng, đom đóm
      mood("dusk", "night", st === "kid" ? .5 : 1); giant({ rock: 0, fur: 1, pup: .5, shades: st === "stage" ? (t - 1.6) / 1.5 : -1, lid: st === "party" ? .12 + .9 * S(((c * .13) % 1), .93, .965) * (1 - S(((c * .13) % 1), .965, 1)) : .05, snow: 9, nod: st === "stage" ? -.12 + .035 * sin(c * 5.2) * S(t, 3, 4) : -.28, yaw: st === "stage" ? .09 * sin(c * 2.6) * S(t, 3, 4) : .04 * sin(c * .3) }, c); base(); MU.uBelt.value = .12;
      if (st === "kid") { // từng đứa con bước ra
        const [x, z] = foot(16, 0), k = O.kids[o.kid], z0 = k?.size ?? .4, w = o.shot ? 0 : cam.aspect > 1.2 ? .95 : 0; G.uSun.value.set(dir[0] + (o.shot ? 0 : .28), .2, dir[1]); G.uKey.value.set(-.35, .62, -.7).normalize(); put(o.kid, x, z, PI / 2 + .42 + (o.shot ? .3 : -.3), { hop: o.shot ? 0 : .16 * (1 - S(t, 2.4, 3.4)) + (o.wait ? .05 : 0), s: 1.15, nod: .02 }, c); const r = 1.5 + z0 * (o.shot ? 3.4 : 4.4), e = S(t, 0, 4);
        P = [x - dir[0] * r + side[0] * (w * .8 + .25 * e), .4 + z0 * .8, z - dir[1] * r + side[1] * (w * .8 + .25 * e)]; L = [x + side[0] * w * (z0 + .35), z0 * 1.55 + (o.shot ? 0 : .12), z + side[1] * w * (z0 + .35)]; fly(1, x + dir[0] * 2, z + dir[1] * 2); G.uG1.value.set("#23402a"); G.uG2.value.set("#6b8450"); G.uRim.value.multiplyScalar(.45); lamp("#ffb055", .32, x - dir[0] * 1.8 + 1, 2.2, z - dir[1] * 1.8, .16); fov = 36; fade = S(t, 0, .7);
      } else if (st === "stage") { // cha là nghệ sĩ
        const e = S(t, 0, 7), h = at(1.6, 0, 0); P = at(mix(5.1, 4.5, e), mix(.35, .5, e), mix(-1.1, -.6, e)); L = at(1.0, 1.15, 0); fov = 34; SPOT.forEach(([f, s], i) => { const [x, z] = foot(f * 1.5, s * 1.5); put(i, x, z, PI / 2 + .42, { hop: .1, sit: true }, c); }); lamp("#ffc070", 1.5, h[0] + 14, 46, h[2] + 32, .0009); fly(1.2, ...foot(8, 0)); fade = S(t, 0, 1);
      } else { // bánh, pháo hoa, cả nhà
        const [bx, bz] = foot(4.6, 0); SPOT.forEach(([f, s], i) => { const q = foot(f * .8 + 1.4, s * 1.25 + Math.sign(s || 1) * .9); put(i, ...q, -PI / 2 + .42 - s * .1, { hop: .14, s: 1.5 }, c); });
        O.cake.visible = true; O.cake.position.set(bx, ground(bx, bz) + .04, bz); O.cake.scale.setScalar(1.15); O.flame.scale.setScalar(1.15); O.cake.u.uForm.value = S(t, .4, 2.6); O.flame.visible = t > 2.4 && !(t > 8.2); O.flame.position.copy(O.cake.position); O.flame.u.uForm.value = S(t, 2.4, 3.2); O.flame.u.uGlow.value = .8; lamp("#ffb055", 1.1, bx, 2.6, bz + 1.4, .1); fly(1, bx, bz);
        const e = S(t, 1, 12), far = mix(7, 11.5, e); P = [bx + dir[0] * far - side[0] * 1.2 * (1 - e), mix(1.5, 1.25, e), bz + dir[1] * far - side[1] * 1.2 * (1 - e)]; const h = at(1.15, .95, 0); L = [mix(bx, h[0], .1 + .3 * e), mix(1.6, 11.5, e), mix(bz, h[2], .1 + .3 * e)]; fov = mix(38, 52, e);
        if (t > 8) { O.fire.visible = true; O.fire.scale.setScalar(1); O.fire.material.uniforms.uAge.value = t - 8; O.fire.material.uniforms.uAt.value.set(bx - dir[0] * 9, 7.5, bz - dir[1] * 9); } fade = S(t, 0, 1.2);
      }
    } else if (t < CUT.meadow) { // bay trên rừng về phía ngọn núi
      mood("gold"); giant({}, c); O.birds.visible = true; O.birds.material.uniforms.uAt.value.set(-26 + t * 2.2, 25 + t * .3, -48); go(0, 12.6, [-19, 15, 62], [-3, 7.2, 13], [1, 21, -190], [5, 27, -190]); edge(-1, 12, 2.6, .5); fov = 40;
    } else if (t < CUT.pups) { // bãi cỏ của các con vật
      const d = t - 12, x = -4.4 + d * .62; mood("gold", "day", S(t, 14, 24)); giant({}, c); put(6, x, -1.6, .05, { walk: .8 }, c); put(3, x + 1.55, .15, -.1, { walk: 1 }, c); put(4, x + 3.1, -1.1, .1, { walk: .9 }, c); put(2, x + 4.2, -.1, 0, { walk: 1, hop: .06 }, c); put(7, 2.6, -2.9, -.6, { sit: true }, c); put(8, 3.4, -2.4, -2, { sit: true, hop: .05 }, c); put(5, x - 1.5, -.4, .05, { walk: 1 }, c);
      go(12, 22, [x + 1.6, .95, 6.6], [x + 1.9, 1.35, 7.6], [x + 1.4, 1.25, 0], [x + 1.6, 2.1, 0]); fov = 40; edge(12, 22, .6, .5);
    } else if (t < CUT.shelter) { // hai chú cún rượt nhau quanh heo con
      const d = t - 22, w = d * 1.5; mood("day"); giant({}, c); for (const i of [0, 1]) { const a = w + i * 2.4, r = 1.75 - i * .1; put(i, cos(a) * r, sin(a) * r * .8, -a - PI / 2, { walk: 1.25, hop: .07 }, c * 1.35); }
      put(5, 0, 0, -PI / 2 + .5 * sin(d * .9), { hop: .07, nod: -.05 }, c); put(3, 2.7, -1.1, -PI / 2 - .7, { sit: true }, c); put(2, -2.9, -1.3, -.4, { nod: .1 }, c); put(7, -2.2, .9, -.9, { sit: true }, c); put(8, 3.1, .4, -2.4, { sit: true, hop: .04 }, c);
      go(22, 31, [-.9, .62, 4.9], [.9, .95, 6.2], [0, .62, 0], [0, 1.5, 0]); fov = 40; edge(22, 31, .5, .5);
    } else if (t < CUT.storm) { // núi che chở: rừng lớn dần dưới chân núi
      mood("day"); G.uCloud.value = .75; giant({}, c); W.GROW.value = mix(.28, 1, S(t, 31.4, 38)); O.birds.visible = true; O.birds.material.uniforms.uAt.value.set(24 - (t - 31) * 2.6, 17, -52); tree(-4.6, -1.2, .6, .92 * mix(.45, 1, S(t, 31.4, 37.5)));
      put(6, -2.5, .5, -.7, { nod: .16 }, c); put(3, -3.3, 1.4, -PI / 2, { sit: true }, c); put(5, -1.7, 1.9, -1.2, { nod: .15 }, c); put(4, .2, -.3, 2.6, { nod: .2 }, c); put(2, 1.3, .6, 2.9, { nod: .1, hop: .03 }, c); put(0, 2.4, 1.8, .4, {}, c); put(1, 3.0, 1.1, 2.4, { hop: .05 }, c);
      go(31, 42, [.6, 1.3, 9.4], [1.8, 2.4, 13.5], [1.2, 3.1, 0], [2.6, 5.2, 0]); fov = 44; edge(31, 42, .6, .6);
    } else if (t < CUT.older) { // giông bão, núi đứng chắn
      const k = S(t, 42, 45) * (1 - S(t, 54, 56)); mood("day", "storm", min(1, S(t, 42, 44.4) + .55)); giant({}, c); MU.uBelt.value = 1.3;
      const fl = [[43.6, 0], [46.3, 1], [46.75, 1], [49.2, 2], [51.7, 0], [52, 2]]; let f = 0; for (const [a, i] of fl) { const e = t - a; if (e > 0 && e < .55) { const v = (1 - e / .55) * (.55 + .45 * sin(e * 60)); f = max(f, v); O.bolt[i].visible = true; O.bolt[i].position.x = [-62, 34, 96][i]; O.bolt[i].material.uniforms.a.value = v; } }
      for (const u of ["uHor", "uFogC", "uAmb"]) G[u].value.multiplyScalar(1 + f * 1.1);
      const R = O.rain.material.uniforms; O.rain.visible = true; R.uOn.value = 1.5 * k; R.uShade.value = 1; R.uTree.value.set(0, 0, -.5);
      const Q = [[-.5, 1.1], [.35, 1.35], [-1.35, .7], [1.15, .55], [1.9, -.35], [-.15, .25], [-1.6, -.75], [2.4, .9], [-2.4, .9]]; Q.forEach(([x, z], i) => put(i, x, z, t < 49 ? PI / 2 + x * .16 : -PI / 2 - x * .3, { sit: true, nod: t < 49 ? -.12 : .06 }, c)); lamp("#ffab58", .95 * S(t, 48, 51), 0, 2, 1.4, .16); fly(1.1 * S(t, 48, 51), 0, 0);
      if (t < 49) go(42, 49, [-.4, .8, 6.4], [.6, 1.1, 8.4], [0, 1.7, 0], [1.4, 2.5, 0]); else go(49, 56, [2.7, .85, 5], [1.5, 1.0, 5.6], [.1, .75, 0], [0, .95, 0]); fov = t < 49 ? 46 : 38; edge(42, 56, .7, .7); if (abs(t - 49) < .3) fade *= abs(t - 49) / .3;
    } else if (t < CUT.walk) { // một ngày núi cao thêm một xíu, già thêm một xíu
      const g = S(t, 59.2, 63.5); mood("dusk"); giant({ big: 1 + .13 * g, snow: 1.45 - .4 * g }, c); O.birds.visible = t > 59.4; O.birds.material.uniforms.uAt.value.set(8 + (t - 59.4) * 5, 13 + (t - 59.4) * 2.4, -62); const sh = S(t, 59, 60) * (1 - S(t, 62.8, 64)) * .05;
      const Q = [[-.7, .6], [.15, .95], [-1.6, .1], [1.0, .15], [1.95, -.5], [.6, -.75], [-2.3, -.9], [2.7, .6], [-2.9, .5]]; Q.forEach(([x, z], i) => put(i, x, z, PI / 2 - x * .1 - .1, { nod: -.16, hop: t > 60 && t < 63 ? .05 : 0, sit: i === 3 || i > 6 }, c));
      go(56, 69, [-1.6, 1.0, 7.6], [.6, 1.25, 8.8], [1.2, 2.3, -1], [1.9, 2.75, -1]); P = P.map((v, i) => v + sin(c * 47 + i * 9) * sh); fov = 42; edge(56, 69, .9, .6);
    } else if (t < CUT.climb) { // rủ nhau lại gần
      const d = t - 69, z = -8 - d * 1.15; mood("dusk", "dawn", S(t, 69, 77) * .5); giant({ big: 1.13, snow: 1.05 }, c); const Q = [[-.5, -1.7], [.5, -1.3], [-1.35, .5], [.7, .1], [1.7, 1.0], [-.1, 1.5], [-1.0, 2.3], [1.4, 2.4], [-2.1, 1.7]]; Q.forEach(([x, q], i) => put(i, x, z + q, PI / 2 + .05 * sin(i), { walk: i > 6 ? 0 : 1, hop: i > 6 ? .12 : i < 2 ? .05 : 0 }, c));
      go(69, 77, [-2.3, .85, z + 6], [1.6, 2.3, z + 8.4], [.3, 1.9, z], [1, 3.6, z - 4]); fov = 42; edge(69, 77, .6, 0);
    } else if (t < CUT.wake) { // bay lên, xuyên qua mây tới sát ngọn núi
      mood("dusk", "dawn", .5 + .5 * S(t, 77, 86)); const k = S(t, 83.4, 88.4); giant({ big: mix(1.13, 1, k), snow: mix(1.05, 1.75, S(t, 83, 87)), rock: 1 - k }, c); MU.uGate.value = S(t, 77, 80); const e = (t - 77) / 12, q = e * e * (3 - 2 * e), a = [1.6, 2.6, -14], m = [2, 24, -58], b = at(3.5, 1.5, .1); P = [0, 1, 2].map(i => (1 - q) ** 2 * a[i] + 2 * q * (1 - q) * m[i] + q * q * b[i]); const h = at(1.1, 1.2, 0); L = [mix(4, h[0], q), mix(9, h[1], S(t, 77, 86)), mix(-90, h[2], q)]; fov = mix(42, 40, q); vl = [.9 * S(t, 82.4, 84.8) * (1 - .94 * S(t, 87.2, 89))]; O.grass.visible = P[1] < 16;
    } else if (t < CUT.awe) { // tảng đá thở, mọc lông, mở mắt
      mood("dawn"); const fu = S(t, 89.6, 93.6), lid = 1 - .5 * S(t, 95, 96.1) + .42 * S(t, 96.25, 96.6) - .82 * S(t, 96.9, 98.4); giant({ rock: 0, fur: fu, snow: 1.75, lid, pup: mix(.12, .46, S(t, 98, 99.6)), nod: -.05 * S(t, 96.6, 99) }, c); O.grass.visible = O.props.visible = false; MU.uGate.value = 1 - S(t, 89, 93); vl = [.054 * (1 - S(t, 89, 90))];
      const p0 = at(3.5, 1.5, .1), p1 = at(2.55, 1.5, .34), h0 = at(1.1, 1.2, 0), h1 = at(1.25, 1.4, .06); go(89, 100, p0, p1, h0, h1); fov = mix(40, 34, S(t, 90, 99));
    } else if (t < CUT.dive) { // lùi ra: cả ngọn núi là cha, các con đứng dưới chân
      mood("dawn"); giant({ rock: 0, fur: 1, snow: 9, lid: .06 + S(t, 105.6, 105.85) * (1 - S(t, 105.95, 106.25)), nod: mix(-.05, -.3, S(t, 103, 107)), pup: .5, yaw: .05 * sin(c * .35) }, c); base(); MU.uBelt.value = .16;
      const b0 = at(3.4, 1.0, .5), f1 = foot(33, -5), f2 = foot(29.5, -2.5); SPOT.forEach(([f, s], i) => { const q = foot(f * 1.1 + 21, s * 1.25 - 2.4); put(i, ...q, PI / 2 + .42 - s * .06, { nod: -.2, hop: t > 103 ? .09 : 0, sit: i === 3 || i > 6 }, c); });
      if (t < 107) go(100, 107, b0, [f1[0], 1.3, f1[1]], at(1.2, 1.2, 0), at(1.1, .7, 0)); else go(107, 113, [f1[0], 1.3, f1[1]], [f2[0], 1.15, f2[1]], at(1.1, .7, 0), at(1.1, .74, 0)); fov = mix(40, 47, S(t, 100, 105)); fly(.7, ...foot(24, 0));
    } else { // lao vào con ngươi vàng
      mood("dawn"); giant({ rock: 0, fur: 1, snow: 9, lid: 0, nod: -.3, pup: mix(.5, .7, S(t, 114, 117)) }, c); base(); const f2 = foot(29.5, -2.5), e = S(t, 113, 117.6) ** 1.4, E = eye(1); O.grass.visible = t < 114.2; const p0 = [f2[0], 1.15, f2[1]], p1 = [E[0] + dir[0] * 3.2, E[1] + .3, E[2] + dir[1] * 3.2]; P = p0.map((v, i) => mix(v, p1[i], e)); const l0 = at(1.1, .74, 0); L = l0.map((v, i) => mix(v, E[i], S(t, 113, 115.4))); fov = mix(47, 30, e); vl = [S(t, 116.2, 117.8), "#0d0704"];
    }
    if (P[1] < 16 && st !== "photos") { P[1] = max(P[1] + ground(P[0], P[2]), ground(P[0], P[2]) + .35); L[1] += L[1] < 10 ? ground(L[0], L[2]) : 0; }
    cam.position.set(P[0] + sin(c * .7) * .015, P[1] + sin(c * .9 + 1) * .015, P[2]); cam.lookAt(...L); const [px, py] = o.pan ?? [0, 0], w = innerWidth, h = innerHeight; px || py ? cam.setViewOffset(w, h, -px * w, -py * h, w, h) : cam.clearViewOffset();
    const f = V(L[0] - P[0], 0, L[2] - P[2]).normalize(); G.uCen.value.set(P[0] + f.x * 9, 0, P[2] + f.z * 9); veil(...vl); W.render(fov, fade);
  };
  return { film, CUT, S, mix };
};
}

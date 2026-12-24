// Thế giới 3D của câu chuyện. Con vật là hàng chục nghìn sợi lông, núi là lưới biến hình. Dùng three.js bản UMD.
window.buildWorld = async (canvas, step) => {
const T3 = THREE, { sin, cos, PI, min, max, hypot, sqrt } = Math;
T3.ColorManagement.enabled = false;
let seed = 26122026; const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; // cố định để lần nào cây cũng y hệt
const V = (x, y, z) => new T3.Vector3(x, y, z), hex = h => new T3.Color(h);
const small = min(screen.width, screen.height) < 600, Q = small ? .55 : 1;
const ground = (x, z) => .35 * sin(x * .22) + .3 * sin(z * .31 + x * .1) + .12 * sin(x * .7 + z * .5);
const GROUND = `float gh(vec2 p){return .35*sin(p.x*.22)+.3*sin(p.y*.31+p.x*.1)+.12*sin(p.x*.7+p.y*.5);}`;

const gl = new T3.WebGLRenderer({ canvas, powerPreference: "high-performance" });
gl.outputColorSpace = T3.LinearSRGBColorSpace; gl.autoClear = false;
const scene = new T3.Scene(), cam = new T3.PerspectiveCamera(40, 1, .1, 900);

// Uniform dùng chung cho cả cảnh
const G = {}; for (const k of ["uT", "uPx", "uFog", "uAsp", "uStar", "uCloud", "uSunR", "uWind", "uLr", "uOrtho", "uSh", "uSkM", "uShA", "uShB", "uAmA", "uAmB"]) G[k] = { value: 0 };
for (const k of ["uKeyC", "uAmb", "uFogC", "uRim", "uTop", "uHor", "uSunC", "uG1", "uG2", "uLc"]) G[k] = { value: hex(0) };
for (const k of ["uKey", "uSun", "uLp", "uCen"]) G[k] = { value: V(0, 1, 0) };
// Ảnh trời, vỏ cây, đất, vải, hoa lá, đá: Poly Haven (CC0), nằm trong assets.js
const TEX = {}, PH = window.PH, maxA = gl.capabilities.getMaxAnisotropy();
await Promise.all(Object.keys(PH.img).map(async k => { const im = new Image(); im.src = "data:image/webp;base64," + PH.img[k]; await im.decode(); const t = TEX[k] = new T3.Texture(im); t.wrapS = t.wrapT = T3.RepeatWrapping; t.anisotropy = Math.min(8, maxA); t.flipY = !/_0/.test(k); t.needsUpdate = true; if (k.startsWith("sky")) { t.generateMipmaps = false; t.minFilter = T3.LinearFilter; t.wrapT = T3.ClampToEdgeWrapping; } }));
const blank = new T3.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); blank.needsUpdate = true;
G.uSkA = { value: TEX.sky_gold }; G.uSkB = { value: TEX.sky_gold }; G.uShT = { value: blank }; G.uShM = { value: new T3.Matrix4() };
const mat = (vs, fs, u = {}, o = {}) => new T3.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: { ...G, ...u }, ...o });
const LIGHT = `uniform vec3 uKey,uKeyC,uAmb,uFogC,uRim,uLp,uLc;uniform float uFog,uLr,uSh;uniform sampler2D uShT;uniform mat4 uShM;
float shade(vec3 w,vec3 N){if(uSh<.01)return 1.;vec3 s=(uShM*vec4(w+N*.05+uKey*.05,1.)).xyz*.5+.5;if(s.x<.01||s.x>.99||s.y<.01||s.y>.99||s.z>1.)return 1.;float a=0.;for(int i=0;i<5;i++){vec2 o=i==0?vec2(0.):i==1?vec2(1.,.4):i==2?vec2(-.4,1.):i==3?vec2(-1.,-.4):vec2(.4,-1.);a+=step(s.z-.0016,texture2D(uShT,s.xy+o*.0011).r);}return mix(1.,a*.2,uSh);}
vec3 lit(vec3 c,vec3 N,vec3 w,float dist){vec3 V=normalize(cameraPosition-w);float k=max(dot(N,uKey)*.7+.3,0.)*sqrt(.06+.94*shade(w,N));
vec3 L=uLp-w;float ld=length(L);vec3 pl=uLc*max(dot(N,L/ld)*.6+.4,0.)/(1.+ld*ld*uLr);
return c*(uAmb*(.65+.35*N.y)+uKeyC*k*k+pl)+uRim*pow(1.-abs(dot(N,V)),3.)*(.35+k)*(.25+c);}
vec3 fog(vec3 c,float d){float f=d*uFog;return mix(uFogC,c,exp(-f*f));}`;

// ---------- Nét cọ: shader chung cho mèo, sư tử, cây, bánh ----------
const VS = `
#ifdef MESH
varying vec3 vN,vW;varying vec2 vUv;
#endif
attribute vec3 aDir,aCol,aPiv;attribute vec4 aX;uniform float uT,uPx,uForm,uWalk,uPh,uHead,uYaw,uNod,uSz,uScat,uCat,uGlow,uFly,uWind,uAsp,uLid;
uniform vec3 uA,uB,uC,uTint,uDrift;varying vec3 vC;varying vec2 vD;varying float vA,vH;uniform float uOrtho;${LIGHT}
mat2 R(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
void main(){vec3 p=position,n=normal,d=aDir;float k=aX.y,r=aX.x;
if(k==1.){float s=uPh+aX.z,lo=clamp((aPiv.y-p.y)*1.3,0.,1.);mat2 m=R(sin(s)*.4*uWalk+uFly*(aPiv.x>0.?1.5:-1.25));p.xy=m*(p.xy-aPiv.xy)+aPiv.xy;n.xy=m*n.xy;d.xy=m*d.xy;p.y+=max(0.,cos(s))*.13*uWalk*lo;}
else if(k==2.){float e=length(p-aPiv);p.z+=sin(uT*1.3-e*1.7)*e*.2*aX.z;}
else if(k==3.||k==5.){if(k==5.){float e=length(p-aPiv);p+=vec3(sin(uT*1.6+p.y*4.),0.,sin(uT*1.3+p.y*3.+p.z*2.))*.07*e;}
 p=(p-aPiv)*uHead;mat2 m=R(uNod+sin(uT*.9)*.03),y=R(uYaw);p.xy=m*p.xy;n.xy=m*n.xy;d.xy=m*d.xy;p.xz=y*p.xz;n.xz=y*n.xz;d.xz=y*d.xz;p+=aPiv;}
else if(k==4.){float w=uWind;p+=vec3(sin(uT*1.4+p.x*.8+r*6.),sin(uT*2.1+r*9.)*.5,cos(uT*1.2+p.z*.7+r*4.))*(.05+.13*w);p.x+=w*.25*sin(uT*.8+p.y*.5);d+=vec3(sin(uT*3.+r*20.))*.3;}
else if(k==6.){float h=aX.z;p.x+=sin(uT*9.+h*5.+aPiv.x*30.)*.018*h;p.y+=sin(uT*13.+r*9.)*.012*h;}
else if(k==7.){p+=vec3(sin(uT*.5+r*40.),sin(uT*.7+r*70.)*.6,cos(uT*.4+r*90.))*.7;}
else if(k==8.){float v=aX.z,q=uT*(3.+uWalk*2.5+uFly*5.)-v*5.5+p.z*1.4,e=sin(q)*.13+sin(q*1.7+p.z*3.)*.05;p+=n*e*v*(1.+uWind*.5);n=normalize(n-d*cos(q)*.55*v);}
if(uCat>.5&&k!=3.)p+=n*sin(uT*1.7)*.006;
float f=clamp(uForm*1.7-r*.7,0.,1.);f=f*f*(3.-2.*f);vec3 h=fract(sin(vec3(r*917.3,r*431.7,r*733.1))*43758.5)-.5;
float a=(1.-f)*(3.+r*3.);h.xz=R(a)*h.xz;
vec4 w=modelMatrix*vec4(p,1.);w.xyz+=(h*uScat+uDrift*(.4+r))*(1.-f);
vec3 N=normalize(mat3(modelMatrix)*n);if(k==8.&&dot(N,cameraPosition-w.xyz)<0.)N=-N;vec4 mv=viewMatrix*w;float dist=-mv.z;gl_Position=projectionMatrix*mv;
vec4 q=projectionMatrix*(mv+vec4(mat3(viewMatrix)*mat3(modelMatrix)*d*.05,0.));vec2 dd=(q.xy/q.w-gl_Position.xy/gl_Position.w)*vec2(uAsp,-1.);vD=length(dd)>1e-6?normalize(dd):vec2(0.,1.);
vec3 c=aCol;if(uCat>.5){c=mix(mix(uA,uB,min(aCol.x,1.)),uC,aCol.y)*(.72+.5*aCol.z);if(aCol.x>2.5)c=vec3(.02,.015,.02);else if(aCol.x>1.5)c=vec3(1.7,1.05,.2);if(k==3.&&aX.z>.5&&aX.z-2.>1.1-2.3*uLid)c=uA*.62;}
c*=uTint;
#ifdef ADD
float tw=k==7.?.35+.65*pow(.5+.5*sin(uT*2.+r*60.),2.):.8+.2*sin(uT*2.5+r*80.);vC=c*tw*uGlow;vA=f;
#else
bool eye=uCat>.5&&aCol.x>1.5&&aCol.x<2.5&&uLid<.5;vC=fog(eye?c*(.95+uGlow):lit(c,N,w.xyz,dist)+c*uGlow,dist)+vec3(1.1,.62,.2)*(1.-f)*1.1;vA=1.;
#endif
vH=aX.w<0.?1.:0.;
#ifdef MESH
vN=N;vW=w.xyz;vUv=uv;vC=c;vA=f;w.xyz-=(h*uScat+uDrift*(.4+r))*(1.-f);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;
#endif
gl_PointSize=min(abs(aX.w)*uSz*length(modelMatrix[0].xyz)*uPx/(uOrtho>.5?1.:dist),200.)*mix(.13,1.,f*f)*step(.004,f);}`;
const FS = `varying vec3 vC;varying vec2 vD;varying float vA,vH;uniform float uThin,uLeaf,uGlow,uSz;
#ifdef MESH
varying vec3 vN,vW;varying vec2 vUv;uniform sampler2D uMap,uNor;uniform vec4 uRep;${LIGHT}
float hh(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
void main(){float e=vA*1.15-hh(floor(vUv*uRep.xy*90.));if(e<0.)discard;vec2 t=vUv*uRep.xy;vec3 N=normalize(vN),nm=texture2D(uNor,t).xyz*2.-1.;
vec3 a=dFdx(vW),b=dFdy(vW);vec2 s=dFdx(t),z=dFdy(t);vec3 A=cross(b,N),B=cross(N,a),X=A*s.x+B*z.x,Y=A*s.y+B*z.y;float m=inversesqrt(max(max(dot(X,X),dot(Y,Y)),1e-12));N=normalize(X*m*nm.x*uRep.z+Y*m*nm.y*uRep.z+N*nm.z);if(uRep.w>.5&&dot(N,cameraPosition-vW)<0.)N=-N;
vec3 c=vC*(uRep.w>.5?vec3(1.):texture2D(uMap,t).rgb*2.3);float d=distance(cameraPosition,vW);gl_FragColor=vec4(fog(lit(c,N,vW,d)+c*uGlow,d)+vec3(1.4,.75,.2)*(1.-smoothstep(0.,.25,e))*step(vA,.98),1.);}
#else
void main(){vec2 q=gl_PointCoord*2.-1.;float u=dot(q,vD),w=dot(q,vec2(-vD.y,vD.x));
if(uLeaf>.5){float g=.5*(1.-u)*sqrt(max(0.,1.+u));if(abs(w)>g)discard;float rib=smoothstep(.07,.0,abs(w))+.35*smoothstep(.75,1.,sin((u-abs(w)*1.3)*22.));gl_FragColor=vec4(vC*(w>0.?1.08:.8)*(.88+.2*u)*(1.+.35*rib),1.);return;}
float v=w/mix(uThin,(uSz>1.2?.24:.16)*(1.15-u*.8),vH),r=u*u+v*v;if(r>1.)discard;
#ifdef ADD
gl_FragColor=vec4(vC*(1.-r)*(1.-r)*vA,1.);
#else
gl_FragColor=vec4(vC*mix(.84+.2*u,.86+.42*u,vH),clamp((1.-r)/max(fwidth(r),1e-4),0.,1.));
#endif
}
#endif`;
const make = (geo, o = {}) => {
  const u = { uForm: 1, uWalk: 0, uPh: 0, uHead: 1, uYaw: 0, uNod: 0, uSz: 1, uScat: 6, uCat: 0, uGlow: 0, uFly: 0, uLeaf: 0, uThin: .5, uLid: 0 };
  const U = {}; for (const k in u) U[k] = { value: o[k] ?? u[k] };
  for (const k of ["uA", "uB", "uC", "uTint"]) U[k] = { value: hex(o[k] ?? "#fff") };
  U.uDrift = { value: o.uDrift ?? V(0, 1.5, 0) };
  if (o.map) { U.uMap = { value: TEX[o.map] ?? blank }; U.uNor = { value: TEX[o.map + "N"] }; U.uRep = { value: new T3.Vector4(...o.rep) }; }
  const m = mat(VS, FS, U, o.add ? { defines: { ADD: 1 }, blending: T3.AdditiveBlending, depthWrite: false, transparent: true } : o.map ? { defines: { MESH: 1 }, side: T3.DoubleSide } : { alphaToCoverage: true });
  if (o.map) { const p = new T3.Mesh(geo, m); p.frustumCulled = false; p.u = U; p.visible = false; p.layers.enable(1); scene.add(p); return p; }
  const g = new T3.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
  g.setDrawRange(0, geo.attributes.position.count);
  const p = new T3.Points(g, m); p.full = g.drawRange.count; p.sz = U.uSz.value; p.frustumCulled = false; p.u = U; p.visible = false; if (!o.add) p.layers.enable(1); scene.add(p); return p;
};
const toGeo = a => {
  const g = new T3.BufferGeometry();
  ["position", "normal", "aDir", "aCol", "aX", "aPiv"].forEach((name, k) => { const s = k === 4 ? 4 : 3, f = new Float32Array(a.length * s); for (let i = 0; i < a.length; i++) { const e = a[i][k]; for (let j = 0; j < s; j++) f[i * s + j] = e[j]; } g.setAttribute(name, new T3.BufferAttribute(f, s)); });
  return g;
};
const mesh = (a, uv, idx) => { const g = toGeo(a); g.setAttribute("uv", new T3.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g; };
class Bag { // gom điểm rồi trộn thứ tự, nhờ vậy máy yếu chỉ cần vẽ một phần
  constructor() { this.a = []; }
  add(p, n, d, c, x, piv = [0, 0, 0]) { this.a.push([p, n, d, c, x, piv]); }
  geo() {
    const a = this.a; for (let i = a.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; }
    return toGeo(a);
  }
}

// ---------- Nặn hình bằng SDF ----------
const cone = (a, ra, b = a, rb = ra) => {
  const [x, y, z] = a, X = b[0] - x, Y = b[1] - y, Z = b[2] - z, L = X * X + Y * Y + Z * Z || 1e-9;
  const f = (px, py, pz) => { const h = max(0, min(1, ((px - x) * X + (py - y) * Y + (pz - z) * Z) / L)); return hypot(px - x - X * h, py - y - Y * h, pz - z - Z * h) - ra - (rb - ra) * h; };
  f.w = (sqrt(L) + ra + rb) * (ra + rb); f.at = h => [x + X * h, y + Y * h, z + Z * h, ra + (rb - ra) * h]; return f;
};
const sdf = (prims, k) => (x, y, z) => { let d = 9; for (const p of prims) { const e = p(x, y, z), h = max(k - Math.abs(d - e), 0) / k; d = min(d, e) - h * h * k * .25; } return d; };
const sculpt = (bag, groups, total) => {
  for (const g of groups) { g.f = sdf(g.prims, g.k ?? .16); g.w = g.prims.reduce((s, p) => s + p.w, 0); }
  const W = groups.reduce((s, g) => s + g.w, 0);
  for (const g of groups) for (let i = 0, n = total * g.w / W * (g.dens ?? 1) | 0; i < n; i++) {
    let r = rnd() * g.w, q = g.prims[0]; for (const p of g.prims) if ((r -= p.w) < 0) { q = p; break; }
    let [x, y, z, R] = q.at(rnd()), nx, ny, nz; const c = rnd() * 2 - 1, a = rnd() * 2 * PI, s = sqrt(1 - c * c); x += s * cos(a) * R; y += c * R; z += s * sin(a) * R;
    for (let it = 0; it < 3; it++) { const d = g.f(x, y, z), e = .004; nx = g.f(x + e, y, z) - d; ny = g.f(x, y + e, z) - d; nz = g.f(x, y, z + e) - d; const l = hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; x -= nx * d; y -= ny * d; z -= nz * d; }
    if (!g.keep && groups.some(o => o !== g && o.f(x, y, z) < -.05)) continue;
    g.emit(bag, [x, y, z], [nx, ny, nz]);
  }
};
const flow = (n, f, lift) => { const k = n[0] * f[0] + n[1] * f[1] + n[2] * f[2]; return [f[0] - n[0] * k + n[0] * lift, f[1] - n[1] * k + n[1] * lift, f[2] - n[2] * k + n[2] * lift]; };
const S = .062; // cỡ nét lông
const fur = (kind, phase, piv, dir, pat, size = S, bare) => (bag, p, n) => {
  const near = bare ? max(.3, min(1, bare(p))) : 1;
  const hair = rnd() > .26, j = hair ? .012 + rnd() * .04 * near : 0, d = flow(n, dir, hair ? (.32 + rnd() * .3) * near : .15), c = rnd() * .22; if (hair) for (let i = 0; i < 3; i++) d[i] += (rnd() - .5) * .5;
  bag.add([p[0] + n[0] * j, p[1] + n[1] * j, p[2] + n[2] * j], n, d, [...pat(p, n), hair ? .3 + rnd() * .7 : .1 + rnd() * .3], [rnd(), kind, phase, hair ? -size * (.95 + rnd() * .75) * (.4 + .6 * near) : size * (.85 + rnd() * .3)], piv);
};
const stripe = v => max(0, min(1, (sin(v) - .25) * 2.2));

// Đầu từng loài: khối nặn, mắt [x,y,z], mũi [x,y], vùng lông sáng, vằn
const cat2 = (x, y, z) => hypot(y + .13, z * .85);
const HEAD = {
  meo: { eye: [.288, .07, .15], nose: [.4, -.05], nw: .062, whisk: 1, mouth: 1, pr: (at, s) => [cone(at(.1, -.1, .13 * s), .17), cone(at(.25, -.11, .055 * s), .105), cone(at(-.02, .2, .18 * s), .12, at(-.05, .48, .25 * s), .018)], chin: .085,
    pat: (x, y, z) => [y > .1 && y < .34 ? stripe(z * 48 + 1.5) * .9 : x < .12 ? stripe(y * 30) * .6 : 0, x > .2 && cat2(x, y, z) < .12 ? 1 : 0] },
  trau: { eye: [.13, .06, .235], nose: [.545, -.17], nw: .1, pw: 2, pr: (at, s) => [cone(at(.1, -.05, .05 * s), .25, at(.38, -.19, .06 * s), .165), cone(at(-.05, .04, .24 * s), .09, at(-.1, -.02, .52 * s), .05), cone(at(-.03, .2, .15 * s), .075, at(-.1, .31, .33 * s), .055), cone(at(-.1, .31, .33 * s), .055, at(-.2, .5, .34 * s), .016)], chin: .1,
    pat: (x, y, z) => [y > .22 && z > .1 ? 0 : .25 * stripe(x * 9 + y * 7), y > .24 && z > .16 ? .9 : x > .4 ? .55 : y < -.24 ? .8 : 0] },
  de: { eye: [.13, .06, .195], nose: [.485, -.15], nw: .055, pw: 1.3, beard: 1, pr: (at, s) => [cone(at(.1, -.03, .03 * s), .21, at(.36, -.16, .03 * s), .115), cone(at(-.04, .06, .2 * s), .08, at(-.03, -.12, .43 * s), .045), cone(at(-.03, .2, .09 * s), .06, at(-.13, .36, .12 * s), .04), cone(at(-.13, .36, .12 * s), .04, at(-.27, .45, .13 * s), .012)], chin: .07, skull: .26,
    pat: (x, y, z) => [y > .25 ? 1 : z > .28 ? .85 : z > .07 && x > .05 && y > -.06 ? .8 : 0, x > .3 ? 1 : 0] },
  cho: { eye: [.27, .08, .13], nose: [.49, -.07], nw: .07, pw: 1.7, mouth: 1.2, pr: (at, s) => [cone(at(.1, -.1, .1 * s), .18), cone(at(.2, -.1, .03 * s), .14, at(.39, -.12, .03 * s), .095), cone(at(-.03, .22, .2 * s), .1, at(.02, -.06, .35 * s), .075)], chin: .07,
    pat: (x, y, z) => [z > .27 ? 1 : 0, x > .24 && z < .14 && y < .02 || z < .035 && x > .1 ? 1 : 0] },
  heo: { eye: [.22, .1, .17], nose: [.5, -.09], nw: .05, pw: 2, snout: 1, pr: (at, s) => [cone(at(.1, -.08, .1 * s), .2), cone(at(.2, -.09, 0), .17, at(.43, -.1, 0), .118), cone(at(-.03, .22, .17 * s), .085, at(.1, .4, .27 * s), .03)], chin: .07, skull: .31,
    pat: (x, y, z) => [y > .24 && z > .14 ? .9 : x > .33 ? .45 : z > .16 && x > .05 && y < .02 && y > -.16 ? .5 : 0, y < -.2 ? .4 : 0] },
  gia: { eye: [.3, .06, .16], nose: [.47, -.05], nw: .075, glass: 1, whisk: 1, mouth: 1.5, brow: 1, pr: (at, s) => [cone(at(.02, -.12, .19 * s), .22, at(-.06, -.2, .28 * s), .12), cone(at(.2, -.11, .065 * s), .14, at(.32, -.14, .07 * s), .115), cone(at(-.04, .2, .2 * s), .15, at(-.1, .56, .3 * s), .02)], chin: .12,
    pat: (x, y, z) => { const w = x > .2 && cat2(x, y, z) < .175 || x > .14 && y > .17 && y < .3 && z > .07 && z < .24 || x < .26 && y < -.1 && z > .16; return [w ? 0 : y > .1 && z < .16 ? stripe(y * 50) * (z < .13 ? .9 : .3) : stripe(y * 30 + z * 12) * .9, w ? 1 : y > .4 && x > -.06 ? .7 : 0]; } },
  tho: { eye: [.2, .07, .2], nose: [.36, -.06], nw: .035, pw: 1.8, whisk: 1, mouth: 1, pr: (at, s) => [cone(at(.12, -.1, .1 * s), .17), cone(at(.2, -.12, .04 * s), .11), cone(at(-.05, .25, .1 * s), .08, at(-.16, .82, .16 * s), .055)], chin: .06, skull: .3,
    pat: (x, y, z) => [.15 * stripe(y * 9), y > .4 && x > -.1 ? .9 : x > .2 && y < -.04 ? .8 : 0] },
};
const headGroup = (o, kind) => {
  const H = HEAD[kind], at = (x, y, z) => [o[0] + x, o[1] + y, o[2] + z], pr = [cone(at(0, 0, 0), H.skull ?? .33), ...H.pr(at, 1), ...H.pr(at, -1), cone(at(H.nose[0] - .13, H.nose[1] - .13, 0), H.chin)];
  const [ex, ey, ez] = H.eye, eyes = [1, -1].map(s => at(ex, ey, ez * s)), nose = at(...H.nose, 0);
  const base = fur(3, 0, o, [-1, .1, 0], p => H.pat(p[0] - o[0], p[1] - o[1], Math.abs(p[2] - o[2])), S * (H.glass ? .6 : .85), p => min(...[...eyes, nose].map(e => hypot(p[0] - e[0], p[1] - e[1], p[2] - e[2]))) * (H.glass ? 7 : 3.2) - .1);
  return { prims: pr, k: .1, dens: 1.5, emit: (b, p, n) => { if (eyes.some(e => hypot(p[0] - e[0], p[1] - e[1], p[2] - e[2]) < .084) || hypot(p[0] - nose[0], p[1] - nose[1], p[2]) < H.nw * (H.snout ? 2 : .75)) return; base(b, p, n); },
    extra(b) {
      const put = (p, n, d, c, z, lid = 0) => b.add(p, n, d, [c, c ? 0 : 1, 1], [rnd(), 3, lid, z], o);
      if (!H.glass) eyes.forEach((e, i) => {
        const s = i ? -1 : 1, l = hypot(ex, ey, ez), n = [ex / l, ey / l, ez * s / l], tz = hypot(n[0], n[2]), t = [-n[2] / tz, 0, n[0] / tz], f = kind === "tho" || kind === "trau" ? .03 : 0;
        for (let k = 0; k < 1500; k++) { const a = rnd() * 2 * PI, r = sqrt(rnd()), x = cos(a) * r * .086, y = sin(a) * r * .076, pupil = Math.abs(x) < .038 * (H.pw ?? 1) * sqrt(max(0, 1 - (y / .074) ** 2)), lid = H.brave && y > .036 + x * s * .3, off = f + (lid ? .05 : pupil ? .04 : .03);
          put([e[0] + t[0] * x + n[0] * off, e[1] + y + n[1] * off, e[2] + t[2] * x + n[2] * off], n, [0, 1, 0], pupil || lid || r > .9 ? 3 : 2, .021, 2 + y / .076); }
        const g = f + .052, G = [e[0] + n[0] * g + t[0] * .02, e[1] + .012, e[2] + n[2] * g + t[2] * .02]; for (let k = 0; k < 14; k++) put(G, n, [0, 1, 0], 0, .03, 2.2);
        if (H.whisk) for (let w = 0; w < 4; w++) for (let k = 0; k < 26; k++) { const h = k / 26; put([nose[0] - .09 - h * .12, nose[1] - .04 - w * .022 + h * (.09 - w * .06), o[2] + s * (.1 + h * .42)], n, [-.3, .2 - w * .12, s], 0, .016 * (1.2 - h)); }
        if (H.mouth) for (let k = 0; k < 90; k++) { const h = k / 90, w = H.mouth; put([nose[0] + .022 - h * h * .05 * w, nose[1] - .05 * w - sin(h * PI) * .035 * w, s * h * .085 * w], [1, 0, 0], [0, 0, s], 3, .016 * w); }
      });
      if (H.snout) { for (let k = 0; k < 1500; k++) { const a = rnd() * 2 * PI, r = sqrt(rnd()), y = sin(a) * r * .1, z = cos(a) * r * .125, hole = hypot((Math.abs(z) - .045) / .02, y / .034) < 1; put([nose[0] + .06 - r * r * .02, nose[1] + y, z], [1, .1, 0], [0, 1, 0], hole ? 3 : 1, .024); } return; }
      if (H.brow) for (const s of [1, -1]) for (let w = 0; w < 9; w++) for (let k = 0; k < 40; k++) { const h = k / 40; put([ex - .02 + h * .13 + w * .006, ey + .15 + h * (.1 + w * .012) - h * h * .16, s * (ez - .05 + w * .02 + h * .1)], [.7, .5, 0], [.6, .4, s * .5], 0, .02 * (1.2 - h)); }
      for (let k = 0; k < 500; k++) { const y = rnd(), z = (rnd() * 2 - 1) * y; put([nose[0] + .03 - Math.abs(z) * .25 * H.nw, nose[1] - .02 + y * .05, z * H.nw], [1, .2, 0], [0, 1, 0], 3, .022); }
      if (H.beard) for (let k = 0; k < 260; k++) { const h = rnd(); b.add([nose[0] - .15 - h * .03 + (rnd() - .5) * .06 * (1 - h), nose[1] - .17 - h * .2, (rnd() - .5) * .09 * (1 - h)], [.5, 0, rnd() - .5], [0, -1, 0], [0, 1, rnd()], [rnd(), 3, 0, .045], o); }
    } };
};
const finish = (groups, n) => { const b = new Bag(); sculpt(b, groups, n); for (const g of groups) g.extra?.(b); return b; };
const chain = (pts, r, dr) => pts.slice(1).map((p, i) => cone(pts[i], r - i * dr, p, r - (i + 1) * dr));

// Bốn chân đứng / đi. m là độ vạm vỡ của ba
const BODY = {
  meo: { r: .36, tail: [[-1, 1.28, 0], [-1.35, 1.24, 0], [-1.68, 1.4, 0], [-1.88, 1.72, 0], [-1.86, 2.06, 0]], tr: .1, head: [1.2, 1.8, 0], n: 30000, sock: .24, pat: p => stripe(p[0] * 15 + sin(p[1] * 5) * .8), leg: p => stripe(p[1] * 21) * .85 },
  trau: { r: .46, m: 1.15, tail: [[-1.1, 1.3, 0], [-1.24, 1.0, 0], [-1.26, .7, 0]], tr: .05, head: [1.22, 1.62, 0], n: 30000, sock: .34, sv: .75, pat: p => .3 * stripe(p[0] * 5 + p[1] * 8), leg: () => .15 },
  de: { r: .35, m: .8, tail: [[-1, 1.38, 0], [-1.16, 1.56, 0]], tr: .09, head: [1.16, 1.92, 0], n: 28000, sock: 0, pat: p => sin(p[0] * 3.1 + 1.2) * sin(p[2] * 3 + p[1] * 4 + .6) > .22 ? 1 : 0, leg: p => p[1] < .17 ? 1 : 0 },
  heo: { r: .43, m: .95, tail: [[-1.08, 1.3, 0], [-1.2, 1.42, .07], [-1.25, 1.32, .12], [-1.31, 1.4, .02], [-1.36, 1.5, .04]], tr: .05, head: [1.02, 1.5, 0], n: 28000, sock: .12, sv: 0, pat: () => 0, leg: p => p[1] < .12 ? 1 : 0 },
  cho: { r: .34, tail: [[-1, 1.35, 0], [-1.22, 1.62, 0], [-1.08, 1.86, 0]], tr: .1, head: [1.12, 1.82, 0], n: 26000, sock: .3, pat: p => p[0] < -.1 && p[1] > 1.2 && p[0] > -.6 ? .8 : 0, leg: () => 0 },
};
const walkBag = kind => {
  const K = BODY[kind], m = K.m ?? 1, R = K.r, h = K.head;
  const leg = (x, z, ph, front) => {
    const piv = [x, 1.12, z], w = m, c = front ? [cone([x, 1.12, z], .18 * w, [x + .02, .58, z], .1 * w), cone([x + .02, .58, z], .1 * w, [x, .12, z], .075 * w), cone([x + .02, .075, z], .08 * w, [x + .1, .07, z], .085 * w)]
      : [cone([x, 1.08, z * .9], .24 * sqrt(w) + .03, [x + .16, .7, z], .15 * w), cone([x + .16, .7, z], .14 * w, [x - .14, .42, z], .08 * w), cone([x - .14, .42, z], .08 * w, [x - .06, .1, z], .07 * w), cone([x - .04, .075, z], .08 * w, [x + .06, .07, z], .085 * w)];
    return { prims: c, k: .12, emit: fur(1, ph, piv, [-.2, -1, 0], p => [K.leg(p), p[1] < K.sock ? K.sv ?? 1 : 0]) };
  };
  const z = .2 * (m > 1 ? 1.2 : 1), big = kind === "ho";
  return finish([
    { prims: [cone([-.72, 1.16, 0], R * (big ? .92 : 1), [.1, 1.14, 0], R), cone([.1, 1.14, 0], R, [.62, 1.22, 0], R * (big ? 1.18 : .97)), cone([.7, 1.32, 0], R * (big ? .95 : .78), [h[0] - .18, h[1] - .18, 0], R * (big ? .8 : .58)), ...(big ? [1, -1].map(s => cone([.5, 1.36, .27 * s], .27, [.58, 1.0, .3 * s], .2)) : [])], keep: big,
      emit: fur(0, 0, [0, 0, 0], [-1, -.3, 0], (p, n) => [n[1] > -.4 ? K.pat(p) : 0, n[1] < -.55 || big && n[0] > .6 && p[1] < 1.5 ? kind === "de" || kind === "heo" ? 0 : kind === "trau" ? .3 : 1 : 0]) },
    headGroup(h, kind), leg(.6, z, 0, 1), leg(.6, -z, PI, 1), leg(-.72, z, PI * .8, 0), leg(-.72, -z, PI * 1.8, 0),
    { prims: chain(K.tail, K.tr, K.tr * .08), emit: fur(2, kind === "cho" ? 2.5 : 1, K.tail[0], [-.6, .8, 0], p => [kind === "trau" ? 1 : kind === "heo" ? .6 : kind === "de" ? 0 : kind === "cho" ? 0 : stripe(p[0] * 17 + p[1] * 10), 0]) },
  ], K.n * 2.6 * Q).geo();
};
const sitBag = kind => { // dáng ngồi: mèo con, mèo ba, thỏ
  const big = kind === "ho", m = big ? 1.35 : 1, legs = [], o = big ? [.5, 2.16, 0] : kind === "tho" ? [.36, 1.6, 0] : [.46, 1.98, 0], tail = kind === "tho" ? [[-.7, .35, 0], [-.8, .4, 0]] : [[-.68, .14, 0], [-.72, .12, .42], [-.4, .11, .74], [.05, .1, .8], [.42, .1, .68]];
  const st = big ? (p => stripe(p[1] * 22 + sin(p[2] * 7 + p[0] * 4) * 1.2)) : kind === "tho" ? () => 0 : p => stripe(p[1] * 15), z = big ? .25 : .17;
  for (const s of [1, -1]) legs.push({ prims: [cone([.3, 1.05, z * s], .16 * m, [.4, .5, z * s], .11 * m), cone([.4, .5, z * s], .11 * m, [.42, .1, z * s], .085 * m), cone([.44, .08, z * s], .09 * m, [.54, .075, z * s], .095 * m)], k: .12, emit: fur(0, 0, [0, 0, 0], [.1, -1, 0], p => [st(p), p[1] < .2 ? 1 : 0]) },
    { prims: [cone([-.3, .46, .22 * s * m], .4), cone([-.02, .1, .4 * s * m], .1 * m, [.26, .08, .4 * s * m], .1 * m)], k: .2, emit: fur(0, 0, [0, 0, 0], [-.5, -1, 0], p => [st(p) * .9, p[1] < .18 && p[0] > .05 ? 1 : 0]) });
  return finish([
    { prims: [cone([-.28, .55, 0], .46, [.18, 1.3, 0], big ? .44 : .34), cone([.26, 1.14, 0], big ? .42 : .31), cone([.24, 1.42, 0], big ? .4 : .29, [o[0] - .08, o[1] - .2, 0], big ? .33 : .24), ...(big ? [1, -1].map(s => cone([.2, 1.3, .32 * s], .25, [.3, .95, .3 * s], .19)) : [])],
      emit: fur(0, 0, [0, 0, 0], [-.35, -1, 0], (p, n) => { const w = n[0] > .66 && Math.abs(p[2]) < (big ? .2 : 1); return [w ? 0 : st(p), w ? .9 : 0]; }) },
    headGroup(o, kind), ...legs, { prims: chain(tail, kind === "tho" ? .15 : big ? .12 : .1, .004), emit: fur(2, .12, tail[0], [0, .2, 1], p => [kind === "tho" ? 0 : stripe(p[2] * 16 + p[0] * 8), kind === "tho" ? 1 : 0]) },
  ], 78000 * Q).geo();
};
// Áo choàng: tấm vải nét cọ, viền vàng, bay theo gió trong shader (loại 8)
// ---------- Cây cổ thụ ----------
const treeBags = () => {
  const bark = [], uv = [], idx = [], leaf = new Bag(), tips = [];
  const limb = (p, d, len, r0, r1, path, wob, n) => { // trả về điểm cuối
    const steps = 9, pts = [[...p]]; let dir = d.clone(), q = V(...p);
    for (let i = 0; i < steps; i++) { dir.add(V(rnd() - .5, rnd() - .5, rnd() - .5).multiplyScalar(wob)).normalize(); q.addScaledVector(dir, len / steps); pts.push([q.x, q.y, q.z]); }
    const off = rnd() * 9, seg = r0 > .3 ? 40 : r0 > .12 ? 18 : 9, sub = r0 > .3 ? 6 : 2, rows = steps * sub, base = bark.length; let pu = null;
    for (let j = 0; j <= rows; j++) {
      const h = j / sub, k = min(steps - 1, h | 0), f = h - k, S3 = k => V(...pts[max(0, min(steps, k))]), A = S3(k), t = S3(k + 1).sub(A).normalize(), t0 = k ? A.clone().sub(S3(k - 1)).normalize() : t, tt = t0.lerp(t, .5 + f * .5).normalize(), c = A.lerp(S3(k + 1), f);
      pu ??= V(0, 0, 1).cross(tt).normalize(); pu.addScaledVector(tt, -pu.dot(tt)).normalize(); const v = tt.clone().cross(pu), e = h / steps;
      for (let i = 0; i <= seg; i++) {
        const a = i / seg * 2 * PI, ridge = sin(a * 6 + off + e * 3) * .5 + sin(a * 11 + e * 7) * .3, flare = r0 > .9 ? 1 + .5 * Math.pow(1 - e, 5) : 1, R = (r0 + (r1 - r0) * e) * (1 + ridge * (r0 > .3 ? .13 : .06)) * flare, n3 = pu.clone().multiplyScalar(cos(a)).addScaledVector(v, sin(a)), g = .8 + ridge * .22;
        bark.push([[c.x + n3.x * R, c.y + n3.y * R, c.z + n3.z * R], n3.toArray(), tt.toArray(), [g, g * .92, g * .84], [min(1, (path + e * len) / 9), 0, 0, .1], [0, 0, 0]]);
        uv.push(i / seg * max(1, Math.round(r0 * 5)), (path + e * len) * .55);
        if (i < seg && j < rows) { const q = base + j * (seg + 1) + i; idx.push(q, q + 1, q + seg + 1, q + 1, q + seg + 2, q + seg + 1); }
      }
    }
    return [pts[steps], dir];
  };
  const grow = (p, d, len, r, depth, path) => {
    const [e, dir] = limb(p, d, len, r, r * .6, path, .26, 260 + len * r * 5200 | 0);
    if (depth >= 2) tips.push([e, path + len]);
    if (depth === 4) return;
    for (let i = 0, n = depth < 2 ? 3 : 2; i < n; i++) { const a = rnd() * 2 * PI, s = .75 + rnd() * .2; const nd = dir.clone().add(V(cos(a) * s, .18 + rnd() * .3 - depth * .06, sin(a) * s)).normalize(); grow(e, nd, len * (.68 + rnd() * .14), r * .58, depth + 1, path + len); }
  };
  const [top] = limb([0, -.2, 0], V(.06, 1, 0), 3.1, .95, .62, 0, .07, 15000);
  for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI + rnd() * .4; limb([cos(a) * .5, .75, sin(a) * .5], V(cos(a), -.42, sin(a)), 1.7 + rnd(), .36, .07, 0, .13, 1500); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI + rnd() * .5; grow([top[0], top[1] - .25 + rnd() * .2, top[2]], V(cos(a), .5 + rnd() * .55, sin(a)).normalize(), 1.9 + rnd() * .5, .36, 0, 3); }
  const per = 105000 * Q / tips.length | 0;
  for (const [p, path] of tips) for (let i = 0; i < per; i++) {
    const a = rnd() * 2 * PI, c = rnd() * 2 - 1, s = sqrt(1 - c * c), R = .95 * Math.cbrt(rnd()), n = [s * cos(a), c, s * sin(a)], g = .55 + rnd() * .45, y = rnd();
    leaf.add([p[0] + n[0] * R * 1.2, p[1] + n[1] * R * .7 + .1, p[2] + n[2] * R * 1.2], [n[0] * .6 + p[0] * .1, n[1] * .6 + .35, n[2] * .6 + p[2] * .1], [rnd() - .5, rnd() - .7, rnd() - .5], [(.24 + y * .3) * g, (.44 + y * .14) * g, .13 * g], [min(1, .35 + path / 14 + rnd() * .15), 4, 0, .13 + rnd() * .09]);
  }
  return [mesh(bark, uv, idx), leaf.geo()];
};

// ---------- Bánh kem ----------
const candles = [-2, -1, 0, 1, 2].map(i => [i * .15, 1.32, .14 - Math.abs(i) * .05]);
const cakeBags = () => {
  const b = new Bag(), f = new Bag(), cream = [1, .93, .8], wine = [.72, .1, .13], gold = [1, .68, .22], wall = (r, y0, h, n, col) => { for (let i = 0; i < n; i++) { const a = rnd() * 2 * PI, y = rnd() * h, N = [cos(a), 0, sin(a)]; b.add([N[0] * r, y0 + y, N[2] * r], N, [-N[2], 0, N[0]], col(a, y / h).map(c => c * (.94 + rnd() * .1)), [rnd(), 0, 0, .042]); } };
  let y = 0;
  [[1.05, .48, 30000], [.76, .44, 20000], [.48, .4, 12000]].forEach(([r, h, n], t) => {
    wall(r, y, h, n, (a, v) => v > .74 - .16 * sin(a * (12 - t * 2)) ? cream : t === 1 ? gold.map((c, i) => c * .3 + cream[i] * .6) : wine);
    for (let i = 0; i < n * .45; i++) { const a = rnd() * 2 * PI, q = sqrt(rnd()) * r; b.add([cos(a) * q, y + h, sin(a) * q], [0, 1, 0], [-sin(a), 0, cos(a)], cream.map(c => c * (.95 + rnd() * .08)), [rnd(), 0, 0, .042]); }
    const m = 34 - t * 9; for (let i = 0; i < m; i++) for (let k = 0; k < 46; k++) { const a = i / m * 2 * PI, N = V(rnd() - .5, rnd() - .5, rnd() - .5).normalize().toArray(); b.add([cos(a) * (r + .03) + N[0] * .055, y + .05 + N[1] * .055, sin(a) * (r + .03) + N[2] * .055], N, [0, 1, 0], gold, [rnd(), 0, 0, .035]); }
    y += h;
  });
  for (const [cx, cy, cz] of candles) {
    for (let i = 0; i < 420; i++) { const a = rnd() * 2 * PI, h = rnd(), N = [cos(a), 0, sin(a)]; b.add([cx + N[0] * .026, cy + h * .3, cz + N[2] * .026], N, [0, 1, 0], sin(h * 26 + a) > 0 ? gold : cream, [rnd(), 0, 0, .03]); }
    for (let i = 0; i < 90; i++) { const h = rnd(), w = sin(PI * Math.pow(h, .6)) * .035, a = rnd() * 2 * PI; f.add([cx + cos(a) * w, cy + .32 + h * .17, cz + sin(a) * w], [0, 1, 0], [0, 1, 0], [1, .55 + (1 - h) * .3, .15 + (1 - h) * .25], [rnd(), 6, h, .075 * (1.15 - h * .7)], [cx, cy, cz]); }
    f.add([cx, cy + .4, cz], [0, 1, 0], [0, 1, 0], [.5, .24, .07], [0, 6, 0, .75], [cx, cy, cz]);
  }
  return [b.geo(), f.geo()];
};

// ---------- Ngọn núi là một con mèo già đang nằm ngủ ----------
// Một lưới duy nhất toả ra từ tâm C: mỗi đỉnh biết chỗ của mình trên núi (aM) và trên mèo (position). uRock 1 là núi, 0 là mèo.
const HK = 1.3, HO = [.98, 1.34, 0], C = [0, .3, 0], MS = 30, MP = V(0, -.8, -190), MRY = -PI / 2 + .42;
const n2 = (x, y) => { const h = (a, b) => { const s = sin(a * 127.1 + b * 311.7) * 43758.5; return s - Math.floor(s); }, i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; };
const ridge = (x, y) => { let a = .5, s = 0, w = 1; for (let i = 0; i < 6; i++) { const r = (1 - Math.abs(n2(x, y) * 2 - 1)) ** 2; s += r * a * w; w = min(1, r * 1.6); a *= .5; [x, y] = [x * 1.75 + y * .9 + 3.1, y * 1.75 - x * .9 + 7.7]; } return s; };
// [x, z, cao, bán kính]: hai đỉnh nhọn nằm đúng chỗ hai tai, sống núi chạy dọc lưng
const PEAK = [[.86, .5, 2.42, 1.95], [.8, -.5, 2.05, 1.6], [.1, .1, 1.62, 1.9], [-.75, -.25, 1.72, 1.75], [-1.5, .2, 1.2, 1.7], [1.7, .1, .75, 1.5], [.2, 1.5, .8, 1.5], [-.4, -1.6, .9, 1.6]];
const mountain = (x, z) => { const wx = x + (n2(x * 1.3 + 5, z * 1.3) - .5) * .5, wz = z + (n2(x * 1.3, z * 1.3 + 9) - .5) * .5; let h = 0; for (const [px, pz, H, R] of PEAK) { const d = hypot(wx - px, wz - pz) / R; h = max(h, H * max(0, 1 - d) ** .92) + .1 * H * Math.exp(-d * d * 3) * (h > 0 ? .35 : 0); } const r = ridge(x * .95 + 2.3, z * .95 + 1.1); return h * (.66 + .58 * r) - .05; };
const giantGroups = () => {
  const st = p => stripe(p[0] * 10 + sin(p[1] * 6 + p[2] * 2) * 1.3), old = p => n2(p[0] * 4 + 9, p[2] * 4 + p[1] * 3), leg = [], back = p => [st(p), p[1] > 1.12 && old(p) > .5 ? .55 : p[0] > .62 && Math.abs(p[2]) < .3 && p[1] < 1.1 ? .62 : 0];
  for (const s of [1, -1]) {
    const toe = [-.1, 0, .1].map(q => cone([1.98, .1, .36 * s + q], .085)), z = .36 * s;
    leg.push({ prims: [cone([.5, .5, .4 * s], .3, [1.05, .24, z], .19), cone([1.05, .24, z], .19, [1.75, .16, z], .15), cone([1.85, .15, z], .175), ...toe], k: .14, emit: fur(0, 0, [0, 0, 0], [1, -.4, 0], p => [p[0] > 1.88 && Math.abs(Math.abs(Math.abs(p[2]) - .36) - .05) < .013 ? 1 : 0, p[0] > 1.66 + .1 * n2(p[2] * 9, p[1] * 9) ? .55 : 0], S * .6) },
      { prims: [cone([-1.05, .5, .42 * s], .46, [-.62, .34, .56 * s], .34), cone([-.5, .13, .72 * s], .14, [0, .12, .74 * s], .15)], k: .24, emit: fur(0, 0, [0, 0, 0], [-1, -.5, 0], p => [st(p), p[0] > -.2 ? .5 : 0], S * .6) });
  }
  const tail = [[-1.6, .3, .1], [-1.86, .2, .55], [-1.6, .17, 1.0], [-1.05, .16, 1.2], [-.45, .16, 1.18], [.1, .17, 1.05]];
  return [{ prims: [cone([-1.1, .66, 0], .64, [-.3, .7, 0], .62), cone([-.3, .7, 0], .62, [.42, .74, 0], .55), cone([.5, .8, 0], .5, [.78, 1.0, 0], .44)], k: .22, emit: fur(0, 0, [0, 0, 0], [-1, -.35, 0], back, S * .6) }, ...leg,
    { prims: chain(tail, .17, .008), k: .1, emit: fur(0, 0, [0, 0, 0], [.4, .2, .5], p => [stripe(p[0] * 13 + p[2] * 9), p[0] > -.15 ? .6 : 0], S * .6) }];
};
const giant = () => {
  const body = giantGroups(), head = headGroup(HO, "gia"), bag = new Bag(); sculpt(bag, [...body, { ...head, dens: 1 }], 400000 * Q); head.extra(bag);
  const bf = sdf(body.flatMap(g => g.prims), .16), hf = sdf(head.prims, .1), f = (x, y, z) => min(bf(x, y, z), hf((x - HO[0]) / HK + HO[0], (y - HO[1]) / HK + HO[1], z / HK) * HK);
  const NA = small ? 220 : 320, NB = small ? 90 : 130, P = [], N = [], M = [], MN = [], F = [], I = [], pt = [], HW = [];
  for (let j = 0; j <= NB; j++) for (let i = 0; i <= NA; i++) {
    const a = i / NA * 2 * PI, b = -.12 + (PI / 2 + .12) * (j / NB) ** 1.15, d = [cos(a) * cos(b), sin(b), sin(a) * cos(b)], at = t => [C[0] + d[0] * t, C[1] + d[1] * t, C[2] + d[2] * t];
    let t = 3.2; for (let k = 0; k < 40; k++) { const q = f(...at(t)); if (q < .003) break; t -= q * .8; } const p = at(max(.2, t - .035)), e = .012, q = f(...p), n = V(f(p[0] + e, p[1], p[2]) - q, f(p[0], p[1] + e, p[2]) - q, f(p[0], p[1], p[2] + e) - q).normalize();
    let lo = 0, hi = 4; for (let k = 90; k > 0; k--) { const [x, y, z] = at(k * .045); if (y < mountain(x, z)) { lo = k * .045; hi = lo + .045; break; } } for (let k = 0; k < 7; k++) { const m = (lo + hi) / 2, [x, y, z] = at(m); y < mountain(x, z) ? lo = m : hi = m; } const m = at(max(lo, .3));
    P.push(...p); N.push(n.x, n.y, n.z); M.push(...m); pt.push([p, m, n]);
    const hh = hf((p[0] - HO[0]) / HK + HO[0], (p[1] - HO[1]) / HK + HO[1], p[2] / HK) * HK, wt = max(0, min(1, (bf(...p) - hh + .02) / .16)); HW.push(wt * wt * (3 - 2 * wt)); const inH = hf((p[0] - HO[0]) / HK + HO[0], (p[1] - HO[1]) / HK + HO[1], p[2] / HK) * HK < bf(...p) + .03;
    F.push(...(inH ? HEAD.gia.pat((p[0] - HO[0]) / HK, (p[1] - HO[1]) / HK, Math.abs(p[2]) / HK) : [stripe(p[0] * 10 + sin(p[1] * 6 + p[2] * 2) * 1.3), p[0] > 1.62 ? .5 : p[0] > .62 && Math.abs(p[2]) < .3 ? .5 : 0]));
    if (i < NA && j < NB) { const o = j * (NA + 1) + i; I.push(o, o + NA + 1, o + 1, o + 1, o + NA + 1, o + NA + 2); }
  }
  const g = new T3.BufferGeometry(); g.setIndex(I); for (const [k, v, s] of [["position", P, 3], ["normal", N, 3], ["aM", M, 3], ["aF", F, 2], ["aH", HW, 1]]) g.setAttribute(k, new T3.Float32BufferAttribute(v, s));
  const t = new T3.BufferGeometry(); t.setIndex(I); t.setAttribute("position", new T3.Float32BufferAttribute(M, 3)); t.computeVertexNormals(); g.setAttribute("aMN", t.getAttribute("normal"));
  return [g, bag.geo(), pt];
};
const FBM = `float hs(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n3(p);p=p*2.13+vec3(3.7,1.3,8.1);a*=.5;}return s;}`;
const DAD = { uA: "#2b2a34", uB: "#17161c", uC: "#c9ccd4" }; // mèo đen, lông bạc theo tuổi

await step("Đang đánh thức núi"); const [gm, gf, gp] = giant();
await step("Đang gọi các con vật trong rừng"); const wm = walkBag("meo"), sm = sitBag("meo"), gt = walkBag("trau"), gd = walkBag("de"), gc = walkBag("cho"), gh = walkBag("heo"), gr = sitBag("tho");
await step("Đang trồng cây"); const [bg, fg] = treeBags();
await step("Đang làm bánh kem"); const [cg, fl] = cakeBags();
const O = {}, cat = (geo, a, b, c, o = {}) => make(geo, { uCat: 1, uA: a, uB: b, uC: c, ...o });
O.fur = cat(gf, DAD.uA, DAD.uB, DAD.uC, { uHead: HK, uScat: .25, uDrift: V(0, 0, 0) });
O.mount = new T3.Mesh(gm, mat(`attribute vec3 aM,aMN;attribute vec2 aF;attribute float aH;uniform float uRock,uT,uYaw,uNod;mat2 R(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}varying vec3 vW,vN,vM;varying vec2 vF;
void main(){float k=uRock;const vec3 H=vec3(.98,1.34,0.);vec3 cp=position,cn=normal;float hw=aH*(1.-k);if(hw>0.){vec3 q=cp-H,n=cn;mat2 m=R(uNod+sin(uT*.9)*.03),y=R(uYaw);q.xy=m*q.xy;n.xy=m*n.xy;q.xz=y*q.xz;n.xz=y*n.xz;cp=mix(cp,q+H,hw);cn=normalize(mix(cn,n,hw));}vec3 p=mix(cp,aM,k);vM=aM;vF=aF;vN=normalize(mat3(modelMatrix)*normalize(mix(cn,aMN,k)));vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
`varying vec3 vW,vN,vM;varying vec2 vF;uniform float uRock,uSnow,uFur;uniform vec3 uA,uB,uC,uG1,uG2;${LIGHT}${FBM}
void main(){vec3 q=vM*vec3(3.4,3.4,3.4);float a=fb(q),b=fb(q*3.1+9.),big=1.-abs(a*2.-1.);float h=(big*.075+b*.03)*30.*(1.-uFur)*(.45+.55*uRock)+n3(vM*vec3(60.,60.,60.))*.12*(1.-uFur);
vec3 N=normalize(vN),dx=dFdx(vW),dy=dFdy(vW),r1=cross(dy,N),r2=cross(N,dx);float det=dot(dx,r1);N=normalize(abs(det)*N-sign(det)*(dFdx(h)*r1+dFdy(h)*r2)*.85);
float str=fb(vec3(q.x*.5,q.y*3.2+a*1.5,q.z*.5));vec3 rock=mix(vec3(.23,.22,.25),vec3(.62,.55,.49),smoothstep(.25,.75,str))*(.55+.75*b);
float sl=normalize(vN).y,gr=smoothstep(.95,.5,vM.y+(a-.5)*1.1)*smoothstep(.12,.45,sl+b*.35);rock=mix(rock,mix(uG1,uG2,b*.9)*(.45+.7*fb(vM*22.)),gr*.92);
float sn=smoothstep(uSnow-.07,uSnow+.1,vM.y+(a-.5)*1.+(b-.5)*.35)*smoothstep(.2,.5,N.y+.25*sl);rock=mix(rock,vec3(.93,.95,1.),sn);
vec3 f=mix(mix(uA,uB,vF.x),uC,vF.y)*(.3+.45*fb(vM*vec3(40.,24.,40.)));float g=smoothstep(0.,.3,uFur*1.3-n3(vM*9.)*.3);
float d=distance(cameraPosition,vW);gl_FragColor=vec4(fog(lit(mix(rock,f,g),N,vW,d),d),1.);}`,
{ uRock: { value: 1 }, uSnow: { value: 1.45 }, uFur: { value: 0 }, uYaw: { value: 0 }, uNod: { value: 0 }, uA: { value: hex(DAD.uA) }, uB: { value: hex(DAD.uB) }, uC: { value: hex(DAD.uC) } }, { side: T3.DoubleSide }));
scene.add(O.mount);
// Mắt thuỷ tinh: đồng tử dọc, thớ mống mắt, mí khép mở
O.eyes = new T3.Group(); scene.add(O.eyes); const EYE = { uLid: { value: 1 }, uPup: { value: .3 } };
const GOLD = (geo, col = "#ffc34d", sh = 1) => { const m = new T3.Mesh(geo, mat(`varying vec3 vN,vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`, `varying vec3 vN,vW;uniform vec3 uCol,uHor,uTop;uniform float uShine;${LIGHT}void main(){vec3 N=normalize(vN),E=normalize(vW-cameraPosition);if(dot(N,E)>0.)N=-N;vec3 R=reflect(E,N);float d=distance(cameraPosition,vW);vec3 e=mix(uHor,uTop,smoothstep(-.1,.7,R.y))*(R.y<-.1?.35:1.)+uKeyC*pow(max(dot(R,uKey),0.),24.)*2.5;gl_FragColor=vec4(fog(lit(uCol*.55,N,vW,d)+e*uCol*uShine,d),1.);}`, { uCol: { value: hex(col) }, uShine: { value: sh } }, { side: T3.DoubleSide })); return m; };
// Dây chuyền vàng quanh cổ
O.chain = new T3.Group(); scene.add(O.chain); { const n = 30, cx = .74, cy = 1.02, R = .515; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, m = GOLD(new T3.TorusGeometry(.052, .017, 8, 18)), f = max(0, cos(a)); m.position.set(cx + cos(a) * R * .92 + f * .06, cy - f * f * .34 + (1 - f) * .06, sin(a) * R); m.rotation.set(i % 2 ? PI / 2 : .2, -a + PI / 2, 0); O.chain.add(m); } const d = GOLD(new T3.CylinderGeometry(.13, .13, .035, 40)); d.rotation.z = PI / 2 - .25; d.position.set(cx + R + .09, cy - .47, 0); O.chain.add(d); const r = GOLD(new T3.TorusGeometry(.13, .02, 10, 40)); r.rotation.y = PI / 2; r.rotation.z = 0; r.rotation.order = "ZYX"; r.rotation.z = -.0; r.position.copy(d.position); r.quaternion.setFromUnitVectors(V(0, 0, 1), V(1, 0, 0).applyAxisAngle(V(0, 0, 1), -.25)); O.chain.add(r); const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d"); x.font = '700 104px "Playfair Display",serif'; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("CHA", 128, 134); x.lineWidth = 5; x.beginPath(); x.arc(128, 128, 104, 0, 7); x.stroke(); const tx = new T3.CanvasTexture(c); tx.anisotropy = 8; const w = new T3.Mesh(new T3.PlaneGeometry(.23, .23), mat(`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, `varying vec2 v;uniform sampler2D uMap;void main(){gl_FragColor=vec4(.2,.1,.02,texture2D(uMap,v).a*.85);}`, { uMap: { value: tx } }, { transparent: true, depthWrite: false })); w.quaternion.copy(r.quaternion); w.position.copy(d.position).add(V(.024, -.006, 0)); w.renderOrder = 1; O.chain.add(w); }
// Kính đen của người nghệ sĩ, gắn theo đầu
O.shades = new T3.Group(); scene.add(O.shades); { const L = new T3.Shape(); L.moveTo(-.15, .075); L.lineTo(.15, .085); L.quadraticCurveTo(.17, -.02, .1, -.09); L.quadraticCurveTo(0, -.13, -.09, -.08); L.quadraticCurveTo(-.155, -.02, -.15, .075); for (const s of [1, -1]) { const g = new T3.ExtrudeGeometry(L, { depth: .02, bevelSize: .012, bevelThickness: .01, bevelSegments: 3, curveSegments: 16 }); const m = GOLD(g, "#14141c", 1.6); m.position.set(.44, .07, .165 * s); m.rotation.y = PI / 2 - .3 * s; m.scale.x = -s; O.shades.add(m); const arm = GOLD(new T3.BoxGeometry(.5, .025, .015), "#ffc34d"); arm.position.set(.17, .13, .33 * s); arm.rotation.y = .06 * s; O.shades.add(arm); } const b = GOLD(new T3.BoxGeometry(.025, .03, .12), "#ffc34d"); b.position.set(.465, .12, 0); O.shades.add(b); }
for (const s of [1, -1]) {
  const [ex, ey, ez] = HEAD.gia.eye, n = V(ex, ey * .6, ez * s).normalize(), m = new T3.Mesh(new T3.SphereGeometry(.105, 48, 36), mat(`varying vec3 vP,vN,vW;void main(){vP=position/.105;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`,
  `varying vec3 vP,vN,vW;uniform float uLid,uPup,uT;uniform vec3 uA,uS;${LIGHT}${FBM}void main(){vec2 p=vec2(vP.x*uS.x,vP.y);float r=length(p),an=atan(p.y,p.x);vec3 N=normalize(vN);float d=distance(cameraPosition,vW);
float up=mix(.78-.35*p.x*p.x+p.x*.12,-.62+.3*p.x*p.x,uLid),lo=mix(-.8+.5*p.x*p.x,-.64+.3*p.x*p.x,uLid);if(p.y>up||p.y<lo){float e=min(abs(p.y-up),abs(p.y-lo));vec3 c=mix(vec3(.05,.025,.02),uA*(.75+.5*n3(vP*24.)),smoothstep(.02,.12,e));gl_FragColor=vec4(fog(lit(c,N,vW,d),d),1.);return;}
float fi=n3(vec3(an*9.,r*3.,1.))*.6+n3(vec3(an*26.,r*5.,4.))*.4;vec3 c=mix(vec3(1.,.72,.16),vec3(.62,.27,.03),smoothstep(.25,.95,r))*(.65+.75*fi);c+=vec3(.35,.42,.05)*smoothstep(.5,.15,r);c*=smoothstep(1.02,.8,r);
float pu=length(vec2(p.x/(uPup*(1.-.35*p.y*p.y)),p.y/.74));c*=smoothstep(.92,1.08,pu);c*=.45+.75*smoothstep(up,up-.5,p.y);
c=c*(.35+uAmb*.6+uKeyC*.75);c+=vec3(1.,.96,.88)*(smoothstep(.17,.11,length(p-vec2(-.3,.33)))*1.5+smoothstep(.08,.04,length(p-vec2(.3,-.25)))*.5);c+=uRim*pow(1.-max(dot(N,normalize(cameraPosition-vW)),0.),2.)*.25;gl_FragColor=vec4(fog(c,d),1.);}`,
  { ...EYE, uA: { value: hex(DAD.uA) }, uS: { value: V(s, 1, 1) } }));
  m.position.set(ex - n.x * .046, ey - n.y * .046, ez * s - n.z * .046); m.quaternion.setFromUnitVectors(V(0, 0, 1), n); m.scale.set(1, .94, 1); O.eyes.add(m);
}
// Con vật: [dáng đi, dáng nghỉ, lông, vằn, lông sáng, cỡ]
const KIND = { trau: [gt, gt, "#6b6270", "#3f3945", "#d9ccc0", .62], meo: [wm, sm, "#e0a05c", "#8f4a1f", "#fff0d8", .47], "de-anh": [gd, gd, "#f6efe2", "#a4683c", "#fffaf0", .5], "de-em": [gd, gd, "#fbf3e8", "#e3c39a", "#fffaf0", .37], "khoai-lang": [gc, gc, "#b9703f", "#6d3820", "#ffe9cf", .35], "khoai-tay": [gc, gc, "#ecd09a", "#c79a55", "#fff8ea", .33], heo: [gh, gh, "#f3aeb0", "#c9727d", "#ffe0dc", .37], tho: [gr, gr, "#c9bcb0", "#8d7c70", "#fff6ee", .26], "tho-trang": [gr, gr, "#f4ece2", "#cbb8a8", "#ffffff", .24] };
O.kids = []; const setKids = list => { O.kids = list.map(k => { const [w, s, a, b, c, z] = KIND[k], o = { w: cat(w, a, b, c, { uSz: 1.35, uHead: 1.28 }), kind: k, size: z }; o.s = s === w ? o.w : cat(s, a, b, c, { uSz: 1.35, uHead: 1.28 }); return o; }); };
O.bark = make(bg, { map: "bark", rep: [1, 1, 1.1, 0] }); O.leaf = make(fg, { uScat: 0, uLeaf: 1 });
O.cake = make(cg, { uScat: 7, uThin: .5 }); O.flame = make(fl, { add: 1, uThin: .6, uScat: 0, uGlow: 1 });
{ const b = new Bag(); for (let i = 0; i < 260; i++) { const a = rnd() * 2 * PI, r = 1.5 + rnd() * 9; b.add([cos(a) * r, .4 + rnd() * 4.5, sin(a) * r], [0, 1, 0], [0, 1, 0], [1, .72, .25], [rnd(), 7, 0, .075]); } O.fly = make(b.geo(), { add: 1, uThin: 1 }); }

await step("Đang gieo cỏ và sao");
const scatterGeo = (n, f) => { const a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set(f(i), i * 4); const g = new T3.BufferGeometry(); g.setAttribute("position", new T3.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute("a", new T3.BufferAttribute(a, 4)); return g; };
// Cỏ: từng ngọn là một dải lưới cong
{ const n = 170000 * Q | 0, g = new T3.InstancedBufferGeometry(), P = [], I = []; for (let i = 0; i < 4; i++) { P.push(-1, i / 4, 0, 1, i / 4, 0); if (i < 3) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } P.push(0, 1, 0); I.push(6, 7, 8);
  g.setAttribute("position", new T3.Float32BufferAttribute(P, 3)); g.setIndex(I); const a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = rnd(); g.setAttribute("a", new T3.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
  O.grass = new T3.Mesh(g, mat(`attribute vec4 a;uniform float uT,uWind;uniform vec3 uCen,uG1,uG2,uSunC;varying vec3 vC;${GROUND}${LIGHT}
void main(){vec2 L=vec2(34.,30.);vec2 g=uCen.xz+(fract(a.xy-uCen.xz/L+.5)-.5)*L;float v=position.y,r=a.w*6.283,h=(.12+.26*a.z*a.z)*(.8+.4*sin(g.x*.9)*sin(g.y*1.1));
vec3 b=vec3(g.x,gh(g),g.y);float d0=distance(cameraPosition,b);vec2 f=vec2(cos(r),sin(r));float s=sin(uT*1.6+g.x*.7+g.y*.4)+.5*sin(uT*2.7+g.x*1.9),q=(.25+.5*a.z+.0)*h;
vec3 w=b;w.xz+=vec2(-f.y,f.x)*position.x*(.0075+.0016*d0)*(.3+2.4*v)*(1.-v)*1.25+f.yx*vec2(-1.,1.)*position.x*.0012*v;w.xz+=f*q*v*v;w.x+=s*h*(.12+.4*uWind)*v*v;w.y+=(h*v*(1.-.18*v)-.015)*smoothstep(.5,1.4,d0);
vec3 N=normalize(vec3(-f.x*.45+position.x*-f.y*.5,1.,-f.y*.45+position.x*f.x*.5));vec3 c=mix(uG1,uG2,clamp(a.z*.6+.45*fract(a.w*7.)+.25*v-.1,0.,1.))*(.5+.75*v);
float dist=distance(cameraPosition,w);vec3 V=normalize(w-cameraPosition);vC=fog(lit(c,N,b+vec3(0.,h*v,0.),dist)+c*uSunC*pow(max(dot(V,normalize(uSun_)),0.),6.)*.9*v,dist);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`.replace("uniform float uT,uWind;", "uniform float uT,uWind;uniform vec3 uSun;").replace("uSun_", "uSun"),
  `varying vec3 vC;void main(){gl_FragColor=vec4(vC,1.);}`, {}, { side: T3.DoubleSide })); }
// Hoa, dương xỉ, đá: mô hình quét thật của Poly Haven
O.props = new T3.Group(); scene.add(O.props);
const prop = (name, tex, n, size, o = {}) => {
  const q = PH.geo[name], raw = Uint8Array.from(atob(q.b), c => c.charCodeAt(0)).buffer, g = new T3.InstancedBufferGeometry(), N = q.v; let at = 0; const take = (T, k) => { const r = new T(raw.slice(at, at + k * T.BYTES_PER_ELEMENT)); at += k * T.BYTES_PER_ELEMENT; return r; };
  g.setAttribute("position", new T3.BufferAttribute(take(Int16Array, N * 3), 3, true)); g.setAttribute("normal", new T3.BufferAttribute(take(Int8Array, N * 3), 3, true)); g.setAttribute("uv", new T3.BufferAttribute(take(Float32Array, N * 2), 2)); g.setIndex(new T3.BufferAttribute(take(Uint16Array, q.i), 1));
  const a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set(o.at ? o.at(i) : [rnd(), rnd(), rnd(), rnd()], i * 4); g.setAttribute("a", new T3.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
  const m = new T3.Mesh(g, mat(`attribute vec4 a;uniform float uT,uWind,uS,uFix;uniform vec3 uCen;varying vec3 vN,vW;varying vec2 vUv;${GROUND}
void main(){vec2 L=vec2(30.,26.);vec2 g=uFix>.5?a.xy:uCen.xz+(fract(a.xy-uCen.xz/L+.5)-.5)*L;float r=a.z*6.283,s=uS*(.65+.7*a.w);mat2 R=mat2(cos(r),sin(r),-sin(r),cos(r));vec3 p=position*s,n=normal;p.xz=R*p.xz;n.xz=R*n.xz;if(uFix<.5)p.x+=(sin(uT*1.6+g.x*.7+g.y*.4)+.5*sin(uT*2.7+g.x*1.9))*p.y*(.08+.2*uWind);
vW=vec3(g.x+p.x,gh(g)+p.y-(uFix>.5?s*.12:0.),g.y+p.z);if(uFix<.5)vW=mix(vec3(g.x,gh(g),g.y),vW,smoothstep(1.2,2.4,distance(cameraPosition,vW)));vN=n;vUv=uv;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
  `varying vec3 vN,vW;varying vec2 vUv;uniform sampler2D uMap;uniform vec3 uSunC,uSun;uniform float uFix;${LIGHT}void main(){vec4 t=texture2D(uMap,vUv);if(uFix<.5&&t.a<.45)discard;vec3 N=normalize(vN);float d=distance(cameraPosition,vW);if(uFix<.5&&!gl_FrontFacing)N=-N;if(uFix<.5)N=normalize(N+vec3(0.,.6,0.));vec3 c=pow(t.rgb,vec3(1.05))*(uFix>.5?1.25:1.5);gl_FragColor=vec4(fog(lit(c,N,vW,d),d),1.);}`,
  { uMap: { value: TEX[tex] }, uS: { value: size }, uFix: { value: o.at ? 1 : 0 } }, { side: T3.DoubleSide })); m.frustumCulled = false; if (o.at) m.layers.enable(1); O.props.add(m);
};
const many = small ? .4 : 1;
[0, 1, 2].forEach(i => { prop("shrub_sorrel_01_" + i, "shrub_sorrel_01", 90 * many | 0, .3); prop("dandelion_01_" + i, "dandelion_01", 34 * many | 0, .34); });
[0, 2].forEach(i => prop("flower_gazania_" + i, "flower_gazania", 26 * many | 0, .36)); [0, 1].forEach(i => prop("fern_02_" + i, "fern_02", 16 * many | 0, .5));
[0, 1, 2].forEach(i => prop("rock_moss_set_01_" + i, "rock_moss_set_01", 14, .62, { at: () => { const x = -34 + rnd() * 172, back = rnd() < .75; return [x, back ? -3.6 - rnd() * 12 : 9.5 + rnd() * 6, rnd(), rnd()]; } }));
O.soil = new T3.Mesh(new T3.PlaneGeometry(260, 260, 150, 150).rotateX(-PI / 2), mat(`uniform vec3 uCen;varying vec3 w;${GROUND}void main(){w=position+vec3(floor(uCen.x),0.,floor(uCen.z));w.y=gh(w.xz)-.02;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
  `uniform vec3 uG1,uG2;varying vec3 w;uniform sampler2D uMap;float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}${LIGHT}void main(){vec3 t=texture2D(uMap,w.xz*.42).rgb;float d=distance(cameraPosition,w),g=dot(t,vec3(.33));float pn=ns(w.xz*.09)*.5+ns(w.xz*.31)*.3+ns(w.xz*1.7)*.2;vec3 far=mix(uG1*.8,uG2,smoothstep(.2,.8,pn))*(.62+.3*ns(w.xz*4.));vec3 c=mix(mix(uG1,uG2,g)*(.35+g*1.4),far,smoothstep(9.,17.,d));gl_FragColor=vec4(fog(lit(c,vec3(0.,1.,0.),w,1.),d),1.);}`, { uMap: { value: TEX.soil } }));
const NOISE = `uniform sampler2D uSkA,uSkB;uniform float uSkM,uShA,uShB,uAmA,uAmB;vec3 sk(sampler2D t,vec3 n,float s){vec2 q=vec2(atan(n.z,n.x)/6.28318+.5+s,1.-acos(clamp(n.y,-1.,1.))/1.5708);return texture2D(t,vec2(q.x,clamp(q.y,.004,.998))).rgb;}float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}`;
O.sky = new T3.Mesh(new T3.SphereGeometry(300, 40, 24), mat(`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);}`,
  `varying vec3 d;uniform vec3 uTop,uHor,uSun,uSunC,uFogC;uniform float uSunR,uCloud,uT;${NOISE}void main(){vec3 n=normalize(d);float y=max(n.y,0.);vec3 c=mix(uHor,uTop,pow(y,.42));float s=dot(n,normalize(uSun));
c+=uSunC*(.4*pow(max(s,0.),22.)+.16*pow(max(s,0.),4.));float disc=smoothstep(uSunR-.0012,uSunR+.0012,s);vec2 q=n.xy*9.;vec2 e=vec2(dot(n,normalize(cross(uSun,vec3(0.,1.,0.)))),n.y-normalize(uSun).y)*5.5;float ma=ns(e*3.+4.)*.55+ns(e*7.)*.3+ns(e*17.)*.2+ns(e*39.)*.12,cr=0.;for(int i=0;i<3;i++){vec2 g=e*(5.+float(i)*7.),id=floor(g),o=vec2(hs(id),hs(id+7.))*.5+.25;float r=length(fract(g)-o)/(.12+.2*hs(id+3.));cr+=(smoothstep(1.,.86,r)*-.12+smoothstep(.25,.0,abs(r-1.))*.13)*step(.55,hs(id+9.));}vec3 m=uSunC*(.62+.5*smoothstep(.35,.75,ma)+cr)*(1.-.22*smoothstep(.02,.0,s-uSunR));c=mix(c,uSunR<.99?m:max(c,m),disc);
vec2 p=n.xz/(y+.13);float f=ns(p*1.3+uT*.03)*.55+ns(p*2.9-uT*.02)*.3+ns(p*6.1)*.15;float cl=smoothstep(.42,.8,f)*uCloud*smoothstep(.0,.14,n.y);c=mix(c,mix(uHor,uSunC,.18+.5*pow(max(s,0.),3.))*(.45+.5*f),cl);vec3 A=pow(sk(uSkA,n,uShA),vec3(1.15)),B=pow(sk(uSkB,n,uShB),vec3(1.15));A*=mix(vec3(1.),uHor*1.35,.55*uAmA)*mix(1.,.8,smoothstep(0.,.7,y));B*=mix(vec3(1.),uHor*1.35,.55*uAmB)*mix(1.,.8,smoothstep(0.,.7,y));A+=uSunC*.45*pow(max(s,0.),40.);B+=uSunC*.45*pow(max(s,0.),40.);
c=mix(mix(c,A,uAmA),mix(c,B,uAmB),uSkM);c=mix(c,uFogC,exp(-y*26.)*.85);gl_FragColor=vec4(c,1.);}`, {}, { side: T3.BackSide, depthWrite: false }));
O.sky.renderOrder = -2;
O.stars = new T3.Points(scatterGeo(3800, () => { const v = V(rnd() - .5, rnd() * .55 - .08, rnd() - .5).normalize(); return [v.x, v.y, v.z, rnd()]; }), mat(`attribute vec4 a;uniform float uT,uStar,uPx;varying vec3 c;void main(){gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(a.xyz*200.,1.);float b=a.w*a.w*a.w;c=mix(vec3(.7,.8,1.),vec3(1.,.85,.6),fract(a.w*37.))*uStar*(.25+b)*(.7+.3*sin(uT*2.+a.w*99.));gl_PointSize=(1.6+4.*b)*uPx/1100.;}`,
  `varying vec3 c;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*max(0.,1.-r),1.);}`, {}, { blending: T3.AdditiveBlending, depthWrite: false, transparent: true }));
O.stars.renderOrder = -1;
// Bụi sao bay ngang ống kính (mở màn, đoạn kết)
O.dust = new T3.Points(scatterGeo(5000 * Q | 0, () => [rnd(), rnd(), rnd(), rnd()]), mat(`attribute vec4 a;uniform float uT,uPx,uSpd;varying vec3 c;void main(){vec3 p=vec3((a.xy-.5)*26.,-fract(a.z-uSpd)*40.+1.);p.xy+=sign(p.xy)*.6;vec4 mv=vec4(p,1.);gl_Position=projectionMatrix*mv;float d=-p.z;c=mix(vec3(1.,.72,.35),vec3(.6,.75,1.),step(.7,a.w))*smoothstep(40.,22.,d)*smoothstep(.5,4.,d)*.8;gl_PointSize=(.03+.05*a.w)*uPx/max(d,.5);}`,
  `varying vec3 c;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*pow(max(0.,1.-r),2.),1.);}`, { uSpd: { value: 0 } }, { blending: T3.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true }));
// Mưa: tán cây che thì không có hạt nào lọt xuống
{ const n = 9000 * Q | 0, a = new Float32Array(n * 8); for (let i = 0; i < n; i++) { const r = [rnd(), rnd(), rnd()]; a.set([...r, 0, ...r, 1], i * 8); } const g = new T3.BufferGeometry(); g.setAttribute("position", new T3.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute("a", new T3.BufferAttribute(a, 4));
  O.rain = new T3.LineSegments(g, mat(`attribute vec4 a;uniform float uT,uOn,uShade;uniform vec3 uCen,uTree;varying float v;void main(){vec3 L=vec3(26.,13.,26.);vec3 p;p.xz=uCen.xz+(fract(a.xz-uCen.xz/L.xz)-.5)*L.xz;p.y=fract(a.y-uT*(1.1+.3*a.x))*L.y;p.x-=p.y*.12;p+=vec3(-.05,.42,0.)*a.w;float r=length(p.xz-uTree.xz);v=uOn*(.32-.22*a.w)*(1.-uShade*smoothstep(7.2,6.2,r)*step(p.y,5.8));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    `varying float v;void main(){gl_FragColor=vec4(vec3(.62,.74,.86)*v,1.);}`, { uOn: { value: 0 }, uShade: { value: 0 }, uTree: { value: V(0, 0, 0) } }, { blending: T3.AdditiveBlending, depthWrite: false, transparent: true })); }
// Pháo hoa
{ const n = 9 * 420; O.fire = new T3.Points(scatterGeo(n, i => { const v = V(rnd() - .5, rnd() - .5, rnd() - .5).normalize().multiplyScalar(.75 + rnd() * .3); return [v.x, v.y, v.z, i % 9]; }), mat(`attribute vec4 a;uniform float uAge,uPx;uniform vec3 uAt;varying vec3 c;void main(){float i=a.w,t=uAge-i*.34,cy=floor(max(t,0.)/3.06);t=t-cy*3.06;vec3 o=uAt+vec3((mod(i,2.)*2.-1.)*(6.5+6.*fract(i*.37+cy*.21)),7.+5.*fract(i*.618+cy*.3),-3.+2.*cos(i*3.));vec3 p=o+a.xyz*(3.2+fract(i*.37)*1.6)*(1.-exp(-max(t,0.)*1.7));p.y-=.35*t*t;
vec3 h=mod(i,3.)<.5?vec3(1.,.62,.2):mod(i,3.)<1.5?vec3(1.,.3,.28):vec3(.45,.8,1.);float al=t<0.?0.:exp(-t*1.15)*(.8+.5*sin(t*30.+a.x*50.));c=h*al*2.6+vec3(1.,.9,.7)*exp(-max(t,0.)*7.)*step(0.,t);vec4 mv=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=.26*uPx/-mv.z;}`,
    `varying vec3 c;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*pow(max(0.,1.-r),2.),1.);}`, { uAge: { value: 0 }, uAt: { value: V(0, 0, 0) } }, { blending: T3.AdditiveBlending, depthWrite: false, transparent: true })); }
O.far = new T3.Mesh(new T3.PlaneGeometry(1400, 1400, 8, 8).rotateX(-PI / 2).translate(0, -1.05, -100), O.soil.material.clone()); O.far.material.uniforms = { ...G, uMap: { value: TEX.soil } }; O.far.material.vertexShader = `varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
for (const k of ["far", "grass", "soil", "sky", "stars", "dust", "rain", "fire"]) { O[k].frustumCulled = false; scene.add(O[k]); }

// ---------- Rừng: vẽ sẵn vài cây thật kỹ thành ảnh, rồi nhân ra hàng nghìn cây ----------
await step("Đang nhân cây thành rừng");
const pine = (h, r, seed) => { const b = new Bag(); for (let i = 0; i < 1500; i++) { const y = rnd() * h * .9, a = rnd() * 2 * PI, R = .11 * (1 - y / h) + .02; b.add([cos(a) * R, y, sin(a) * R], [cos(a), 0, sin(a)], [0, 1, 0], [.3, .2, .14], [0, 0, 0, .09]); }
  for (let l = 0; l < 15; l++) { const y0 = h * (.12 + .86 * (l / 15)), R = r * (1 - l / 15) ** .8 + .12, m = 9 + (15 - l); for (let j = 0; j < m; j++) { const a = j / m * 2 * PI + l * seed + rnd() * .3, L = R * (.75 + rnd() * .4); for (let k = 0; k < 95; k++) { const t = rnd(), w = (1 - t) * .3 * R + .05, x = t * L, s = (rnd() - .5) * w, dy = -t * t * .42 * R - rnd() * .16, g = .55 + .5 * t + rnd() * .25; b.add([cos(a) * x - sin(a) * s, y0 + dy, sin(a) * x + cos(a) * s], [cos(a) * .7, .7, sin(a) * .7], [cos(a) - sin(a) * s * 2, -.35, sin(a) + cos(a) * s * 2], [.15 * g, .31 * g, .14 * g], [0, 0, 0, -.17]); } } }
  return make(b.geo(), {}); };
const bake = (objs, w, h) => { // chụp cây thành ảnh trong suốt
  const px = 512, t = new T3.WebGLRenderTarget(px, px, { generateMipmaps: true, minFilter: T3.LinearMipmapLinearFilter, magFilter: T3.LinearFilter }), c = new T3.OrthographicCamera(-w / 2, w / 2, h, -.05, .1, 60), keep = scene.children.map(o => o.visible); scene.children.forEach(o => o.visible = objs.includes(o));
  c.position.set(0, 0, 30); c.lookAt(0, 0, 0); G.uOrtho.value = 1; G.uPx.value = px / h; G.uAsp.value = 1; G.uFog.value = 0; G.uSh.value = 0; G.uKey.value.set(.25, .85, .45).normalize(); G.uKeyC.value.set("#fff").multiplyScalar(.95); G.uAmb.value.set("#777"); gl.setClearColor(0x16240f, 0); gl.setRenderTarget(t); gl.clear(); gl.render(scene, c); gl.setRenderTarget(null); gl.setClearColor(0, 1); G.uOrtho.value = 0; scene.children.forEach((o, i) => o.visible = keep[i]); return t.texture;
};
G.uLr.value = .2; const trees = []; { const a = pine(6, 1.5, 1.7), b = pine(7, 1.15, 2.3); trees.push([bake([a], 4.6, 6.4), 4.6, 6.4], [bake([b], 3.6, 7.4), 3.6, 7.4], [bake([O.bark, O.leaf], 15, 10.6), 15, 10.6]); for (const o of [a, b]) { scene.remove(o); o.geometry.dispose(); } }
const TREEV = `attribute vec4 a;attribute vec3 aC,aM;uniform float uT,uWind,uRock,uGrow;uniform vec2 uWH;uniform mat4 uMt;varying vec2 vU;varying vec3 vC;varying float vA;${GROUND}${LIGHT}
void main(){vec3 b;float s=a.z;
#ifdef SLOPE
b=(uMt*vec4(mix(aC,aM,uRock),1.)).xyz;s*=a.w>.5?1.:smoothstep(.25,.8,uRock);
#else
b=vec3(a.x,0.,a.y);b.y=gh(a.xy)-.12;
#endif
s*=uGrow*(.75+.25*uGrow);vec2 q=uv;vec3 to=normalize(vec3(cameraPosition.x-b.x,0.,cameraPosition.z-b.z)),r=vec3(to.z,0.,-to.x);float fl=fract(a.z*77.)>.5?1.:-1.;vec3 w=b+(r*(q.x-.5)*uWH.x*fl+vec3(0.,q.y*uWH.y,0.))*s;w.x+=sin(uT*1.3+a.x*.6+a.y)*q.y*q.y*(.05+.35*uWind)*s;
float d=distance(cameraPosition,w);vec3 N=normalize(r*(q.x-.5)*fl*2.2+vec3(0.,.25+q.y*.5,0.)+to*.7);float v=fract(a.z*31.);vU=q;vA=smoothstep(2.,5.,d);vec3 tn=mix(vec3(.82,.95,.72),vec3(1.25,1.08,.7),v)*(.8+.35*fract(a.z*13.));vC=(uAmb*(.6+.5*q.y)+uKeyC*pow(max(dot(N,uKey)*.6+.4,0.),1.6)*(.55+.6*q.y))*tn*1.12+uRim*.12*q.y;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
const TREEF = `uniform sampler2D uMap;uniform vec3 uFogC;uniform float uFog;varying vec2 vU;varying vec3 vC;varying float vA;void main(){vec4 t=texture2D(uMap,vU);if(t.a<.42||vA<.5)discard;float d=1./gl_FragCoord.w,f=d*uFog;gl_FragColor=vec4(mix(uFogC,t.rgb*vC,exp(-f*f)),1.);}`;
const MTX = { value: new T3.Matrix4() }, GROW = { value: 1 }; O.forest = new T3.Group(); scene.add(O.forest);
const plant = (list, [map, w, h], slope) => { if (!list.length) return; const g = new T3.InstancedBufferGeometry(), q = new T3.PlaneGeometry(1, 1); g.setIndex(q.index); for (const k of ["position", "uv"]) g.setAttribute(k, q.getAttribute(k)); const put = (k, s, f) => g.setAttribute(k, new T3.InstancedBufferAttribute(new Float32Array(list.flatMap(f)), s)); put("a", 4, t => t.a); put("aC", 3, t => t.c ?? [0, 0, 0]); put("aM", 3, t => t.m ?? [0, 0, 0]); g.instanceCount = list.length;
  const m = new T3.Mesh(g, mat(TREEV, TREEF, { uMap: { value: map }, uWH: { value: new T3.Vector2(w, h) }, uMt: MTX, uGrow: slope ? { value: 1 } : GROW, uRock: O.mount.material.uniforms.uRock }, { defines: slope ? { SLOPE: 1 } : {}, side: T3.DoubleSide })); m.frustumCulled = false; O.forest.add(m); };
{
  const FACE = [36, -112], lists = [[], [], []], want = small ? 2600 : 4600; let n = 0, tries = 0; // chừa một thung lũng nhìn thẳng ra núi, và bãi cỏ dưới chân núi
  while (n < want && tries++ < 40000) { const x = (rnd() - .5) * 330, z = 34 - rnd() * 250, open = z > -12 ? 24 + rnd() * 6 : 7 + (-z) * .16 + n2(z * .08, 3) * 9, mid = z > -12 ? 0 : z * -.06; if (Math.abs(x - mid) < open && z > -88 && !(z < -26 && rnd() < .06) || hypot(x - FACE[0], z - FACE[1]) < 46 || hypot(x - MP.x, z - MP.z) < 62 && rnd() < .93 || hypot(x - 14, z + 150) < 46) continue; const near = z > -40, k = rnd(); const i = k < .42 ? 0 : k < .72 ? 1 : 2; lists[i].push({ a: [x, z, (i === 2 ? .52 : .8) * (.7 + rnd() * .75) * (near ? .85 : 1), 0] }); n++; }
  lists.forEach((l, i) => plant(l, trees[i]));
  const sl = [[], []]; let k = 0; tries = 0; while (k < (small ? 700 : 1300) && tries++ < 90000) { const [c, m, nn] = gp[rnd() * gp.length | 0], h = m[1]; if (h < .02 || h > .95 - rnd() * .5) continue; const keep = rnd() < .05 && nn.y > .8 && c[0] < .35 && c[1] > 1.1 && m[1] < 1.1; sl[rnd() < .6 ? 0 : 1].push({ a: [rnd() * 9, rnd() * 9, .55 + rnd() * .5, keep ? 1 : 0], c, m }); k++; }
  for (let i = 0, got = 0; got < 34 && i < 9000; i++) { const [c, m, nn] = gp[rnd() * gp.length | 0]; if (nn.y > .82 && c[0] < .42 && c[1] > 1.12 && m[1] < 1.15) { sl[0].push({ a: [rnd() * 9, rnd() * 9, .5 + rnd() * .55, 1], c, m }); got++; } }
  sl.forEach((l, i) => plant(l, trees[i], true));
}
// Dãy núi xa, mờ dần theo hơi nước
O.range = new T3.Group(); scene.add(O.range); [[430, 46, 1.7, .42], [340, 30, 5.1, .66]].forEach(([R, H, s, a]) => { const P = [], I = [], n = 260; for (let i = 0; i <= n; i++) { const t = PI + i / n * PI * 1.2 - .1 * PI, h = H * (.25 + 1.1 * ridge(i * .045 + s, s)); P.push(cos(t) * R, h, sin(t) * R, cos(t) * R, -6, sin(t) * R); if (i < n) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } const g = new T3.BufferGeometry(); g.setAttribute("position", new T3.Float32BufferAttribute(P, 3)); g.setIndex(I); const m = new T3.Mesh(g, mat(`varying float h;void main(){h=position.y;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`, `varying float h;uniform vec3 uFogC,uAmb,uTop;uniform float a;void main(){gl_FragColor=vec4(mix(mix(uFogC,uTop*.7+uAmb*.25,a*.75),uFogC,smoothstep(26.,-2.,h)),1.);}`, { a: { value: a } }, { side: T3.DoubleSide })); m.frustumCulled = false; O.range.add(m); });
// Mây: vành quanh sườn núi và lớp mây máy quay bay xuyên qua
{ const puff = [], add = (x, y, z, s, a) => puff.push([x, y, z, s, a, rnd()]); for (let i = 0; i < 70; i++) { const a = rnd() * 2 * PI, r = 50 + rnd() * 34; add(MP.x + cos(a) * r, 13 + rnd() * 17, MP.z + sin(a) * r * .9, 20 + rnd() * 24, .34); } for (let i = 0; i < 60; i++) add((rnd() - .5) * 170 + 8, 15 + rnd() * 26, -88 - rnd() * 30, 22 + rnd() * 22, .4);
  const g = new T3.InstancedBufferGeometry(), q = new T3.PlaneGeometry(1, 1); g.setIndex(q.index); for (const k of ["position", "uv"]) g.setAttribute(k, q.getAttribute(k)); g.setAttribute("a", new T3.InstancedBufferAttribute(new Float32Array(puff.flatMap(p => p.slice(0, 4))), 4)); g.setAttribute("b", new T3.InstancedBufferAttribute(new Float32Array(puff.flatMap((p, i) => [p[4], p[5], i < 70 ? 0 : 1])), 3)); g.instanceCount = puff.length;
  O.mist = new T3.Mesh(g, mat(`attribute vec4 a;attribute vec3 b;uniform float uT,uBelt,uGate;varying vec2 v;varying float al,sd;void main(){v=uv;sd=b.y;vec3 p=a.xyz;p.x+=sin(uT*.05+b.y*6.)*5.+(b.y-.5)*uT*.25;vec4 mv=viewMatrix*vec4(p,1.);al=b.x*(b.z>.5?uGate:uBelt)*smoothstep(3.,22.,-mv.z);mv.xy+=position.xy*a.w*vec2(1.7,.8);gl_Position=projectionMatrix*mv;}`,
  `varying vec2 v;varying float al,sd;uniform vec3 uFogC,uKeyC,uAmb;uniform float uT;${FBM}void main(){vec2 p=v*2.-1.;float r=dot(p,p);if(r>1.||al<.004)discard;float f=fb(vec3(p*1.9+sd*40.,uT*.03));float x=smoothstep(0.,.55,(1.-r)*(1.-r)*.9+f*.95-.62);gl_FragColor=vec4(mix(uFogC,uFogC*.4+uKeyC*.5+uAmb*.35,.35+.5*f+.2*p.y),x*al);}`, { uBelt: { value: 1 }, uGate: { value: 0 } }, { transparent: true, depthWrite: false })); O.mist.frustumCulled = false; O.mist.renderOrder = 5; scene.add(O.mist); }
// Tia chớp
O.bolt = [0, 1, 2].map(() => { const P = [], I = [], path = (x, y, z, w, dir, dep) => { let px = x, py = y; while (py > 6 && w > .12) { const nx = px + (rnd() - .5) * 9 + dir, ny = py - 5 - rnd() * 5, o = P.length / 3; P.push(px - w, py, z, px + w, py, z, nx - w * .92, ny, z, nx + w * .92, ny, z); I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); if (dep < 2 && rnd() < .22) path(nx, ny, z, w * .55, (rnd() - .5) * 9, dep + 1); px = nx; py = ny; w *= .94; } }; path((rnd() - .5) * 60, 135, 0, 1.0, (rnd() - .5) * 3, 0); const g = new T3.BufferGeometry(); g.setAttribute("position", new T3.Float32BufferAttribute(P, 3)); g.setIndex(I); const m = new T3.Mesh(g, mat(`void main(){gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`, `uniform float a;void main(){gl_FragColor=vec4(vec3(2.6,3.,3.8)*a,1.);}`, { a: { value: 0 } }, { side: T3.DoubleSide, blending: T3.AdditiveBlending, transparent: true, depthWrite: false })); m.frustumCulled = false; m.visible = false; m.position.z = -262; scene.add(m); return m; });
// Đàn chim
{ const n = 30, g = new T3.InstancedBufferGeometry(); g.setAttribute("position", new T3.Float32BufferAttribute([0, 0, .16, 0, 0, -.2, 1, 0, -.1, 0, 0, .16, -1, 0, -.1, 0, 0, -.2], 3)); const a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([(rnd() - .5) * 26, (rnd() - .5) * 9, (rnd() - .5) * 18, rnd()], i * 4); g.setAttribute("a", new T3.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
  O.birds = new T3.Mesh(g, mat(`attribute vec4 a;uniform float uT;uniform vec3 uAt;void main(){float f=sin(uT*(8.+a.w*4.)+a.w*50.);vec3 p=position*(.9+a.w*.5);p.y+=abs(position.x)*f*.6;p=vec3(p.z,p.y,p.x);vec3 w=uAt+a.xyz+vec3(sin(uT*.4+a.w*9.)*2.,sin(uT*.7+a.w*20.),0.)+p;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`, `uniform vec3 uAmb;void main(){gl_FragColor=vec4(uAmb*.35,1.);}`, { uAt: { value: V(0, 0, 0) } }, { side: T3.DoubleSide })); O.birds.frustumCulled = false; scene.add(O.birds); }

// ---------- Hậu kỳ: quầng sáng, nhiễu phim, tối góc ----------
const quad = new T3.Mesh(new T3.PlaneGeometry(2, 2)), qs = new T3.Scene().add(quad), qc = new T3.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false;
const rt = (o = {}) => new T3.WebGLRenderTarget(4, 4, { type: T3.HalfFloatType, depthBuffer: false, ...o }), full = rt({ depthBuffer: true, samples: small ? 0 : 4 }), b1 = rt(), b2 = rt(), b3 = rt(), b4 = rt();
const QV = `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`, tex = () => ({ value: null });
const blur = mat(QV, `varying vec2 v;uniform sampler2D t;uniform vec2 d;uniform float cut;void main(){vec3 c=vec3(0.);float s=0.;for(int i=-6;i<=6;i++){float w=exp(-float(i*i)/14.);vec3 x=texture2D(t,v+d*float(i)).rgb;x=min(x,vec3(4.));x*=cut>0.?smoothstep(cut,cut+.5,max(x.r,max(x.g,x.b))):1.;c+=x*w;s+=w;}gl_FragColor=vec4(c/s,1.);}`, { t: tex(), d: { value: new T3.Vector2() }, cut: { value: 0 } }, { depthTest: false });
const comp = mat(QV, `varying vec2 v;uniform sampler2D t,b,b0;uniform float uT,fade,uAsp;uniform vec4 veil;void main(){vec3 c=texture2D(t,v).rgb+texture2D(b,v).rgb*.55+texture2D(b0,v).rgb*.45;c=mix(c,veil.rgb,veil.a);c=c*(1.+c*.12)/(1.+c*.42);c=pow(c,vec3(.94));vec2 q=v-.5;c*=1.-dot(q,q)*.95;c+=(fract(sin(dot(v*917.+fract(uT)*31.,vec2(12.9,78.2)))*43758.5)-.5)*.028;gl_FragColor=vec4(c*fade,1.);}`, { t: tex(), b: tex(), b0: tex(), fade: { value: 1 }, veil: { value: new T3.Vector4(0, 0, 0, 0) } }, { depthTest: false });
const pass = (m, to) => { quad.material = m; gl.setRenderTarget(to); gl.render(qs, qc); };
const blurTo = (src, a, b, cut) => { const U = blur.uniforms; U.t.value = src.texture; U.cut.value = cut; U.d.value.set(1.4 / a.width, 0); pass(blur, a); U.t.value = a.texture; U.cut.value = 0; U.d.value.set(0, 1.4 / b.height); pass(blur, b); };

let dpr = min(devicePixelRatio || 1, 1.5);
const size = () => {
  const w = innerWidth, h = innerHeight; gl.setPixelRatio(dpr); gl.setSize(w, h, false); const W = w * dpr | 0, H = h * dpr | 0; full.setSize(W, H);
  for (const [r, k] of [[b1, 4], [b2, 4], [b3, 14], [b4, 14]]) r.setSize(max(2, W / k | 0), max(2, H / k | 0)); cam.aspect = w / h; G.uAsp.value = cam.aspect;
};
size(); addEventListener("resize", size);
const slower = () => { if (dpr > .7) { dpr *= .85; size(); } if (O.grass.geometry.instanceCount > 40000) O.grass.geometry.instanceCount *= .85; LQ = max(.35, LQ * .85); };
// Con vật ở xa hoặc máy yếu: vẽ ít sợi lông hơn, mỗi sợi to hơn một chút
let LQ = 1;
const lod = () => { for (const p of [O.fur, ...O.kids.flatMap(k => [k.w, k.s])]) if (p.visible) { const k = p === O.fur ? LQ : max(.18, min(1, 8 * p.scale.x / p.position.distanceTo(cam.position))) * LQ; p.geometry.setDrawRange(0, p.full * k | 0); p.u.uSz.value = p.sz / sqrt(k); } };
const sun = new T3.OrthographicCamera(-15, 15, 15, -15, 1, 90), SR = 2048, shRT = small ? null : new T3.WebGLRenderTarget(SR, SR, { depthTexture: new T3.DepthTexture(SR, SR, T3.UnsignedIntType) }); sun.layers.set(1);
const shadows = () => {
  if (!shRT || !O.soil.visible) { G.uSh.value = 0; return; }
  const c = G.uCen.value, y = ground(c.x, c.z); sun.position.set(c.x, y, c.z).addScaledVector(G.uKey.value, 45); sun.lookAt(c.x, y, c.z); sun.updateMatrixWorld(); G.uShM.value.multiplyMatrices(sun.projectionMatrix, sun.matrixWorldInverse);
  G.uSh.value = 0; G.uShT.value = blank; G.uOrtho.value = 1; G.uPx.value = SR / 30; gl.setRenderTarget(shRT); gl.clear(); gl.render(scene, sun); G.uOrtho.value = 0; G.uShT.value = shRT.depthTexture; G.uSh.value = .92;
};
const render = (fov, fade) => {
  lod(); shadows();
  // Màn hình dọc: nới góc nhìn để không cắt mất nhân vật hai bên
  const a = min(cam.aspect, 2.2), v = fov * PI / 180; cam.fov = a < 1.5 ? min(78, 2 * Math.atan(Math.tan(v / 2) * Math.pow(1.5 / a, .8)) * 180 / PI) : fov; cam.updateProjectionMatrix();
  G.uPx.value = full.height / (2 * Math.tan(cam.fov * PI / 360));
  gl.setRenderTarget(full); gl.clear(); gl.render(scene, cam);
  blurTo(full, b1, b2, .72); blurTo(b2, b3, b4, 0);
  const U = comp.uniforms; U.t.value = full.texture; U.b.value = b4.texture; U.b0.value = b2.texture; U.fade.value = fade; pass(comp, null);
};
return { TEX, O, G, V, hex, cam, scene, ground, setKids, render, slower, T3, EYE, MTX, GROW, HK, HO, MS, MP, MRY, HEAD, VEIL: comp.uniforms.veil.value, resize: size, canvas };
};

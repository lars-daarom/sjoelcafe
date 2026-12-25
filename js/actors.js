// Bewoners: laden, inkleuren en poseren. Alle personages delen één skelet.
import * as THREE from 'three';
import {GLTFLoader} from '../lib/GLTFLoader.js';
import {MeshoptDecoder} from '../lib/meshopt_decoder.module.js';
import {clone} from '../lib/SkeletonUtils.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const texLoader = new THREE.TextureLoader(), texCache = {};
export function tex(name, srgb = false, rx = 1, ry = 1) {
  const k = name + srgb + rx + ry;
  if (!texCache[k]) {
    const t = texLoader.load(`assets/${name}.webp`);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; t.flipY = false;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    texCache[k] = t;
  }
  return texCache[k];
}
const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
const files = {};
export const loadCharacter = n => files[n] ??= loader.loadAsync(`assets/${n}.glb`);

// Wie is wie: bestand, kleuren, maten (wx = breedte, lf = extra hoogte)
export const CAST = {
  henk:    {file: 'henk', lid: '#cf9271', hs: [1, 1, 1],    wx: 1,   lf: 0,    brei: '#2f6a50', boord: '#7a2530', eye: 'oog_blauw'},
  ko:      {file: 'ko', lid: '#dba585', hs: [0.86, 1.06, 0.92],      wx: .74, lf: .16,  brei: '#d59a2c', boord: '#27405e', broek: '#27405e', eye: 'oog_groen'},
  co:      {file: 'ko', lid: '#dba585', hs: [0.86, 1.06, 0.92],      wx: .74, lf: .16,  brei: '#355d86', boord: '#d59a2c', broek: '#6b4a2f', eye: 'oog_groen'},
  tuba:    {file: 'tuba', lid: '#c98b6a', hs: [1.05, 0.95, 1.02],    wx: 1.06, lf: 0,   jas: '#8e1f2b', eye: 'oog_bruin'},
  trom:    {file: 'trom', lid: '#dea98b', hs: [0.92, 1, 0.95],    wx: .84, lf: .05,  jas: '#8e1f2b', eye: 'oog_groen'},
  trompet: {file: 'trompet', lid: '#7d4c30', hs: [0.9, 0.94, 0.95], wx: .79, lf: -.02, jas: '#8e1f2b', eye: 'oog_bruin'},
  madame:  {file: 'madame', lid: '#8d6f94', hs: [0.9, 1, 0.94],  wx: .82, lf: .12,  eye: 'oog_groen'},
};
const P = o => new THREE.MeshPhysicalMaterial(o);
const N = (n, s = 1) => ({normalMap: tex(n), normalScale: new THREE.Vector2(s, s)});
const wool = (c, t) => P({color: c, vertexColors: true, map: tex(t, true), ...N(t + '_n', .6), roughness: .95, sheen: .25, sheenRoughness: .6, sheenColor: new THREE.Color(c).lerp(new THREE.Color('#fff'), .15)});
const cloth = (c, r = .85, n = .5) => P({color: c, vertexColors: true, ...N('stof_n', n), roughness: r, sheen: .2, sheenColor: new THREE.Color(c).lerp(new THREE.Color('#fff'), .15)});
const metal = (c, r = .25) => P({color: c, metalness: 1, roughness: r});
const H = r => new THREE.MeshStandardMaterial({vertexColors: true, roughness: r});
const MAT = {
  huid: () => P({vertexColors: true, ...N('huid_n', .28), roughness: .55, sheen: .15, sheenRoughness: .5, sheenColor: '#ff7a55'}),
  gezichtshaar: () => H(.55), haar: () => H(.5), bont: () => H(.85),
  oog: c => P({map: tex(c.eye, true), roughness: .06, clearcoat: 1, clearcoatRoughness: .02}), tand: () => P({color: '#e6d8b4', roughness: .25, clearcoat: .5}),
  hemd: () => P({vertexColors: true, map: tex('ruit_hemd', true), roughness: .8}), brei: c => wool(c.brei, 'brei'), boord: c => wool(c.boord, 'boord'),
  knoop: () => P({color: '#c79a5e', roughness: .35, clearcoat: .5}), strik: () => cloth('#7d1f2c', .55), suede: () => P({color: '#8a5530', roughness: .95, sheen: .4, side: 2}), nagel: () => P({vertexColors: true, roughness: .3, clearcoat: .4}),
  rib: () => P({vertexColors: true, color: '#6b472c', ...N('rib_n', .9), roughness: .85, sheen: .6, sheenColor: '#a87a50'}), broek: c => cloth(c.broek || '#1d2230'), jas: c => cloth(c.jas),
  slof: () => P({vertexColors: true, map: tex('ruit_slof', true), ...N('stof_n', .6), roughness: .95, sheen: .5, sheenColor: '#d88'}), zool: () => P({color: '#2b211c', roughness: .75}), schoen: () => P({vertexColors: true, color: '#1a1210', roughness: .22, clearcoat: 1}),
  messing: () => metal('#d9a441', .22), goud: () => P({vertexColors: true, color: '#d8a63f', metalness: .75, roughness: .42}), bies: () => cloth('#e9dfc8', .8),
  satijn: () => P({vertexColors: true, color: '#4b1f52', roughness: .38, sheen: 1, sheenRoughness: .25, sheenColor: '#c987d6'}), handschoen: () => cloth('#efe6e6', .6, .25), parel: () => P({color: '#f7efe6', roughness: .18, clearcoat: 1, iridescence: .5}),
};
const matCache = {};
const matFor = (n, who, c) => matCache[`${n}|${['brei', 'boord', 'oog', 'broek', 'jas'].includes(n) ? who : ''}`] ??= Object.assign((MAT[n] || MAT.zool)(c), {name: n});

const Qe = (x = 0, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));
const basis = (d, b) => { // d = richting, b = kant waar het gewricht heen buigt
  const x = d.clone().normalize(), z = x.clone().cross(b).normalize(), y = z.clone().cross(x);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
};
export const lerp = (a, b, k) => a + (b - a) * k;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ease = k => { k = clamp(k); return k * k * (3 - 2 * k); };
export const step = (t, a, b) => ease((t - a) / (b - a));
export const back = k => { k = clamp(k); const c = 1.9; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };
export const pulse = (t, a, b, f = .3) => step(t, a, a + f) * (1 - step(t, b - f, b));

// Houding: hips [x,y,z], rot per lichaamsdeel, handen en voeten als doelpunt.
export const NEUTRAL = {hips: [0, 0, 0], hr: [0, 0, 0], sr: [0, 0, 0], cr: [0, 0, 0], nr: [0, 0, 0], head: [0, 0, 0], eyes: [0, 0],
  L: [.84, .82, .10], R: [-.84, .82, .10], Lp: [.5, -.1, -1], Rp: [-.5, -.1, -1], Lf: null, Rf: null, Lpn: null, Rpn: null, curlL: 0, curlR: 0,
  FL: [0, 0, 0], FR: [0, 0, 0], frL: [0, 0, 0], frR: [0, 0, 0], geluk: 0, teleur: 0, schrik: 0, mond: 0, knipper: 0};
export function mix(a, b, k) {
  const o = {};
  for (const n in NEUTRAL) {
    const x = a[n] ?? NEUTRAL[n], y = b[n] ?? NEUTRAL[n];
    if (typeof NEUTRAL[n] === 'number') o[n] = lerp(x, y, k);
    else if (!x || !y) o[n] = k < .5 ? x : y;
    else o[n] = x.map((v, i) => lerp(v, y[i], k));
  }
  return o;
}
/** keys: [[tijd, houding], ...]. De beweging loopt door langs tussenstanden en komt alleen tot rust waar de houding echt stilstaat of omkeert */
const helling = (a, b, c, h0, h1) => { const p = (b - a) / h0, q = (c - b) / h1; return p * q <= 0 ? 0 : 3 * (h0 + h1) / ((2 * h1 + h0) / p + (h1 + 2 * h0) / q); };
export function track(keys, t) {
  const n = keys.length; if (t <= keys[0][0]) return mix(keys[0][1], keys[0][1], 0); if (t >= keys[n - 1][0]) return mix(keys[n - 1][1], keys[n - 1][1], 0);
  let i = 1; while (t >= keys[i][0]) i++; const K0 = keys[i - 2], K1 = keys[i - 1], K2 = keys[i], K3 = keys[i + 1], h = K2[0] - K1[0], k = (t - K1[0]) / h, h0 = K0 && K1[0] - K0[0], h1 = K3 && K3[0] - K2[0];
  const c1 = k * k * (3 - 2 * k), c2 = h * k * (1 - k) ** 2, c3 = h * k * k * (k - 1), G = (a, b, c, d) => b + (c - b) * c1 + (h0 ? helling(a, b, c, h0, h) : 0) * c2 + (h1 ? helling(b, c, d, h, h1) : 0) * c3, o = {};
  for (const m in NEUTRAL) { const N0 = NEUTRAL[m], b = K1[1][m] ?? N0, c = K2[1][m] ?? N0, a = K0 ? K0[1][m] ?? N0 : b, d = K3 ? K3[1][m] ?? N0 : c;
    if (typeof N0 === 'number') o[m] = G(a, b, c, d); else if (!b || !c) o[m] = k < .5 ? b : c; else o[m] = b.map((_, q) => G(a ? a[q] : b[q], b[q], c[q], d ? d[q] : c[q])); }
  return o;
}

const GLAD = [['Lp', .06], ['Rp', .06], ['FL', .032], ['FR', .032], ['frL', .04], ['frR', .04], ['curlL', .045], ['curlR', .045], ['geluk', .05], ['teleur', .06], ['schrik', .03], ['mond', .025]];
export class Actor {
  static async make(who) {
    const c = CAST[who], g = await loadCharacter(c.file); return new Actor(who, c, clone(g.scene));
  }
  constructor(who, c, scene) {
    this.who = who; this.c = c; this.root = new THREE.Group(); this.root.add(scene); this.b = {}; this.rw = {}; this.rq = {}; this.morphs = []; this.seed = Math.random() * 9;
    scene.updateMatrixWorld(true);
    scene.traverse(o => {
      if (o.isBone) { this.b[o.name] = o; this.rw[o.name] = o.getWorldPosition(V()); this.rq[o.name] = o.getWorldQuaternion(new THREE.Quaternion()); }
      if (o.isMesh) {
        const n = o.material.name || o.name; o.material = matFor(n, who, c); o.castShadow = !['oog', 'tand', 'nagel', 'haar', 'gezichtshaar', 'bont'].includes(n); o.receiveShadow = true; o.frustumCulled = false;
        if (o.morphTargetDictionary && Object.keys(o.morphTargetDictionary).length) this.morphs.push(o);
      }
    });
    const r = this.rw; this.len = {};
    for (const s of ['L', 'R']) {
      const m = s === 'L' ? 1 : -1, f = r['hand_' + s].clone().sub(r['armF_' + s]).normalize(), p = V(-.75 * m, -.65, .25); p.addScaledVector(f, -p.dot(f)).normalize();
      this[s] = {f, p, pole: V(.35 * m, -.1, -1), hq: basis(f, p)};
    }
    // vaste houvasten met assen gelijk aan het personage
    this.grip = {}; for (const n of ['hand_L', 'hand_R', 'head', 'chest', 'hips']) { const g = new THREE.Group(); g.quaternion.copy(this.rq[n]).invert(); this.b[n].add(g); this.grip[n] = g; }
    // oogleden: twee halve bollen per oog die dichtdraaien
    const lm = new THREE.MeshPhysicalMaterial({color: c.lid, ...{normalMap: tex('huid_n'), normalScale: new THREE.Vector2(.2, .2)}, roughness: .55, side: 2}), lg = new THREE.SphereGeometry(.1515, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), hk = new THREE.Group(); hk.quaternion.copy(this.rq.head).invert(); this.b.head.add(hk); this.lid = [];
    for (const s of ['L', 'R']) { const e = new THREE.Group(); e.position.copy(r['eye_' + s]).sub(r.head); e.scale.set(...c.hs); const b = new THREE.Mesh(lg, lm), o = new THREE.Mesh(lg, lm); e.add(b, o); hk.add(e); b.receiveShadow = o.receiveShadow = true; this.lid.push([b, o]); }
    this.pose({});
  }
  _set(n, A, Ap) { // A = opgetelde draaiing van dit bot, Ap = die van de ouder
    const b = this.b[n], pn = b.parent.isBone ? b.parent.name : null, pw = (pn ? Ap.clone().multiply(this.rq[pn]) : b.parent.getWorldQuaternion(new THREE.Quaternion()).premultiply(this.root.getWorldQuaternion(new THREE.Quaternion()).invert()));
    b.quaternion.copy(pw.invert().multiply(A.clone().multiply(this.rq[n])));
  }
  /** laat hoofd, armen en romp naveren; springt de tijd, dan begint de veer opnieuw */
  veer(p, t) {
    const dt = t - (this.vt ?? -9); this.vt = t; const R = this.root, Y = R.position; if (!(dt > 0 && dt < .12)) { this.vs = null; }
    const s = this.vs ??= {d: {}, y: Y.y + p.hips[1], sq: 0, sv: 0, x: Y.x}; const n = Math.max(1, Math.ceil(dt / .009)), h = dt / n;
    const V2 = {hips: [5.2, .55, .9], head: [3.4, .42, .35], nr: [3.8, .5, .4], cr: [4, .5, .6], sr: [4.4, .55, .7], hr: [4.8, .55, .8], L: [5, .52, .8], R: [5, .52, .8]}; if (this.strak) { delete V2.L; delete V2.R; delete V2.hips; }
    if (dt > 0 && dt < .12) for (const k in V2) {
      const [f, ze, r] = V2[k], w = 2 * Math.PI * f, k1 = ze / (Math.PI * f), k2 = 1 / (w * w), k3 = r * ze / w, st = s.d[k] ??= {y: [...p[k]], v: [0, 0, 0], x: [...p[k]]};
      p[k] = p[k].map((x, i) => { const xd = clamp((x - st.x[i]) / dt, -14, 14); st.x[i] = x; for (let q = 0; q < n; q++) { st.y[i] += h * st.v[i]; st.v[i] += h * (x + k3 * xd - st.y[i] - k1 * st.v[i]) / Math.max(k2, h * k1); } return st.y[i]; });
    } else for (const k in V2) s.d[k] = {y: [...p[k]], v: [0, 0, 0], x: [...p[k]]};
    if (dt > 0 && dt < .12) { const y = Y.y + p.hips[1], v = clamp((y - s.y) / dt, -4, 4); s.y = y; for (let q = 0; q < n; q++) { s.sv += h * ((v * .038 - s.sq) * 620 - s.sv * 17); s.sq += h * s.sv; } s.sq = clamp(s.sq, -.10, .10); const sway = clamp((Y.x - s.x) / dt, -3, 3); s.x = Y.x; p.sr = [p.sr[0], p.sr[1], p.sr[2] + 0 * sway]; }
    // wat geen veer heeft, glijdt in een paar beeldjes naar zijn nieuwe stand in plaats van te springen
    const glad = dt > 0 && dt < .12, G = this.gl ??= {}; this.kh = glad ? 1 - Math.exp(-dt / .052) : 1; for (const [k, tau] of GLAD) { const x = p[k]; if (!G[k] || !glad) G[k] = Array.isArray(x) ? [...x] : x; else { const e = 1 - Math.exp(-dt / tau); if (Array.isArray(x)) for (let i = 0; i < 3; i++) G[k][i] += (x[i] - G[k][i]) * e; else G[k] += (x - G[k]) * e; } p[k] = Array.isArray(x) ? [...G[k]] : G[k]; }
    const q = this.schaal || 1, z = s.sq; R.scale.set(q * (1 - z * .55), q * (1 + z), q * (1 - z * .55));
  }
  pose(p, time = null) {
    p = {...NEUTRAL, ...p}; if (time !== null) { const e = Math.floor(time * 1.15 + this.seed), h_ = a => { const x = Math.sin(a * 127.1) * 43758.5453; return x - Math.floor(x) - .5; }; p.eyes = [p.eyes[0] + h_(e + 7) * .07, p.eyes[1] + h_(e) * .16]; this.veer(p, time); } const {rw, c} = this; let br = 0, blink = p.knipper;
    if (time !== null) { const t = time + this.seed; br = Math.sin(t * 1.9); const q = (t * .27 + this.seed) % 1; blink = Math.max(blink, q < .045 ? Math.sin(q / .045 * Math.PI) ** .7 : 0); }
    const I = new THREE.Quaternion(), D = this.rwLocal ??= Object.fromEntries(Object.entries(rw).map(([k, v]) => [k, v.clone()]));
    const pos = {}, A = {};
    A.hips = Qe(...p.hr); pos.hips = D.hips.clone().add(V(...p.hips));
    const h = this.b.hips, hp = h.parent; h.position.copy(hp.worldToLocal(this.root.localToWorld(pos.hips.clone())));
    this._set('hips', A.hips, I);
    const chain = (n, pn, R) => { A[n] = A[pn].clone().multiply(R); pos[n] = pos[pn].clone().add(D[n].clone().sub(D[pn]).applyQuaternion(A[pn])); this._set(n, A[n], A[pn]); };
    chain('spine', 'hips', Qe(p.sr[0] + br * .006, p.sr[1], p.sr[2])); chain('chest', 'spine', Qe(p.cr[0] - br * .012, p.cr[1], p.cr[2])); chain('neck', 'chest', Qe(...p.nr)); chain('head', 'neck', Qe(p.head[0] + br * .008, p.head[1], p.head[2]));
    for (const s of ['L', 'R']) chain('eye_' + s, 'head', Qe(p.eyes[0], p.eyes[1], 0));
    const limb = (a, b, e, pn, T, pole, pole0) => {
      const S = pos[pn].clone().add(D[a].clone().sub(D[pn]).applyQuaternion(A[pn])), l1 = D[a].distanceTo(D[b]), l2 = D[b].distanceTo(D[e]);
      const d = T.clone().sub(S), L = clamp(d.length(), Math.abs(l1 - l2) + .02, (l1 + l2) * .9985); d.normalize();
      const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), y = Math.sqrt(Math.max(l1 * l1 - x * x, 0)), q = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(), E = S.clone().addScaledVector(d, x).addScaledVector(q, y), W = S.clone().addScaledVector(d, L);
      const d1 = E.clone().sub(S).normalize(), d2 = W.clone().sub(E).normalize(), r1 = D[b].clone().sub(D[a]).normalize(), r2 = D[e].clone().sub(D[b]).normalize();
      A[a] = basis(d1, q).multiply(basis(r1, pole0).invert()); A[b] = basis(d2, q).multiply(basis(r2, pole0).invert());
      pos[a] = S; pos[b] = E; pos[e] = W; this._set(a, A[a], A[pn]); this._set(b, A[b], A[a]);
    };
    for (const s of ['L', 'R']) {
      const T = p[s], pv = p[s + 'p'], me = this[s];
      limb('armU_' + s, 'armF_' + s, 'hand_' + s, 'chest', V(T[0] * c.wx, T[1] + c.lf, T[2]), V(...pv), me.pole);
      A['hand_' + s] = p[s + 'f'] ? basis(V(...p[s + 'f']), V(...(p[s + 'pn'] || [0, 0, 1]))).multiply(me.hq.clone().invert()) : A['armF_' + s].clone();
      // pols: draai ten opzichte van de onderarm, zodat hij de arm wel direct volgt
      const pl = A['armF_' + s].clone().invert().multiply(A['hand_' + s]), hv = this.hv ??= {}; if (time === null || !hv[s] || this.kh === 1) hv[s] = pl.clone(); else hv[s].slerp(pl, this.kh); A['hand_' + s] = A['armF_' + s].clone().multiply(hv[s]);
      this._set('hand_' + s, A['hand_' + s], A['armF_' + s]);
      const ax = me.f.clone().cross(me.p).normalize(); this._set('fing_' + s, A['hand_' + s].clone().multiply(new THREE.Quaternion().setFromAxisAngle(ax, p['curl' + s] + br * .02)), A['hand_' + s]);
      const F = p['F' + s], ft = D['foot_' + s].clone().add(V(...F)); limb('leg1_' + s, 'leg2_' + s, 'foot_' + s, 'hips', ft, V(0, 0, 1), V(0, 0, 1));
      A['foot_' + s] = Qe(...p['fr' + s]); this._set('foot_' + s, A['foot_' + s], A['leg2_' + s]);
    }
    this.pos = pos;
    for (const m of this.morphs) { const d = m.morphTargetDictionary, f = m.morphTargetInfluences; for (const k of ['geluk', 'teleur', 'schrik', 'mond']) if (k in d) f[d[k]] = p[k]; }
    const lk = clamp(blink); for (const [b, o] of this.lid) { b.visible = o.visible = lk > .03; b.rotation.x = lerp(-.75, .26, lk); o.rotation.x = Math.PI + lerp(.95, .26 - .02, lk); }
    return this;
  }
}

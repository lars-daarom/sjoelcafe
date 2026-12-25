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
  henk:    {file: 'henk',    wx: 1,   lf: 0,    brei: '#2f6a50', boord: '#7a2530', eye: 'oog_blauw'},
  ko:      {file: 'ko',      wx: .74, lf: .16,  brei: '#d59a2c', boord: '#27405e', broek: '#27405e', eye: 'oog_groen'},
  co:      {file: 'ko',      wx: .74, lf: .16,  brei: '#355d86', boord: '#d59a2c', broek: '#6b4a2f', eye: 'oog_groen'},
  tuba:    {file: 'tuba',    wx: 1.06, lf: 0,   jas: '#8e1f2b', eye: 'oog_bruin'},
  trom:    {file: 'trom',    wx: .84, lf: .05,  jas: '#8e1f2b', eye: 'oog_groen'},
  trompet: {file: 'trompet', wx: .79, lf: -.02, jas: '#8e1f2b', eye: 'oog_bruin'},
  madame:  {file: 'madame',  wx: .82, lf: .12,  eye: 'oog_groen'},
};
const P = o => new THREE.MeshPhysicalMaterial(o);
const N = (n, s = 1) => ({normalMap: tex(n), normalScale: new THREE.Vector2(s, s)});
const wool = (c, t) => P({color: c, vertexColors: true, map: tex(t, true), ...N(t + '_n', .6), roughness: .95, sheen: .25, sheenRoughness: .6, sheenColor: new THREE.Color(c).lerp(new THREE.Color('#fff'), .15)});
const cloth = (c, r = .85, n = .5) => P({color: c, vertexColors: true, ...N('stof_n', n), roughness: r, sheen: .2, sheenColor: new THREE.Color(c).lerp(new THREE.Color('#fff'), .15)});
const metal = (c, r = .25) => P({color: c, metalness: 1, roughness: r});
const MAT = {
  huid: () => P({vertexColors: true, ...N('huid_n', .28), roughness: .55, sheen: .15, sheenRoughness: .5, sheenColor: '#ff7a55'}),
  gezichtshaar: () => P({vertexColors: true, roughness: .55}), haar: () => P({vertexColors: true, roughness: .5}), bont: () => P({vertexColors: true, roughness: .85}),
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
/** keys: [[tijd, houding], ...], vloeiend ertussen */
export function track(keys, t) {
  if (t <= keys[0][0]) return mix(keys[0][1], keys[0][1], 0);
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) return mix(keys[i - 1][1], keys[i][1], ease((t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0])));
  const l = keys[keys.length - 1][1]; return mix(l, l, 0);
}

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
        const n = o.material.name || o.name; o.material = matFor(n, who, c); o.castShadow = !['oog', 'tand', 'nagel'].includes(n); o.receiveShadow = true; o.frustumCulled = false;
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
    this.pose({});
  }
  _set(n, A, Ap) { // A = opgetelde draaiing van dit bot, Ap = die van de ouder
    const b = this.b[n], pn = b.parent.isBone ? b.parent.name : null, pw = (pn ? Ap.clone().multiply(this.rq[pn]) : b.parent.getWorldQuaternion(new THREE.Quaternion()).premultiply(this.root.getWorldQuaternion(new THREE.Quaternion()).invert()));
    b.quaternion.copy(pw.invert().multiply(A.clone().multiply(this.rq[n])));
  }
  pose(p, time = null) {
    p = {...NEUTRAL, ...p}; const {rw, c} = this; let br = 0, blink = p.knipper;
    if (time !== null) { const t = time + this.seed; br = Math.sin(t * 1.9); const q = (t * .27 + this.seed) % 1; blink = Math.max(blink, q < .035 ? Math.sin(q / .035 * Math.PI) : 0); }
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
      this._set('hand_' + s, A['hand_' + s], A['armF_' + s]);
      const ax = me.f.clone().cross(me.p).normalize(); this._set('fing_' + s, A['hand_' + s].clone().multiply(new THREE.Quaternion().setFromAxisAngle(ax, p['curl' + s] + br * .02)), A['hand_' + s]);
      const F = p['F' + s], ft = D['foot_' + s].clone().add(V(...F)); limb('leg1_' + s, 'leg2_' + s, 'foot_' + s, 'hips', ft, V(0, 0, 1), V(0, 0, 1));
      A['foot_' + s] = Qe(...p['fr' + s]); this._set('foot_' + s, A['foot_' + s], A['leg2_' + s]);
    }
    this.pos = pos;
    for (const m of this.morphs) { const d = m.morphTargetDictionary, f = m.morphTargetInfluences; for (const k of ['geluk', 'teleur', 'schrik', 'mond']) if (k in d) f[d[k]] = p[k]; if ('knipper' in d) f[d.knipper] = blink * (1 - .45 * p.geluk); }
    return this;
  }
}

// Het café: decor, licht en camera
import * as THREE from 'three';
import {RoomEnvironment} from '../lib/RoomEnvironment.js';
import {tex} from './actors.js';
export const GX = {2: -4.86, 3: -1.62, 4: 1.62, 1: 4.86};
export class Stage {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'});
    r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = .92; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    const s = this.s = new THREE.Scene(); s.background = new THREE.Color('#1a0f09'); s.fog = new THREE.Fog('#1a0f09', 16, 38);
    const pm = new THREE.PMREMGenerator(r); s.environment = pm.fromScene(new RoomEnvironment(), .04).texture; s.environmentIntensity = .38;
    this.cam = new THREE.PerspectiveCamera(28, 1, .1, 120);
    const key = this.key = new THREE.SpotLight('#ffe3c0', 300, 40, .62, .7, 1.7); key.position.set(-4.5, 8, 8.5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0004; key.shadow.normalBias = .03; key.shadow.camera.near = 3; key.shadow.camera.far = 24; key.shadow.radius = 5; s.add(key, key.target);
    const rim = this.rim = new THREE.DirectionalLight('#ffb877', 1.5); rim.position.set(3.5, 5, -3); s.add(rim, rim.target); const fill = new THREE.DirectionalLight('#a9c4ff', .45); fill.position.set(5, 3, 7); s.add(fill);
    this.set = new THREE.Group(); s.add(this.set); this.build(); this.dyn = new THREE.Group(); s.add(this.dyn); this.size();
  }
  build() {
    const g = this.set, wood = (c, rx, ry, rough = .45, cc = .25) => new THREE.MeshPhysicalMaterial({color: c, map: tex('hout', true, rx, ry), normalMap: tex('hout_n', false, rx, ry), normalScale: new THREE.Vector2(.5, .5), roughness: rough, clearcoat: cc, clearcoatRoughness: .25});
    // vloer: planken in de lengte
    const pl = new THREE.BoxGeometry(.88, .1, 24), uv = pl.attributes.uv; const n = 34, fl = new THREE.InstancedMesh(pl, wood('#ffffff', 1, 1, .34, .4), n), m = new THREE.Matrix4(), col = new THREE.Color();
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * 5, uv.getX(i) * .55);
    for (let i = 0; i < n; i++) { m.makeTranslation((i - n / 2 + .5) * .895, -.05, 1); fl.setMatrixAt(i, m); fl.setColorAt(i, col.setScalar(.62 + .30 * ((i * 7919) % 13) / 13)); } fl.receiveShadow = true; g.add(fl);
    // balk met vier poortjes
    const W = 6.6, H = 4.45, sh = new THREE.Shape(); sh.moveTo(-W, 0);
    for (const x of Object.values(GX).sort((a, b) => a - b)) { const w = 1.36, t = 3.35, r = .62; sh.lineTo(x - w, 0); sh.lineTo(x - w, t - r); sh.quadraticCurveTo(x - w, t, x - w + r, t); sh.lineTo(x + w - r, t); sh.quadraticCurveTo(x + w, t, x + w, t - r); sh.lineTo(x + w, 0); }
    sh.lineTo(W, 0); sh.lineTo(W, H); sh.lineTo(-W, H); sh.closePath();
    const bg = new THREE.ExtrudeGeometry(sh, {depth: .5, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 5, curveSegments: 16}), bm = wood('#e6cdb2', .16, .30, .42, .35); const beam = this.beam = new THREE.Mesh(bg, bm); beam.position.set(0, 0, -1.95); beam.castShadow = beam.receiveShadow = true; g.add(beam);
    const wg = new THREE.BoxGeometry(.74, 6, .12), wu = wg.attributes.uv; for (let i = 0; i < wu.count; i++) wu.setXY(i, wu.getY(i) * 1.3, wu.getX(i) * .5);
    const wl = new THREE.InstancedMesh(wg, wood('#8a6a55', 1, 1, .6, .1), 40); for (let i = 0; i < 40; i++) { m.makeTranslation((i - 20) * .755, 3, -5); wl.setMatrixAt(i, m); wl.setColorAt(i, col.setScalar(.7 + .3 * ((i * 31) % 7) / 7)); } wl.receiveShadow = true; g.add(wl);
    for (const x of [-7.0, 7.0]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(.4, 3.4, 22), wood('#e8cfb4', 3, .5)); rail.position.set(x, 1.7, 3); rail.castShadow = rail.receiveShadow = true; g.add(rail); }
    // messing cijfers
    const brass = this.brass = new THREE.MeshPhysicalMaterial({color: '#f0b84a', metalness: .85, roughness: .3, emissive: '#6b4310', emissiveIntensity: .35});
    for (const [k, x] of Object.entries(GX)) { const o = new THREE.Mesh(numeral(+k), brass); o.position.set(x, 3.60, -1.42); o.castShadow = true; g.add(o); }
    // slinger in poort 1
    const fc = ['#a83226', '#e2ad3b', '#2f6f5e', '#e8dfc9', '#2e5676']; const sag = t => new THREE.Vector3(GX[1] - 1.34 + 2.68 * t, 3.06 - 1.5 * t * (1 - t), -1.62);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0, .2, .4, .6, .8, 1].map(sag)), 40, .011, 6), new THREE.MeshStandardMaterial({color: '#c9b48a'})));
    for (let i = 0; i < 11; i++) { const a = sag((i + .12) / 11), b = sag((i + .88) / 11), f = new THREE.BufferGeometry().setFromPoints([a, b, a.clone().add(b).multiplyScalar(.5).add(new THREE.Vector3(0, -.27, .03))]); f.computeVertexNormals(); g.add(new THREE.Mesh(f, new THREE.MeshStandardMaterial({color: fc[i % 5], side: 2, roughness: .9}))); }
    // hanglampen
    const shade = new THREE.MeshPhysicalMaterial({color: '#1f4a3a', roughness: .3, clearcoat: 1, side: 2}), bulb = new THREE.MeshBasicMaterial({color: new THREE.Color(3.2, 2.2, 1.2)});
    for (const x of Object.values(GX)) { const L = new THREE.Group(), c = new THREE.Mesh(new THREE.LatheGeometry([[.05, .42], [.10, .40], [.13, .30], [.42, .06], [.46, 0]].map(p => new THREE.Vector2(...p)), 40), shade), b = new THREE.Mesh(new THREE.SphereGeometry(.11, 20, 14), bulb), w = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, 3, 6), shade); b.position.y = .06; w.position.y = 1.9; L.add(c, b, w); L.position.set(x, 3.75, -3.3); g.add(L); const p = new THREE.PointLight('#ffb566', 9, 7, 1.7); p.position.set(x, 3.35, -3.2); g.add(p); }
  }
  size() { const c = this.r.domElement, w = c.clientWidth || innerWidth, h = c.clientHeight || innerHeight; if (this.w !== w || this.h !== h) { this.w = w; this.h = h; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); } }
  /** kader: midden (x,y,z), minimale breedte en hoogte in beeld, camerahoek */
  frame({x = 0, y = 1.5, z = 0, w = 4, h = 3.6, yaw = 0, pitch = .05, roll = 0, shift = 0}) {
    const t = Math.tan(this.cam.fov * Math.PI / 360), d = Math.max(h / 2 / t, w / 2 / (t * this.cam.aspect)), vis = 2 * d * t; const cy = y + shift * Math.max(0, vis - h);
    this.cam.position.set(x + Math.sin(yaw) * Math.cos(pitch) * d, cy + Math.sin(pitch) * d, z + Math.cos(yaw) * Math.cos(pitch) * d); this.cam.up.set(Math.sin(roll), Math.cos(roll), 0); this.cam.lookAt(x, cy, z);
    this.key.position.set(x - 4.2, 6 + y, z + 8.2); this.key.target.position.set(x, y * .7, z - .3); this.rim.position.set(x + 3.5, y + 4, z - 3.5); this.rim.target.position.set(x, y, z);
    this.s.fog.near = d + 6; this.s.fog.far = d + 26;
  }
  clear() { this.dyn.clear(); this.set.visible = true; this.set.position.set(0, 0, 0); this.set.rotation.set(0, 0, 0); this.s.background.set('#1a0f09'); this.s.fog.color.set('#1a0f09'); this.key.intensity = 300; this.s.environmentIntensity = .38; }
  /** schuift het beeld omhoog als het scorepaneel in beeld komt */
  til(px) { if (px > .5) this.cam.setViewOffset(this.w, this.h, 0, px, this.w, this.h); else if (this.cam.view) this.cam.clearViewOffset(); }
  render() { this.size(); this.r.render(this.s, this.cam); }
}
/** eigen getekende cijfers als 3D-vorm */
export function numeral(n, s = .56, depth = .07) {
  const S = {1: [[[.16, 0], [.62, 0], [.62, .13], [.5, .13], [.5, 1], [.36, 1], [.12, .86], [.12, .72], [.31, .79], [.31, .13], [.16, .13]]],
    4: [[[.40, 0], [.60, 0], [.60, .22], [.73, .22], [.73, .38], [.60, .38], [.60, 1], [.38, 1], [.02, .36], [.02, .22], [.40, .22]], [[.40, .38], [.21, .38], [.40, .72]]]};
  let sh; if (S[n]) { const v = a => a.map(p => new THREE.Vector2(...p)); sh = new THREE.Shape(v(S[n][0])); if (S[n][1]) sh.holes.push(new THREE.Path(v(S[n][1]))); }
  else {
    const c = n === 2 ? [[.06, .72], [.10, .96], [.36, 1.02], [.64, .92], [.62, .64], [.40, .40], [.10, .08], [.12, .08], [.40, .08], [.70, .08]] : [[.08, .86], [.24, 1.0], [.52, .98], [.62, .78], [.50, .57], [.30, .54], [.52, .50], [.68, .32], [.56, .06], [.28, .0], [.05, .14]];
    const cu = new THREE.CatmullRomCurve3(c.map(p => new THREE.Vector3(p[0], p[1] * .88 + .06, 0)), false, 'centripetal'); const w = .105, L = [], R = []; const N = 70;
    for (let i = 0; i <= N; i++) { const p = cu.getPoint(i / N), t = cu.getTangent(i / N); L.push(new THREE.Vector2(p.x - t.y * w, p.y + t.x * w)); R.unshift(new THREE.Vector2(p.x + t.y * w, p.y - t.x * w)); } sh = new THREE.Shape([...L, ...R]);
  }
  const g = new THREE.ExtrudeGeometry(sh, {depth, bevelEnabled: true, bevelSize: .022, bevelThickness: .025, bevelSegments: 3, curveSegments: 10}); g.translate(-.37, 0, 0); g.scale(s, s, 1); return g;
}

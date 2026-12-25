// Het café: decor, licht en camera
import * as THREE from 'three';
import {RoomEnvironment} from '../lib/RoomEnvironment.js';
import {tex} from './actors.js';
import {Lens} from './lens.js';
export const GX = {2: -4.86, 3: -1.62, 4: 1.62, 1: 4.86};
// kwaliteit: 0 alles aan, 1 zonder vloerspiegeling, 2 en 3 minder beeldpunten. Een dag onthouden per apparaat
const PUNTEN = [2.2e6, 1.4e6, .95e6, .6e6], NK = 'sjoelcafe.niveau2';
const niveauUit = () => { try { const [n, op] = JSON.parse(localStorage[NK]); return Date.now() - op < 864e5 ? Math.min(3, n) : 0; } catch { return 0; } };
const even = () => new Promise(r => { let k = 0; const f = () => { if (!k++) r(); }; requestAnimationFrame(f); setTimeout(f, 60); });
/** lichtbron in een rekwisiet. Een vast aantal echte lampen neemt hem over, zodat er nooit een lamp bij komt of afgaat */
export class Stage {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({canvas, antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance'});
    r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = .92; r.setClearColor(0, 0); this.lens = new Lens(r); this.schok = 0; this.stoot = 0; this.niveau = niveauUit(); this.nr = 0; this.nieuw = true; this.glans = .42; this.fx = 0; this.regie = null; this.glas = () => []; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = false;
    const s = this.s = new THREE.Scene(); s.background = new THREE.Color('#1a0f09'); s.fog = new THREE.Fog('#1a0f09', 16, 38);
    const pm = new THREE.PMREMGenerator(r); s.environment = pm.fromScene(new RoomEnvironment(), .04).texture; s.environmentIntensity = .38;
    this.cam = new THREE.PerspectiveCamera(28, 1, .1, 120);
    const key = this.key = new THREE.SpotLight('#ffe3c0', 300, 40, .62, .7, 1.7); key.position.set(-4.5, 8, 8.5); key.castShadow = true; key.shadow.mapSize.set(1536, 1536); key.shadow.bias = -.0004; key.shadow.normalBias = .03; key.shadow.camera.near = 3; key.shadow.camera.far = 24; key.shadow.radius = 5; s.add(key, key.target);
    const rim = this.rim = new THREE.DirectionalLight('#ffb877', 1.5); rim.position.set(3.5, 5, -3); s.add(rim, rim.target); const fill = this.fill = new THREE.DirectionalLight('#a9c4ff', .45); fill.position.set(5, 3, 7); s.add(fill);
    this.set = new THREE.Group(); s.add(this.set); this.lampen = []; this.kegels = []; this.build(); this.dyn = new THREE.Group(); s.add(this.dyn); this.gloeiers = []; this.pool = [0].map(() => { const l = new THREE.PointLight('#fff', 0, 9, 1.6); s.add(l); return l; }); this.show(0, 0); this.size();
  }
  build() {
    const g = this.set, wood = (c, rx, ry, rough = .45, cc = .25) => new THREE.MeshPhysicalMaterial({color: c, map: tex('hout', true, rx, ry), normalMap: tex('hout_n', false, rx, ry), normalScale: new THREE.Vector2(.5, .5), roughness: rough, clearcoat: cc, clearcoatRoughness: .25});
    // vloer: planken in de lengte
    const pl = new THREE.BoxGeometry(.88, .1, 24), uv = pl.attributes.uv; const n = 34, fl = new THREE.InstancedMesh(pl, wood('#ffffff', 1, 1, .34, .4), n), m = new THREE.Matrix4(), col = new THREE.Color();
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * 5, uv.getX(i) * .55);
    for (let i = 0; i < n; i++) { m.makeTranslation((i - n / 2 + .5) * .895, -.05, 1); fl.setMatrixAt(i, m); fl.setColorAt(i, col.setScalar(.62 + .30 * ((i * 7919) % 13) / 13)); } fl.receiveShadow = true; g.add(fl); this.vloer = fl; this.spU = {sp: {value: null}, sres: {value: new THREE.Vector2(1, 1)}, sk: {value: .0}}; fl.material.onBeforeCompile = q => { Object.assign(q.uniforms, this.spU); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D sp;uniform vec2 sres;uniform float sk;').replace('#include <opaque_fragment>', `vec2 su=gl_FragCoord.xy/sres;su.y=1.-su.y;su+=(normal.xz-vec2(0.,normal.z))*0.+vec2(normal.x,0.)*.035;vec3 sv=normalize(vViewPosition);float fr=pow(1.-clamp(abs(dot(sv,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz))),0.,1.),2.6);vec3 sc=(textureLod(sp,su,1.4).rgb+textureLod(sp,su+vec2(.004,.002),2.).rgb+textureLod(sp,su-vec2(.004,.003),2.4).rgb)/3.;outgoingLight+=min(sc,vec3(4.))*sk*(.10+.90*fr);if(any(isnan(outgoingLight))||any(isinf(outgoingLight))||dot(outgoingLight,vec3(1.))>90.)outgoingLight=vec3(.12,.06,.03);\n#include <opaque_fragment>`); };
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
    for (const x of Object.values(GX)) { const L = new THREE.Group(), c = new THREE.Mesh(new THREE.LatheGeometry([[.05, .42], [.10, .40], [.13, .30], [.42, .06], [.46, 0]].map(p => new THREE.Vector2(...p)), 40), shade), b = new THREE.Mesh(new THREE.SphereGeometry(.11, 20, 14), bulb), w = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, 3, 6), shade); b.position.y = .06; w.position.y = 1.9; L.add(c, b, w); L.position.set(x, 3.75, -3.3); g.add(L); if (this.lampen.length < 2) { const p = new THREE.PointLight('#ffb566', 9, 7, 1.7); p.position.set(x, 3.35, -3.2); this.s.add(p); this.lampen.push(p); }
      const kg = new THREE.Mesh(new THREE.CylinderGeometry(.38, 1.35, 3.6, 40, 1, true), new THREE.ShaderMaterial({transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, uniforms: {a: {value: .16}}, vertexShader: 'varying vec2 u;varying vec3 n,v;void main(){u=uv;n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform float a;varying vec2 u;varying vec3 n,v;void main(){float f=pow(abs(dot(n,v)),2.2);gl_FragColor=vec4(vec3(1.,.72,.40)*a*f*u.y*u.y,1.);}'})); kg.position.set(x, 1.95, -3.3); g.add(kg); this.kegels.push(kg); }
    // stofjes in het lamplicht
    const N = 260, sp = new Float32Array(N * 3); for (let i = 0; i < N; i++) sp.set([(Math.sin(i * 12.9) * 43758.5 % 1) * 7, Math.abs(Math.sin(i * 78.2) * 43758.5 % 1) * 3.6, (Math.sin(i * 39.4) * 24634.6 % 1) * 2.6 - .6], i * 3);
    const c2 = document.createElement('canvas'); c2.width = c2.height = 32; const x2 = c2.getContext('2d'), gr = x2.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#fff0'); x2.fillStyle = gr; x2.fillRect(0, 0, 32, 32);
    this.stof = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(sp, 3)), new THREE.PointsMaterial({map: new THREE.CanvasTexture(c2), size: .035, color: '#ffd9a0', transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending})); this.stof.userData.b = sp.slice(); g.add(this.stof);
  }
  size() { const c = this.r.domElement, w = c.clientWidth || innerWidth, h = c.clientHeight || innerHeight; if (this.w !== w || this.h !== h) { this.w = w; this.h = h; this.r.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(PUNTEN[this.niveau] / (w * h)))); this.r.setSize(w, h, false); const dp = this.r.getPixelRatio(); this.lens.maat(Math.floor(w * dp), Math.floor(h * dp), dp, this.niveau < 2 ? 4 : 2); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); } }
  /** kader: midden (x,y,z), minimale breedte en hoogte in beeld, camerahoek */
  frame(f) {
    let {x = 0, y = 1.5, z = 0, w = 4, h = 3.6, yaw = 0, pitch = .05, roll = 0, shift = 0, focus = null, diepte = null} = this.regie ? this.regie({...f}) : f; const T = performance.now() / 1000;
    const k = this.schok, zoom = 1 - this.stoot * .07; w *= zoom; h *= zoom; x += Math.sin(T * 71) * .05 * k + Math.sin(T * .61) * .012; y += Math.sin(T * 83 + 1) * .06 * k + Math.sin(T * .47 + 2) * .010; roll += Math.sin(T * 67) * .012 * k + Math.sin(T * .39) * .0022;
    this.fx = x; const t = Math.tan(this.cam.fov * Math.PI / 360), d = Math.max(h / 2 / t, w / 2 / (t * this.cam.aspect)), vis = 2 * d * t; const cy = y + shift * Math.max(0, vis - h);
    this.cam.position.set(x + Math.sin(yaw) * Math.cos(pitch) * d, cy + Math.sin(pitch) * d, z + Math.cos(yaw) * Math.cos(pitch) * d); this.cam.up.set(Math.sin(roll), Math.cos(roll), 0); this.cam.lookAt(x, cy, z);
    this.key.position.set(x - 4.2, 6 + y, z + 8.2); this.key.target.position.set(x, y * .7, z - .3); this.rim.position.set(x + 3.5, y + 4, z - 3.5); this.rim.target.position.set(x, y, z);
    this.s.fog.near = d + 6; this.s.fog.far = d + 26; this.lens.u.scherp.value = focus ?? d; this.lens.u.diepte.value = diepte ?? Math.max(1.1, d * .20);
  }
  /** een stap minder zwaar, bewaard voor de volgende keer */
  zakken() { if (this.niveau >= 3) return false; this.niveau++; this.w = 0; this.nieuw = true; try { localStorage[NK] = JSON.stringify([this.niveau, Date.now()]); } catch {} return true; }
  /** alles klaarzetten voordat het te zien is: materialen, vormen, texturen en de juiste kwaliteit */
  async warm(A, meten = true) {
    const r = this.r; this.size(); this.verzamel(); this.verdeel(); r.setRenderTarget(this.lens.rt); const klaar = r.compileAsync(this.s, this.cam); r.setRenderTarget(null); await Promise.race([klaar, new Promise(q => setTimeout(q, 9000))]); await even();
    const terug = []; this.s.traverse(o => { if (!o.isLight) { terug.push([o, o.visible, o.frustumCulled]); } }); const T = new Set(); for (const [o] of terug) for (const m of [o.material].flat()) if (m) { for (const k in m) if (m[k]?.isTexture) T.add(m[k]); } let n = 0; for (const t of T) { if (t.image) r.initTexture(t); if (++n % 4 === 0) await even(); }
    for (const [o] of terug) { o.visible = true; o.frustumCulled = false; } r.shadowMap.needsUpdate = true; this.nieuw = true; try { this.spiegel(true); this.lens.beeldje(this.s, this.cam); } finally { for (const [o, v, f] of terug) { o.visible = v; o.frustumCulled = f; } } await even();
    if (meten && !this.gemeten) { const gl = r.getContext(), px = new Uint8Array(4), u = this.lens.u.open, meet = () => { const o = u.value; u.value = 1; A.teken(.4); this.nieuw = true; A.teken(.45); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const t = performance.now(); for (let i = 0; i < 8; i++) A.teken(.5 + i * .03); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const d = (performance.now() - t) / 8; u.value = o; A.teken(0); return d; }; for (let i = 0; i < 4; i++) { const d = meet(); await even(); if (d < 13 || !this.zakken()) break; } this.gemeten = true; }
  }
  verzamel() { this.gloeiers = []; this.dyn.traverse(o => { if (o.gloeier) this.gloeiers.push(o); }); }
  /** de echte lampen naar de felste bronnen van dit moment */
  verdeel() {
    // alle gloeiers samen in een lamp, op het zwaartepunt van het licht
    const l = this.pool[0]; let som = 0, q = null; const p = this._p ??= new THREE.Vector3(); this._c ??= new THREE.Vector3(); this._c.set(0, 0, 0); for (const g of this.gloeiers) { if (g.intensity <= 0) continue; let zicht = true; for (let o = g; o; o = o.parent) if (!o.visible) { zicht = false; break; } if (!zicht) continue; this._c.addScaledVector(p.setFromMatrixPosition(g.matrixWorld), g.intensity); som += g.intensity; if (!q || g.intensity > q.intensity) q = g; }
    if (q) { l.position.copy(this._c).divideScalar(som); l.color.copy(q.color); l.intensity = som; l.distance = q.distance; l.decay = q.decay; } else l.intensity = 0;
    // twee hanglampen lopen mee met het kader en wisselen op het moment dat ze uit zijn
    const X = this._x ??= Object.values(GX).map(x => [0, x]); for (const e of X) e[0] = Math.abs(e[1] - this.fx) / 3.24; X.sort((a, b) => a[0] - b[0]); this.lampen.forEach((e, i) => { e.position.x = X[i][1]; e.intensity = this.set.visible ? this.lampkracht * 1.15 * Math.max(0, Math.min(1, (1 - X[i][0]) * 2)) : 0; });
  }
  clear() {
    this.dyn.children.forEach(c => { if (c.userData.acteur) return; c.traverse(o => { if (o.userData.acteur) return; o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); for (const m of [o.material].flat()) if (m?.map?.isCanvasTexture) m.map.dispose(); }); }); this.gloeiers = []; this.nieuw = true;
    this.dyn.clear(); this.set.visible = true; this.set.position.set(0, 0, 0); this.set.rotation.set(0, 0, 0); this.regie = null; this.schok = this.stoot = 0; this.licht({}); this.show(0, 0);
  }
  /** lichtstand per scène */
  licht({key = '#ffe3c0', sterkte = 265, rand = '#ffb877', randsterkte = 1.9, vul = '#a9c4ff', vulsterkte = .45, omgeving = .36, lucht = '#1a0f09', glans = .42, lampen = 1, straal = 1, warm = [1, 1, 1], wazig = 1, vig = .55} = {}) {
    this.glans = glans; this.key.color.set(key); this.key.intensity = sterkte; this.rim.color.set(rand); this.rim.intensity = randsterkte; this.fill.color.set(vul); this.fill.intensity = vulsterkte; this.s.environmentIntensity = omgeving; this.s.background.set(lucht); this.s.fog.color.set(lucht);
    this.lampkracht = 11 * lampen; this.kegels.forEach(k => k.material.uniforms.a.value = .16 * straal * lampen); this.stof.material.opacity = .5 * straal; const u = this.lens.u; u.warm.value.set(...warm); u.wazig.value = wazig; u.vig.value = vig;
  }
  /** schuift het beeld omhoog als het scorepaneel in beeld komt */
  til(px, py = 0) { if (Math.abs(px) + Math.abs(py) > .5) this.cam.setViewOffset(this.w, this.h, py, px, this.w, this.h); else if (this.cam.view) this.cam.clearViewOffset(); }
  /** tweede camera onder de vloer, op halve scherpte */
  spiegel(aan) {
    this.spU.sk.value = aan ? this.glans : 0; if (!aan) return; const r = this.r, w = Math.max(64, this.lens.rt.width / 3 | 0), h = Math.max(64, this.lens.rt.height / 3 | 0); if (!this.srt || this.srt.width !== w || this.srt.height !== h) { this.srt?.dispose(); this.srt = new THREE.WebGLRenderTarget(w, h, {type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter}); }
    const c = this.cam, m = this.mc ??= new THREE.PerspectiveCamera(), F = this.mF ??= new THREE.Matrix4().makeScale(1, -1, 1); c.updateMatrixWorld(); m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; m.matrixWorld.copy(F).multiply(c.matrixWorld).multiply(F); m.matrixWorldInverse.copy(F).multiply(c.matrixWorldInverse).multiply(F); m.projectionMatrix.copy(c.projectionMatrix); m.projectionMatrix.elements[9] *= -1; m.projectionMatrixInverse.copy(m.projectionMatrix).invert(); m.near = c.near; m.far = c.far;
    const v = this.vloer.visible; this.vloer.visible = false; r.setRenderTarget(this.srt); r.clear(); r.render(this.s, m); r.setRenderTarget(null); this.vloer.visible = v; this.spU.sp.value = this.srt.texture; this.spU.sres.value.set(this.lens.rt.width, this.lens.rt.height);
  }
  /** showlicht: bewegende bundels boven de poortjes */
  show(t, k = 0, kl = ['#ff3d7f', '#ffb03d', '#3db8ff']) {
    if (!this.bundels) { this.bundels = [...Array(10)].map((_, i) => { const g = new THREE.CylinderGeometry(.05, .95, 9, 28, 1, true); g.translate(0, -4.5, 0); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, uniforms: {c: {value: new THREE.Color()}, a: {value: 0}}, vertexShader: 'varying vec2 u;varying vec3 n,v;void main(){u=uv;n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform vec3 c;uniform float a;varying vec2 u;varying vec3 n,v;void main(){float f=pow(abs(dot(n,v)),1.8);float d=clamp(u.y,0.,1.);gl_FragColor=vec4(c*a*f*(d*d*1.4+.05)+vec3(1.)*a*f*pow(d,9.)*2.,1.);}'})); this.s.add(m); return m; }); this.zoek = [0].map(i => { const l = new THREE.SpotLight('#fff', 0, 22, .30, .8, 1.4); l.position.set(i ? 5 : -5, 6.8, 1.1); this.s.add(l, l.target); return l; }); }
    this.bundels.forEach((b, i) => { b.visible = k > .01; if (!b.visible) return; const s = i % 2 ? 1 : -1; b.position.set((i - 4.5) * 1.55, 5.4, -1.2 - (i % 3) * .35); b.rotation.set(-.42 + Math.sin(t * 1.3 + i * .9) * .34, 0, s * .22 + Math.sin(t * 1.05 + i * 1.7) * .52); b.material.uniforms.c.value.set(kl[i % kl.length]); b.material.uniforms.a.value = k * (.20 + .10 * Math.sin(t * 6.6 + i * 2.1)); });
    this.zoek.forEach((l, i) => { l.intensity = 70 * k; l.color.set(kl[i % kl.length]).lerp(this.wit ??= new THREE.Color('#fff1dc'), .55); l.target.position.set(this.fx + Math.sin(t * 1.4 + i * 3) * 2.6, .6, .2 + Math.cos(t * 1.1 + i) * .6); l.position.x = this.fx + (i ? 5 : -5); });
  }
  /** randkleuren van het laatste beeld, voor de balken van Safari */
  randen() { const c = this._rc ??= Object.assign(document.createElement('canvas'), {width: 1, height: 2}).getContext('2d', {willReadFrequently: true}), d = this.r.domElement, k = Math.max(2, d.height * .012 | 0); c.drawImage(d, 0, 0, d.width, k, 0, 0, 1, 1); c.drawImage(d, 0, d.height - k, d.width, k, 0, 1, 1, 1); const p = c.getImageData(0, 0, 1, 2).data; return [`rgb(${p[0]},${p[1]},${p[2]})`, `rgb(${p[4]},${p[5]},${p[6]})`]; }
  render(alleen = false) {
    this.size(); if (!alleen) { const T = performance.now() / 1000, p = this.stof.geometry.attributes.position, b = this.stof.userData.b; for (let i = 0; i < p.count; i++) p.setXY(i, b[i * 3] + Math.sin(T * .21 + i) * .16, (b[i * 3 + 1] + T * (.02 + (i % 7) * .004)) % 3.6); p.needsUpdate = true; }
    if (!alleen) { // de wazige spiegeling hoeft maar om het andere beeldje, behalve bij een nieuwe camerastand
      const om = this.nr++ % 2, n = this.nieuw; this.nieuw = false; this.verdeel(); const sp = this.niveau < 1 && this.set.visible; if (!sp) this.spU.sk.value = 0; else if (n || om) this.spiegel(true); this.r.shadowMap.needsUpdate = true; } this.lens.glas(this.glas(), this.h); this.lens.teken(this.s, this.cam, alleen);
  }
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

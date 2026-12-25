// Maakt haar en bont lichter: elk haartje houdt zijn vorm met minder ringen en een echte punt.
// npm i @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer; node haar-licht.mjs in.glb uit.glb
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS, EXTMeshoptCompression} from '@gltf-transform/extensions';
import {compactPrimitive} from '@gltf-transform/functions';
import {MeshoptDecoder, MeshoptEncoder} from 'meshoptimizer';
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const [, , IN, UIT] = process.argv, io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder}), d = await io.read(IN);
const KEUS = {4: [0, 2, 3], 5: [0, 2, 4], 6: [0, 2, 3, 5], 7: [0, 2, 4, 6], 9: [0, 2, 4, 6, 8]}; let voor = 0, na = 0, vast = 0;
for (const m of d.getRoot().listMeshes()) for (const p of m.listPrimitives()) {
  if (!/haar|bont/.test(p.getMaterial()?.getName())) continue; const acc = p.getIndices(), a = acc.getArray(), P = p.getAttribute('POSITION'), n = P.getCount(), u = Int32Array.from({length: n}, (_, i) => i), f = x => { while (u[x] !== x) x = u[x] = u[u[x]]; return x; }, pos = i => P.getElement(i, []);
  for (let i = 0; i < a.length; i += 3) { u[f(a[i])] = f(a[i + 1]); u[f(a[i + 1])] = f(a[i + 2]); } const E = new Map(); for (let i = 0; i < a.length; i += 3) { const r = f(a[i]); (E.get(r) || E.set(r, []).get(r)).push([a[i], a[i + 1], a[i + 2]]); }
  const uit = [];
  for (const T of E.values()) {
    voor += T.length; const nb = {}, ek = {}; for (const t of T) for (let k = 0; k < 3; k++) { const x = t[k], y = t[(k + 1) % 3]; (nb[x] ??= new Set()).add(y); (nb[y] ??= new Set()).add(x); const s = x < y ? x + '_' + y : y + '_' + x; ek[s] = (ek[s] || 0) + 1; }
    const rand = Object.keys(ek).filter(s => ek[s] === 1).map(s => s.split('_').map(Number)), R = T.length / 6 + 1; let ok = rand.length === 6 && KEUS[R]; const ring = [];
    if (ok) { // de dikste open ring is de wortel
      const L = [], v = new Set(rand.flat()); while (v.size) { const g = [v.values().next().value]; for (let i = 0; i < g.length; i++) { v.delete(g[i]); for (const [x, y] of rand) { if (x === g[i] && !g.includes(y)) g.push(y); if (y === g[i] && !g.includes(x)) g.push(x); } } L.push(g); }
      const om = g => g.reduce((s, x, i) => s + Math.hypot(...pos(x).map((q, k) => q - pos(g[(i + 1) % g.length])[k])), 0); L.sort((x, y) => om(y) - om(x)); const D = new Map(L[0].map(x => [x, 0])), q = [...L[0]]; for (let i = 0; i < q.length; i++) for (const y of nb[q[i]]) if (!D.has(y)) { D.set(y, D.get(q[i]) + 1); q.push(y); } for (const [x, k] of D) (ring[k] ??= []).push(x); ok = L.length === 2 && ring.length === R && ring.every(g => g.length === 3); }
    if (!ok) { vast++; uit.push(...T.flat()); na += T.length; continue; }
    // omloopzin uit de eerste driehoek met een ringzijde
    const mid = g => [0, 1, 2].map(k => (pos(g[0])[k] + pos(g[1])[k] + pos(g[2])[k]) / 3); let zin = 0; for (const t of T) for (let k = 0; k < 3 && !zin; k++) { const i = ring[0].indexOf(t[k]), j = ring[0].indexOf(t[(k + 1) % 3]); if (i >= 0 && j >= 0) zin = (j - i + 3) % 3 === 1 ? 1 : -1; } if (zin < 0) ring[0].reverse();
    for (let k = 1; k < R; k++) { const A = ring[k - 1], B = ring[k], ca = mid(A), cb = mid(B); let best = 1e9, keus; for (const Q of [[0, 1, 2], [1, 2, 0], [2, 0, 1], [0, 2, 1], [2, 1, 0], [1, 0, 2]]) { const s = Q.reduce((s, q, i) => s + (nb[A[i]].has(B[q]) ? 0 : 1) + Math.hypot(...[0, 1, 2].map(c => pos(A[i])[c] - ca[c] - pos(B[q])[c] + cb[c])), 0); if (s < best) { best = s; keus = Q; } } ring[k] = keus.map(q => B[q]); }
    const K = KEUS[R].map(k => ring[k]), c0 = uit.length; for (let k = 0; k < K.length - 1; k++) { const A = K[k], B = K[k + 1], punt = k === K.length - 2; for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; if (punt) uit.push(A[i], A[j], B[0]); else uit.push(A[i], A[j], B[j], A[i], B[j], B[i]); } } na += (uit.length - c0) / 3;
  }
  const na_ = d.createAccessor().setType('SCALAR').setArray(new Uint32Array(uit)).setBuffer(acc.getBuffer()); p.setIndices(na_); compactPrimitive(p);
}
for (const a of d.getRoot().listAccessors()) if (a.listParents().length <= 1) a.dispose();
d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method: EXTMeshoptCompression.EncoderMethod.QUANTIZE}); await io.write(UIT, d); console.log(UIT, voor, '->', na, 'ongewijzigde stukken', vast);

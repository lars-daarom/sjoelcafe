// Zet een animatie klaar en speelt hem af, inclusief regie
import {Stage} from './stage.js';
import {Actor, clamp, lerp, ease} from './actors.js';
import {SHOWS} from './shows.js';
import {REGIE} from './regie.js';
import * as P from './props.js';
let stage, volg = 0; const cast = {}, wacht = {};
export {REGIE}; export const zetFoto = P.zetFoto;
export const krijgStage = canvas => stage ??= new Stage(canvas);
const acteur = k => wacht[k] ??= Actor.make(k).then(a => cast[k] = a);
export const laad = id => Promise.all(SHOWS[id].cast.map(acteur));
const nu = (v, u) => Array.isArray(v) ? lerp(v[0], v[1], u) : v;
export async function bouw(canvas, id, opt = {}) {
  const st = krijgStage(canvas), R = REGIE[id], ik = ++volg; await laad(id); if (ik !== volg) return null; let shot = -2; st.clear(); st.size(); st.licht(R.licht);
  const a = {}; for (const k of SHOWS[id].cast) { const x = a[k] = cast[k]; x.schaal = 1; x.vt = null; x.strak = R.strak?.includes(k); x.root.scale.setScalar(1); x.root.visible = true; x.root.userData.acteur = true; x.root.rotation.set(0, 0, 0); for (const g of Object.values(x.grip)) g.clear(); st.dyn.add(x.root); }
  const up = SHOWS[id].maak({st, a, add: (...o) => st.dyn.add(...o), ...opt}); for (const k in a) if (a[k].root.parent === null) st.dyn.add(a[k].root);
  const dur = SHOWS[id].dur, acc = (R.accent?.(opt, st) || []).map(([t, x, y, z, s, c, d]) => { const g = P.knal(c); g.position.set(x, y, z); g.scale.setScalar(s); st.dyn.add(g); return {t, d, s, g}; });
  const ft = (R.fontein || []).map(([on, uit, x, z]) => { const g = P.fontein(); g.position.set(typeof x === 'function' ? x(st) : x, 0, z); st.dyn.add(g); return {g, on, uit}; }), kraan = R.kraan ?? 1; st.verzamel();
  return {dur, snd: [...(SHOWS[id].snd || []), ...(R.klank || [])].sort((p, q) => p[0] - q[0]), st, klaar() { return st.warm(this); },
    /** gemiddelde randkleuren van de film, vooraf gemeten */
    randen() { const u = st.lens.u.open, o = u.value, som = [0, 0, 0, 0, 0, 0]; u.value = 1; for (const q of [.2, .5, .8]) { this.teken(dur * q); st.randen().join().match(/\d+/g).forEach((v, i) => som[i] += v / 3); } u.value = o; this.teken(0); const c = i => `rgb(${som.slice(i, i + 3).map(Math.round)})`; return [c(0), c(3)]; },
    /** hoe snel de tijd loopt op dit moment: vertraagt rond het hoogtepunt */
    tempo(t) { let v = 1; for (const [p, q, s] of R.traag || []) v = Math.min(v, lerp(1, s, ease((t - p + .12) / .12) * (1 - ease((t - q) / .18)))); return v; },
    teken(t) {
      const shots = R.shots?.(opt, st) || []; let i = -1; while (i + 1 < shots.length && shots[i + 1][0] <= t) i++;
      if (i !== shot) { shot = i; st.nieuw = true; } const s = shots[i], t1 = shots[i + 1]?.[0] ?? dur, u = s ? clamp((t - s[0]) / (t1 - s[0])) : 0;
      st.regie = s?.[1] ? f => { const q = typeof s[1] === 'function' ? s[1](u, t) : s[1], o = {yaw: 0, pitch: .05}; for (const k in q) o[k] = nu(q[k], u); return o; } : s ? f => ({...f, w: f.w * (1 - .035 * u), h: f.h * (1 - .035 * u)}) : null;
      if (id !== 'thuis' && t < 1.9) { const basis = st.regie, k = kraan * (1 - clamp(t / 1.9)) ** 3; st.regie = f => { const q = basis ? basis(f) : f; return {...q, yaw: (q.yaw || 0) + .46 * k, pitch: (q.pitch ?? .05) + .24 * k, w: q.w * (1 + .5 * k), h: q.h * (1 + .5 * k), y: (q.y ?? 1.5) + .25 * k, roll: (q.roll || 0) - .05 * k}; }; }
      if (R.studio) { const [a0, a1, kl, kr = 1] = R.studio; st.show(t, kr * ease((t - a0) / .5) * (1 - ease((t - a1) / .8)), kl); } for (const q of ft) q.g.update(t, q.on, q.uit);
      let sch = 0, sto = 0; for (const q of acc) { const v = t - q.t; q.g.update(v / q.d, st.cam); if (v >= 0) { const e = Math.exp(-v * 7) * Math.min(1, .25 + q.s * .4); sch += e; sto += e * .8; } }
      if (R.maat && t > R.maat[0] && t < dur) sto += Math.exp(-(((t - R.maat[0]) * R.maat[1]) % 1) * 5) * .22;
      st.schok = Math.min(sch, 1.3); st.stoot = Math.min(sto, 1.2); up(t); st.render();
    }};
}
/** in een rustig moment het café alvast klaarzetten, onzichtbaar */
export async function opwarmen(canvas) { if (volg) return; const A = await bouw(canvas, 'thuis'); if (A) await A.st.warm(A, false); }

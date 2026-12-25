// Speelt één animatie af op het podium
import * as THREE from 'three';
import {Stage} from './stage.js';
import {Actor} from './actors.js';
import {SHOWS} from './shows.js';
let stage; const cast = {}; const wacht = {};
export const krijgStage = canvas => stage ??= new Stage(canvas);
const acteur = k => wacht[k] ??= Actor.make(k).then(a => cast[k] = a);
export const laad = id => Promise.all(SHOWS[id].cast.map(acteur));
export async function bouw(canvas, id, opt = {}) {
  const st = krijgStage(canvas); await laad(id); st.clear(); st.size();
  const a = {}; for (const k of SHOWS[id].cast) { const x = a[k] = cast[k]; x.root.scale.setScalar(1); x.root.visible = true; x.root.rotation.set(0, 0, 0); for (const g of Object.values(x.grip)) g.clear(); st.dyn.add(x.root); }
  const up = SHOWS[id].maak({st, a, add: (...o) => st.dyn.add(...o), ...opt}); for (const k in a) if (a[k].root.parent === null) st.dyn.add(a[k].root);
  return {dur: SHOWS[id].dur, titel: SHOWS[id].titel, snd: SHOWS[id].snd, teken(t) { up(t); st.render(); }, st};
}

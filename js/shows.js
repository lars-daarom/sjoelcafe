// De veertien animaties. Elke animatie is een functie van tijd, dus terugspoelen kan altijd.
import * as THREE from 'three';
import * as P from './props.js';
import {GX} from './stage.js';
import {mix, track, step, ease, clamp, lerp, pulse, back, NEUTRAL} from './actors.js';
const S = Math.sin, C = Math.cos, PI = Math.PI, abs = Math.abs;
const add = (a, b) => { const o = {...a}; for (const k in b) o[k] = Array.isArray(b[k]) ? (a[k] || NEUTRAL[k] || [0, 0, 0]).map((v, i) => v + b[k][i]) : (a[k] || 0) + b[k]; return o; };
const put = (a, x, y, z, ry = 0) => { a.root.position.set(x, y, z); a.root.rotation.set(0, ry, 0); };
const walk = (t, f = 1.5, s = .17) => { const p = t * f * 2 * PI; return {hips: [S(p) * .035, -.03 + abs(C(p)) * .035, 0], hr: [0, S(p) * .08, -S(p) * .04], cr: [.04, -S(p) * .12, S(p) * .03], FL: [0, Math.max(0, C(p)) * .12, S(p) * s], FR: [0, Math.max(0, -C(p)) * .12, -S(p) * s], frL: [-S(p) * .25, 0, 0], frR: [S(p) * .25, 0, 0]}; };
// Henk houdt de gast vast, precies als in zijn portret
const HOLD = {R: [-.49, 1.0, .80], Rp: [-1, -.5, -.3], Rf: [.95, .22, .02], Rpn: [.10, .16, -1]};
const WAVE = t => ({L: [1.08 + S(t * 9) * .06, 1.86, .22], Lf: [.12 + S(t * 9) * .38, 1, .08], Lpn: [0, -.1, 1], Lp: [.8, -1, -.3]});
const WL = 'poseer';
const hug = h => { const g = P.guest(.30, true); g.position.set(.05, .015, .765); g.rotation.set(-.24, 0, -.14); h.grip.chest.add(g); return g; };
const CLAP = (k, y = 1.2) => ({L: [.09 + .50 * (1 - k), y + .10 * (1 - k), .94], R: [-.09 - .50 * (1 - k), y + .02 * (1 - k), .94], Lf: [-.12 + .3 * (1 - k), .85, .5], Rf: [.12 - .3 * (1 - k), .75, .6], cr: [.03 * k, 0, 0], head: [.05 * k, 0, 0], Lpn: [-1, 0, .1], Rpn: [1, 0, .1], Lp: [1, -.6, -.2], Rp: [-1, -.6, -.2]});
const clapK = (t, bpm, off = 0) => { const p = ((t + off) * bpm / 60) % 1; return p < .16 ? 1 - p / .16 * .0 : p < .5 ? 1 - ease((p - .16) / .34) : ease((p - .5) / .5) ** 2; };
const DROOP = {sr: [.10, 0, 0], cr: [.16, 0, 0], nr: [.10, 0, 0], head: [.14, 0, .05], hips: [0, -.03, 0], L: [.80, .72, .18], R: [-.80, .72, .18]};
// thuis: iedereen staat klaar en leeft een beetje
const THUIS = {ko: [-2.45, -.75, .2], co: [-1.5, -1.0, .1], tuba: [2.6, -.55, -.22], trom: [1.62, -1.0, -.1], trompet: [3.55, -1.0, -.3], madame: [.62, -.75, -.05], henk: [-.42, .35, .05]};
const portrait = st => st.cam.aspect < .9;
const night = st => { st.set.visible = false; };

export const SHOWS = {
  thuis: {titel: 'Sjoelcafé', cast: Object.keys(THUIS), dur: 1e6,
    maak({st, a, add: put3}) {
      const g = hug(a.henk);
      return t => {
        for (const k in THUIS) { const [x, z, r] = THUIS[k]; put(a[k], x, 0, z, r); }
        const c = t % 9, w = pulse(c, .6, 3.2, .4), kijk = pulse(c, 4.4, 6.6, .4), wieg = i => ({hips: [S(t * .9 + i) * .025, 0, 0], hr: [0, 0, S(t * .9 + i) * .02]});
        a.henk.pose({...wieg(0), ...mix({L: [.84, .82, .12]}, WAVE(t), w), hips: wieg(0).hips, ...HOLD, geluk: .35 + .45 * w, head: [kijk * .22, lerp(0, -.05, w), .05 * w], eyes: [kijk * .2, 0]}, t); g.face.set(kijk > .5 ? 'blij' : 'gewoon');
        a.ko.pose({...wieg(1), geluk: .6, head: [0, .10 + S(t * .5) * .16, .05]}, t); a.co.pose({...wieg(1.2), geluk: .6, head: [0, .10 + S(t * .5) * .16, .05]}, t);
        a.madame.pose({...wieg(2), geluk: .4, R: [-.5, 1.05, .55], Rf: [.6, .3, .5], Rpn: [0, -1, .2], head: [-.08, S(t * .37) * .3, 0]}, t);
        a.tuba.pose({...wieg(3), geluk: .5, L: [.72, .95, .28], R: [-.72, .95, .28], Lf: [-.7, -.3, -.4], Rf: [.7, -.3, -.4], Lp: [1.4, .1, -.2], Rp: [-1.4, .1, -.2]}, t);
        const q = pulse(c, 5.5, 8.2, .4); a.trom.pose({...wieg(4), geluk: .7, head: [0, -.15 - q * .35, -.05]}, t); a.trompet.pose({...wieg(5), geluk: .6, ...mix({}, {R: [-1.05, 1.8, .25], Rf: [-.2 + S(t * 8) * .3, 1, .1], Rpn: [0, 0, 1], Rp: [-1, -1, -.3]}, q)}, t);
        st.frame(st.cam.aspect < 1 ? {x: .02, y: 1.58, w: 3.75, h: 3.5, pitch: .03, yaw: S(t * .16) * .05} : {x: .45, y: 1.7, w: 7.0, h: 3.9, pitch: .03, yaw: S(t * .16) * .05});
      }; }},
  raket: {titel: 'Het café stijgt op', cast: ['henk', 'madame'], dur: 9, snd: [[.1, 'bel'], [.7, 'bel'], [1.0, 'rommel'], [2.7, 'lancering'], [5.2, 'fanfare']],
    maak({st, a, add: put3}) {
      night(st); const r = P.rocket(); put3(r); const gr = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, .5, 80), P.mats.hout); gr.position.y = -1.75; gr.receiveShadow = true; put3(gr);
      const pf = P.puffs(90), pf2 = P.puffs(40, '#cdb79c'); put3(pf, pf2); const n = 700, sp = new Float32Array(n * 3); for (let i = 0; i < n; i++) sp.set([(S(i * 91.7) * 43758.5 % 1) * 46, (S(i * 17.3) * 24634.6 % 1) * 70 + 30, -18 - abs(S(i * 7.7) * 9999 % 1) * 14], i * 3);
      const twinkel = 0, stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(sp, 3)), new THREE.PointsMaterial({color: '#fff3d6', size: .13, fog: false})); put3(stars);
      const moon = P.maan(); moon.position.set(6.5, 43, -14); put3(moon);
      for (const k of ['henk', 'madame']) { a[k].schaal = .40; r.add(a[k].root); } const g = hug(a.henk); g.face.set('oh'); const c0 = new THREE.Color('#34507f'), c1 = new THREE.Color('#080c1e');
      return t => {
        const up = t < 2.7 ? 0 : 1.15 * (t - 2.7) ** 2 * (t < 5.2 ? 1 : 0) + (t >= 5.2 ? 7.19 + 5.75 * (t - 5.2) + 1.2 * (t - 5.2) ** 2 : 0), sh = pulse(t, .9, 3.6, .8) * .035, fl = t < 1 ? 0 : t < 2.7 ? .25 + .2 * abs(S(t * 13)) : 1.15;
        r.position.set(S(t * 71) * sh, up + abs(S(t * 53)) * sh, 0); r.rotation.z = S(t * 2.1) * .05 * step(t, 3, 5); r.flame(fl, t); pf.gloed('#ff8c42', .9 * clamp(fl) * (1 - step(t, 3.2, 4.4))); pf2.gloed('#ff8c42', .7 * clamp(fl) * (1 - step(t, 3.2, 4.4)));
        pf.position.y = -1.5; pf.update(t, {on: 1, off: 3.6, spread: 5.5, size: .95, life: 1.9, rise: .7}); pf2.position.y = -1.5; pf2.update(t, {on: 2.6, off: 3.9, spread: 7, size: 1.2, life: 2, rise: 1.1});
        const n_ = step(t, 2.8, 5.6); st.s.background.copy(c0).lerp(c1, n_); st.s.fog.color.copy(st.s.background); stars.material.opacity = n_; stars.material.transparent = true;
        put(a.henk, 1.10, 1.12, 1.34, .1); a.henk.pose({...HOLD, ...WAVE(t), geluk: step(t, 3, 4), schrik: pulse(t, .9, 3.2) * .9, head: [0, -.1, .06 + S(t * 9) * .04]}, t);
        put(a.madame, -1.12, 1.02, 1.30, -.1); a.madame.pose({R: [-1.0, 1.95 + S(t * 7) * .06, .25], Rf: [-.1 + S(t * 7) * .3, 1, .1], Rpn: [0, 0, 1], Rp: [-1, -1, -.3], geluk: step(t, 3, 4), mond: .4 * step(t, 3, 4), schrik: pulse(t, .9, 3)}, t);
        const cy = lerp(1.9, up + 1.7, step(t, 2.9, 4.6)); st.frame({y: cy, w: 7.0 - 1.6 * step(t, 5, 7.5), h: 9.2 - 1.6 * step(t, 5, 7.5), pitch: .05 - .12 * step(t, 2, 4), yaw: S(t * .5) * .16, roll: S(t * 43) * sh * .25});
        st.s.fog.near = 60; st.s.fog.far = 200;
      }; }},
  plakboek: {titel: 'Henks plakboek', cast: ['henk'], dur: 7, snd: [[1.7, 'plop'], [3.3, 'klap'], [3.9, 'fanfare']],
    maak({st, a, add: put3, score}) {
      const tb = P.table(1.75, .98); tb.position.set(GX[1], 0, .95); const al = P.album(); al.position.set(GX[1], 1.0, .95); al.rotation.x = .0; const h = a.henk; put3(tb, al); const g = P.guest(.30, true); g.position.set(GX[1] + .80, 1.29, .82); g.rotation.y = -.35; put3(g);
      const ph = new THREE.TextureLoader().load(P.krijgFoto() || 'assets/samen.webp'); ph.colorSpace = THREE.SRGBColorSpace; al.page.map = ph; al.photo.scale.set(1, 1, 1);
      al.score.map = P.textCanvas((c, w, h_) => { c.fillStyle = '#fbf5e6'; c.fillRect(0, 0, w, h_); c.strokeStyle = '#7a2530'; c.lineWidth = 14; c.strokeRect(26, 26, w - 52, h_ - 52); c.fillStyle = '#7a2530'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 ${h_ * .46}px ui-rounded, "SF Pro Rounded", system-ui, sans-serif`; c.fillText(score, w / 2, h_ * .46); c.font = `700 ${h_ * .10}px ui-rounded, system-ui, sans-serif`; c.fillText('RECORD', w / 2, h_ * .80); });
      const cf = P.confetti(200, 4, 5); cf.position.x = GX[1]; put3(cf);
      return t => {
        const k = step(t, 1.5, 3.1), slam = t > 3.1 && t < 3.6 ? S((t - 3.1) / .5 * PI) : 0, hx = lerp(.75, .315, k), hy = lerp(.62, .058, k) + (1 - k) * .1; al.card.position.set(hx, hy + S(k * PI) * .12, lerp(-.1, -.05, k)); al.card.rotation.x = lerp(-1.0, -PI / 2, k);
        put(h, GX[1], 0, .02); const happy = step(t, 3.7, 4.3), hop = happy * abs(S(t * 7)) * .05;
        h.pose(mix({hips: [0, 0, 0], sr: [.10, 0, 0], cr: [.16, 0, 0], head: [.30, 0, 0], eyes: [.25, .1], L: [hx + .08, 1.10 + hy - slam * .02 + (t > 3.1 && t < 3.6 ? S((t - 3.1) / .5 * PI * 2) * .1 : 0), .95], Lf: [-.35, -.3, .85], Lpn: [0, -1, -.3], Lp: [1, -.3, -.6], R: [-.52, 1.08, .86], Rf: [.4, -.2, .85], Rpn: [0, -1, 0], Rp: [-1, -.3, -.6]},
          {hips: [0, hop, 0], L: [.98, 1.92, .2], R: [-.98, 1.92, .2], Lf: [.2, 1, .1], Rf: [-.2, 1, .1], Lpn: [0, 0, 1], Rpn: [0, 0, 1], geluk: 1, mond: .5, head: [-.08, 0, S(t * 5) * .08]}, happy), t);
        g.face.set(t > 3.7 ? 'blij' : 'gewoon'); g.position.y = 1.29 + happy * abs(S(t * 7 + 1)) * .09; cf.update(t - 3.7);
        const z = step(t, .9, 2.0) * (1 - step(t, 3.5, 4.5)); st.frame({x: GX[1], y: lerp(1.75, 1.35, z), z: .5, w: lerp(3.5, 2.2, z), h: lerp(3.6, 2.4, z), pitch: lerp(.12, .55, z)});
      }; }},
  netniet: {titel: 'Net niet!', cast: ['henk'], dur: 7.5, snd: [[.8, 'hoest'], [1.4, 'hoest'], [2.0, 'lancering'], [3.6, 'bonk'], [4.1, 'bonk']],
    maak({st, a, add: put3}) {
      const r = P.rocket(); r.scale.setScalar(.36); r.speel = .10; const pv = new THREE.Group(); pv.add(r); r.position.y = .18; put3(pv); const h = a.henk, g = hug(h), pf = P.puffs(46, '#8d8177'), pf2 = P.puffs(26, '#5c534c'); pf.position.set(-1.05, 0, .4); pf2.position.copy(pf.position); put3(pf, pf2);
      return t => {
        const cough = pulse(t, .75, 1.15, .12) + pulse(t, 1.35, 1.75, .12), up = t < 2 ? 0 : t < 2.9 ? .95 * ease((t - 2) / .9) : t < 3.6 ? .95 * (1 - ((t - 2.9) / .7) ** 2) : 0, fall = t < 3.6 ? 0 : Math.min(1, ((t - 3.6) / .55) ** 2), bn = t > 4.15 && t < 4.6 ? S((t - 4.15) / .45 * PI) * .07 : 0;
        pv.position.set(-1.05 + S(t * 60) * (cough + pulse(t, 1.9, 3)) * .018, up, .4); pv.rotation.z = fall * 1.42 - bn; r.flame(cough * .5 + pulse(t, 1.95, 2.95, .2) * (.8 + .3 * S(t * 40)), t); pf.update(t, {on: .8, off: 3.4, spread: 1.4, size: .30, life: 1.2, rise: .5}); pf2.update(t, {on: 4.05, off: 4.3, spread: 1.7, size: .36, life: 1.6, rise: .6});
        put(h, .72, 0, 0, -.18); const look = [clamp(-up * .35, -.4, 0), -.45, 0], sc = pulse(t, 2.9, 5.0, .25), dust = pulse(t, 5.0, 6.9, .4);
        let p = mix({...HOLD, L: [.84, .82, .1], head: look, eyes: [.05, -.35], geluk: 0}, {...HOLD, L: [.78, 1.95, .3], Lf: [0, 1, .1], Lpn: [0, 0, 1], head: look, eyes: [0, -.3], geluk: 1, hips: [0, abs(S(t * 9)) * .05, 0]}, pulse(t, 2.05, 2.95, .2)); p = mix(p, {...HOLD, L: [.42, 2.02, .56], Lf: [-.5, .8, 0], Lpn: [0, 0, -1], hr: [-.05, 0, 0], sr: [-.08, 0, 0], head: [.12, -.42, 0], eyes: [.15, -.35], schrik: 1}, sc);
        p = mix(p, {...HOLD, L: [.38 + S(t * 16) * .10, 1.28 + S(t * 8) * .1, .80], Lf: [-.8, -.4, .2], Lpn: [0, 0, -1], head: [.28, 0, .06], eyes: [.2, 0], teleur: .7}, dust); h.pose(p, t); g.face.set(sc > .3 ? 'oh' : t > 4.6 ? 'sip' : t > 2 ? 'blij' : 'gewoon');
        st.frame({x: lerp(-.25, -.75, step(t, 3.5, 4.2)), y: 1.5, w: lerp(4.1, 5.0, step(t, 3.5, 4.2)), h: 3.9, yaw: S(t * .4) * .06, roll: (t > 4.12 && t < 4.5 ? S(t * 60) * .008 : 0)});
      }; }},
  krekels: {titel: 'Krekels', cast: ['henk'], dur: 7.5, snd: [[.3, 'krekel'], [1.7, 'krekel'], [3.4, 'krekel'], [5.2, 'krekel']],
    maak({st, a, add: put3}) {
      const h = a.henk, ck = P.clock(), cr = P.cricket(); ck.position.set(GX[1] - .85, 2.72, -4.85); put3(cr, ck); h.grip.hand_L; const w = P.clock(); w.scale.setScalar(.17); w.rotation.set(-PI / 2, 0, 0); w.position.set(.02, .03, .10); h.grip.hand_L.add(w);
      return t => {
        ck.hands[0].rotation.z = -1 - t * .25; ck.hands[1].rotation.z = -t * 3; w.hands[0].rotation.z = -1 - t * .25; w.hands[1].rotation.z = -t * 3; put(h, GX[1], 0, .1);
        const q = {head: [.02, -.55, 0], eyes: [0, -.35], teleur: .15}, wt = {L: [.18, 1.40, .86], Lf: [-.95, .15, .25], Lpn: [0, -.5, -.8], Lp: [1, -.4, .1], head: [.32, .12, .05], eyes: [.25, .05], teleur: .4}, e = {...DROOP, teleur: 1, eyes: [.15, -.2]};
        h.pose(track([[.5, {}], [1.0, q], [2.2, q], [2.8, wt], [3.9, wt], [4.5, {...q, teleur: .5}], [5.4, {...q, teleur: .6}], [6.2, e]], t), t);
        const j = clamp((t - 4.4) / .7), j2 = clamp((t - 5.6) / .6); cr.position.set(GX[1] - 1.25 + j * .6 + j2 * .2, .09 + S(j * PI) * .55 + S(j2 * PI) * .3, 1.25); cr.rotation.y = 1.1; cr.scale.setScalar(1.5 + .04 * S(t * 40) * (t % 1.7 < .8 ? 1 : 0));
        st.frame({x: GX[1] - .15, y: 1.5, w: 3.4 - .3 * step(t, 0, 7), h: 3.9 - .3 * step(t, 0, 7)});
      }; }},
  tafel: {titel: 'Tafel voor één', cast: ['henk'], dur: 9, snd: [[2.9, 'blaas'], [4.9, 'rol'], [6.2, 'pling'], [6.5, 'aww']],
    maak({st, a, add: put3}) {
      const X = GX[1] - .2, tb = P.table(1.7, .98), c = P.candle(), p1 = P.plate(), p2 = P.plate(), b = P.bitterbal(), h = a.henk; tb.position.set(X, 0, 1.0); c.position.set(X + .0, .985, .72); p1.position.set(X - .38, .985, 1.12); p2.position.set(X + .46, .985, 1.12); put3(tb, c, p1, p2, b); const sm = P.puffs(14, '#cfc8c0').dicht(.42).zweeft(); sm.position.set(X, 1.45, .72); put3(sm);
      const chair = P.guest(.30); chair.visible = false; put3(chair);
      return t => {
        put(h, X - .3, 0, .02, .12); c.update(t, 1 - step(t, 2.95, 3.1)); sm.update(t, {on: 3.05, off: 3.5, spread: .12, size: .07, life: 1.5, rise: 1.1});
        const roll = ease(clamp((t - 4.8) / 1.4)), bx = lerp(X + 1.9, X + .46, roll); b.position.set(bx, bx > X + .86 ? .985 + .1 - Math.min(.0, 0) : .985 + .125, 1.12); b.rotation.z = (bx - X) * -10; b.visible = t > 4.7; if (t > 6.2) b.position.y += abs(S((t - 6.2) * 8)) * .06 * Math.exp(-(t - 6.2) * 1.2);
        const HX = {L: [.62, 1.10, .82], R: [-.60, 1.10, .82], Lf: [-.5, -.15, .8], Rf: [.5, -.15, .8], Lpn: [0, -1, 0], Rpn: [0, -1, 0], Lp: [1, -.5, -.4], Rp: [-1, -.5, -.4]}, chin = {...HX, sr: [.10, 0, 0], cr: [.18, 0, 0], head: [.16, .25, .10], eyes: [.15, .3], teleur: 1};
        h.pose(track([[0, {...HX, geluk: .4}], [.9, {...HX, head: [0, .55, 0], eyes: [0, .4]}], [2.3, {...HX, head: [.05, .5, .05], eyes: [.1, .4], teleur: .5}], [3.0, {...HX, head: [.18, .12, 0], eyes: [.2, .1], teleur: .6}], [3.8, chin], [4.9, chin], [5.6, {...HX, head: [.18, .5, 0], eyes: [.2, .4], schrik: .5}], [6.2, {...HX, head: [.25, .35, 0], eyes: [.25, .3], schrik: .4}], [6.9, {...HX, L: [.40, 1.66, .78], R: [-.40, 1.66, .78], Lf: [-.5, .85, 0], Rf: [.5, .85, 0], Lpn: [-.4, 0, -1], Rpn: [.4, 0, -1], geluk: 1, head: [.05, .15, .14], hips: [0, .03, 0]}]], t), t);
        const z = step(t, 5.2, 6.6); st.frame({x: X + .1, y: lerp(1.55, 1.62, z), z: .4, w: lerp(3.3, 2.7, z), h: lerp(3.6, 2.9, z), pitch: lerp(.10, .16, z), yaw: lerp(-.10, .10, step(t, 0, 9))});
      }; }},
  deur: {titel: 'De verkeerde deur', cast: ['henk', 'co'], dur: 7.5, snd: [[1.0, 'klop'], [1.35, 'klop'], [1.7, 'klop'], [3.0, 'bonk'], [3.7, 'gil']],
    maak({st, a, add: put3, leeg = 3}) {
      const X = GX[leeg], d = P.door({2: '#27405e', 3: '#7a2530', 4: '#4b1f52'}[leeg]), bt = P.bathtub(), pf = P.puffs(24, '#d9c7ac'), h = a.henk, co = a.co; const pv = new THREE.Group(); d.hinge.position.x = -1.33; pv.add(d); pv.position.set(X, 0, -1.7); bt.position.set(X + .1, 0, -3.1); pf.position.set(X, 0, -2.4); put3(pv, bt, pf);
      return t => {
        const f = clamp((t - 2.45) / .6) ** 2.2; pv.rotation.x = -f * (PI / 2 - .02); pv.position.y = f * .06; bt.position.z = -3.55; bt.visible = co.root.visible = true; pf.update(t, {on: 3.0, off: 3.2, spread: 1.9, size: .35, life: 1.4, rise: .4}); pv.visible = true;
        const side = 1.12 * (1 - step(t, 2.9, 3.5)); put(h, X - .62 - .25 * step(t, 3, 3.6), 0, -.55, lerp(2.5, 1.2, step(t, 3.6, 4.2)));
        const kn = t > .9 && t < 1.95 ? abs(S((t - .9) * PI / .35)) : 0, K = {R: [-.38, 1.75, .62 + .12 * (1 - kn)], Rf: [.1, .9, .4], Rpn: [0, -.3, 1], curlR: 1.5, Rp: [-1, -.8, -.2]};
        let p = track([[.5, {}], [.85, K], [2.0, K], [2.4, {head: [0, .2, .15], eyes: [0, .3]}], [2.9, {schrik: 1, hips: [0, 0, -.08], sr: [-.12, 0, 0], L: [.95, 1.5, .4], R: [-.95, 1.5, .4], Lf: [.3, .9, .3], Rf: [-.3, .9, .3]}], [3.9, {schrik: 1, head: [0, .5, 0], eyes: [0, .3], L: [.9, 1.3, .4], R: [-.9, 1.3, .4]}], [4.6, {schrik: .3, geluk: .4, head: [.15, -.55, .1], eyes: [.1, -.35], R: [-.28, 2.12, .72], Rf: [.6, .75, -.2], Rpn: [0, 0, -1], L: [.95, 1.2, .3]}]], t); h.pose(p, t);
        put(co, X + .1, -.50, -3.5, 0); const sc = pulse(t, 3.2, 5.4, .2), w = {L: [.95, 1.35, .3], R: [-.55, 1.55 + S(t * 6) * .12, .5], Rf: [.4, .8, .1], Rpn: [.3, 0, -1], geluk: .8, head: [-.1, 0, S(t * 3) * .1]}; co.pose(mix(w, {L: [.12, 1.32, .55], R: [-.12, 1.32, .55], Lf: [-.8, .5, .1], Rf: [.8, .5, .1], Lpn: [0, 0, -1], Rpn: [0, 0, -1], schrik: 1, mond: 1, hips: [0, -.1, 0], head: [0, S(t * 22) * .06, 0]}, sc), t);
        const z = step(t, 2.7, 3.6); st.frame({x: X + z * .05, y: 1.6, z: -1.6 * z, w: lerp(3.5, 3.4, z), h: lerp(4.0, 3.9, z), roll: t > 3.0 && t < 3.35 ? S(t * 70) * .008 : 0});
      }; }},
  vier: {titel: 'Vier op een rij', cast: ['ko', 'tuba', 'madame', 'henk'], dur: 9, snd: [[.6, 'fanfare'], [1.6, 'dans']],
    maak({st, a, add: put3}) {
      const ks = [['ko', 2, '#27405e'], ['tuba', 3, '#7a2530'], ['madame', 4, '#4b1f52'], ['henk', 1, '#1f4a3a']], ds = ks.map(([k, n, c]) => { const d = P.door(c); d.position.set(GX[n], 0, -1.72); put3(d); return d; }), cf = P.confetti(320, 13, 5.5); put3(cf);
      const move = b => { const m = Math.floor(b / 4), f = b - m * 4, nu = pas(b, m % 4); return m > 0 && f < 1.1 ? mix(pas(b, (m - 1) % 4), nu, ease(f / 1.1)) : nu; }; // pasjes lopen in elkaar over
      const pas = (b, m) => { // vier maten, vier pasjes
        const s = S(b * PI), u = abs(S(b * PI)); const base = {hips: [S(b * PI / 2) * .08, u * .05 - .03, 0], hr: [0, 0, S(b * PI / 2) * .06], head: [0, 0, S(b * PI / 2) * .12], geluk: .8};
        if (m === 0) return {...base, L: [1.0, 1.55 + s * .28, .3], R: [-1.0, 1.55 - s * .28, .3], Lf: [.5, .8, .2], Rf: [-.5, .8, .2], Lpn: [0, 0, 1], Rpn: [0, 0, 1]};
        if (m === 1) return {...base, ...CLAP(clamp(1 - u * 1.3), 1.25)};
        if (m === 2) return {...base, L: [.55 + S(b * PI / 2) * .45, 1.95, .3], R: [-.55 + S(b * PI / 2) * .45, 1.95, .3], Lf: [S(b * PI / 2) * .5, 1, 0], Rf: [S(b * PI / 2) * .5, 1, 0], Lpn: [0, 0, 1], Rpn: [0, 0, 1]};
        return {...base, L: [.72, .95, .28], R: [-.72, .95, .28], Lf: [-.7, -.3, -.4], Rf: [.7, -.3, -.4], Lp: [1.4, .1, -.2], Rp: [-1.4, .1, -.2], hr: [0, S(b * PI / 2) * .45, 0], FL: [0, Math.max(0, s) * .16, .05]};
      };
      return t => {
        ds.forEach(d => d.hinge.rotation.y = 1.72 * back((t - .5) / .7)); cf.update(t - 1.2);
        ks.forEach(([k, n]) => { const b = Math.max(0, t - 1.6) * 2.1, z = lerp(-2.6, -.25, step(t, .9, 1.7)); put(a[k], GX[n], 0, z); const w = walk(t, 1.8); let p = move(k === 'henk' ? b * .93 + 5.45 : b); if (k === 'henk') p = {...p, geluk: .3, schrik: .25, head: [0, -.5 + S(t * 1.3) * .2, .05], eyes: [.05, -.4]}; a[k].pose(t < 1.5 ? w : t < 2.0 ? mix(w, p, ease((t - 1.5) / .5)) : p, t); });
        if (st.cam.aspect < 1.4) { const x = track1([[0, -4.86], [2.6, -4.86], [3.6, -1.62], [4.4, -1.62], [5.4, 1.62], [6.0, 1.62], [7.0, 4.6], [9, 4.7]], t); st.frame({x, y: 1.7, w: 3.6, h: 4.2, yaw: .0}); } else st.frame({x: 0, y: 1.9, w: 13.0 - 1.2 * step(t, 2, 9), h: 4.6, pitch: .07});
      }; }},
  vollebak: {titel: 'Volle bak', cast: ['henk'], dur: 8, snd: [[.6, 'rommel'], [2.2, 'rol'], [2.5, 'bonk'], [2.9, 'bonk'], [3.3, 'rol'], [5.4, 'plop'], [5.7, 'aww']],
    maak({st, a, add: put3, vol = 1}) {
      const X = GX[vol], d = P.door('#1f4a3a'), h = a.henk, N = 46; d.position.set(X, 0, -1.72); put3(d); const ds = [...Array(N)].map((_, i) => { const g = P.disc(i % 4 === 0, .34); put3(g); return g; }), R = i => abs(S(i * 127.1 + 3) * 43758.5453) % 1, top = P.guest(.3); put3(top); const pf = P.puffs(30, '#d9c7ac'); pf.position.set(X, 0, -1); put3(pf);
      return t => {
        const sh = pulse(t, .5, 2.2, .5) * (t < 2.2 ? 1 : 0); d.position.x = X + S(t * 60) * .02 * sh; d.position.z = -1.72 + sh * .06; const f = clamp((t - 2.15) / .7); d.rotation.set(f * 2.2, 0, f * 1.4); d.position.y = S(f * PI) * 1.4; d.position.x -= f * f * 7; d.position.z += f * 3.5; d.visible = f < 1; pf.update(t, {on: 2.3, off: 2.8, spread: 2.2, size: .4, life: 1.5});
        ds.forEach((g, i) => { const t0 = 2.2 + R(i) * 1.1, u = clamp((t - t0) / 1.25), ring = i / N, an = i * 2.4, rad = .55 + 1.15 * Math.sqrt(R(i + 40)), lx = C(an) * rad * 1.1, lz = .55 + S(an) * rad * .75, ly = .07 + Math.max(0, 1.18 - rad * .72) * R(i + 9) * 1.05, sx = (R(i + 2) - .5) * 2.0, e = ease(u);
          g.visible = t > t0 - .05; g.position.set(X + lerp(sx, lx, e), lerp(.3 + R(i + 5) * 2.2, ly, u * u) + S(u * PI) * .5, lerp(-2.4, lz, e)); g.rotation.set(lerp(R(i) * 9, (R(i + 7) - .5) * .9, e) + (1 - u) * 6, R(i + 3) * 6 * (1 - 0 * u), lerp(R(i + 1) * 9, (R(i + 8) - .5) * .9, e)); });
        const hit = step(t, 2.45, 2.85), out = back((t - 5.35) / .5); put(h, X, 0, lerp(-.35, .55, hit), 0); h.root.position.y = -hit * 1.35 + 0.72 * out * step(t, 5.35, 5.4);
        h.pose(track([[.3, {head: [0, .3, 0]}], [1.0, {head: [0, .75, 0], eyes: [0, .5], schrik: .4, cr: [0, .25, 0]}], [2.2, {head: [0, .8, 0], eyes: [0, .5], schrik: .9, cr: [0, .3, 0]}], [2.5, {schrik: 1, L: [1.0, 1.9, .3], R: [-1.0, 1.9, .3], Lf: [.3, 1, 0], Rf: [-.3, 1, 0]}], [5.3, {schrik: .6, L: [.8, 1.4, .5], R: [-.8, 1.4, .5]}], [6.0, {geluk: 1, mond: .6, L: [.98, 1.75, .35], R: [-.98, 1.75, .35], Lf: [.3, 1, 0], Rf: [-.3, 1, 0], Lpn: [0, 0, 1], Rpn: [0, 0, 1], head: [0, S(t * 5) * .15, S(t * 6) * .08]}]], t), t); h.root.visible = !(t > 2.95 && t < 5.3);
        const tp = clamp((t - 5.35) / .5); top.visible = t > 5.35; h.grip.head.add(top); top.position.set(.05, .98, .05); top.rotation.set(-.3, 0, .1); top.face.set('blij');
        st.frame({x: X, y: lerp(1.7, 1.45, step(t, 3, 4)), z: .2, w: 4.0, h: 4.0, pitch: lerp(.05, .20, step(t, 2.5, 4)), roll: (sh * .006 + pulse(t, 2.3, 3.4, .2) * .012) * S(t * 55)});
      }; }},
  polonaise: {titel: 'Polonaise', cast: ['henk', 'ko', 'madame', 'tuba'], dur: 9, snd: [[.1, 'feest']],
    maak({st, a, add: put3}) {
      const L = ['henk', 'ko', 'madame', 'tuba'], cf = P.confetti(340, 16, 5.5), gs = [0, 1, 2].map(i => { const g = P.guest(.3); put3(g); return g; }); put3(cf);
      return t => {
        const v = 1.15, lead = 4.6 - v * t, turn = 5.6; let hx; cf.update(t + .8);
        L.forEach((k, i) => { const x0 = lead + 0 + i * 1.22; let x = x0, ry = -PI / 2, z = .5 + S(x0 * .9) * .22; const w = walk(t + i * .0, 1.05, .15); let p = add(w, {}); p.L = [.42, 1.62, .78]; p.R = [-.42, 1.62, .78]; p.Lf = [-.1, .15, 1]; p.Rf = [.1, .15, 1]; p.Lpn = p.Rpn = [0, -1, 0]; p.geluk = .9; p.mond = .5 + .4 * S(t * 6.6); p.head = [0, .55, S(t * 6.6) * .12];
          if (i === 0) { if (t > turn) { const q = step(t, turn, turn + .5); x = 4.6 - v * turn + v * (t - turn) * q * 1.2 - (1 - q) * v * (t - turn); ry = lerp(-PI / 2, PI / 2, q); z = lerp(z, 1.75, step(t, turn, turn + .8)); p.head = [0, lerp(.55, -.5, q), S(t * 6.6) * .12]; } p.L = [.92, 1.78 + S(t * 6.6) * .16, .35]; p.R = [-.92, 1.78 - S(t * 6.6) * .16, .35]; p.Lf = [.3, 1, 0]; p.Rf = [-.3, 1, 0]; hx = x; }
          if (i === 1 && t > turn) { p.schrik = pulse(t, turn + .3, turn + 1.6) * .8; p.head = [0, lerp(.55, 2.2, 0) + pulse(t, turn + .3, turn + 1.8) * .4, 0]; } put(a[k], x, 0, z, ry); a[k].pose(p, t); });
        gs.forEach((g, i) => { const b = t * 2.1 + i * .3; g.position.set(lead + 4.9 + i * .8, .32 + abs(S(b * PI)) * .28, .6 + S((lead + i) * .9) * .2); g.rotation.set(0, -.5, S(b * PI) * .2); g.face.set('blij'); });
        const cx = lead + 1.7, q = step(t, turn + .3, turn + 1.4); st.frame({x: lerp(cx + (portrait(st) ? -.9 : 0), portrait(st) ? hx - .6 : cx - .2, q), y: 1.6, w: portrait(st) ? 3.7 : 7.4, h: 4.1, yaw: -.28 + .2 * step(t, 0, 6), pitch: .08});
      }; }},
  dweil: {titel: 'Het dweilorkest', cast: ['tuba', 'trom', 'trompet', 'henk'], dur: 9, snd: [[.3, 'dweil']],
    maak({st, a, add: put3}) {
      const X = GX[3], {tuba, trom, trompet, henk} = a, tu = P.tuba(), dr = P.drum(), tr = P.trumpet(), sk = P.stick(); tuba.grip.chest.add(tu); tu.position.set(.18, -.15, .88); tu.scale.setScalar(1.05); trom.grip.chest.add(dr); dr.position.set(0, -.12, .74); dr.rotation.y = .0; trom.grip.hand_L.add(sk); sk.position.set(.02, -.06, .08); sk.rotation.set(1.2, 0, 0); trompet.grip.head.add(tr); tr.position.set(0, .115, .52); const pf = P.puffs(30, '#d9c7ac'); pf.position.set(X, 0, -1.4); put3(pf);
      const notes = [...Array(7)].map((_, i) => { const g = new THREE.Group(), m = P.mats.zwart, b = new THREE.Mesh(new THREE.SphereGeometry(.07, 16, 12), m), s = new THREE.Mesh(new THREE.CylinderGeometry(.013, .013, .32, 8), m), f = new THREE.Mesh(new THREE.BoxGeometry(.13, .05, .02), m); b.scale.set(1.2, .85, .7); s.position.set(.07, .16, 0); f.position.set(.13, .30, 0); f.rotation.z = -.5; g.add(b, s, f); put3(g); return g; });
      return t => {
        const b = Math.max(0, t - .3) * 2.2, u = abs(S(b * PI)), inn = step(t, .2, 1.3); pf.update(t, {on: 0, off: .3, spread: 1.8, size: .35, life: 1.4}); const m = {hips: [S(b * PI) * .05, u * .05 - .02, 0], head: [0, 0, S(b * PI) * .06], FL: [0, Math.max(0, S(b * PI)) * .14, .02], FR: [0, Math.max(0, -S(b * PI)) * .14, .02]}, blow = b % 1 < .5 ? 1 : 0;
        const pt = portrait(st), s = pt ? .82 : 1; put(tuba, X - 1.55 * s, 0, lerp(-2.6, -.15, inn), .22); tuba.pose({...m, L: [.32, 1.22, .92], R: [-.20, 1.55, .92], Lf: [-.6, .4, .3], Rf: [.6, .3, .3], Lpn: [0, 0, -1], Rpn: [0, 0, -1], Lp: [1, -.6, -.2], Rp: [-1, -.6, -.2], mond: .25 * blow, schrik: .35 * blow, head: [.04, 0, 0]}, t); tu.scale.setScalar(1.05 + .03 * blow);
        put(trom, X, 0, lerp(-3.4, .35 * (pt ? .4 : 1), inn), 0); const hit = b % 1 < .22 ? 1 - (b % 1) / .22 : 0; trom.pose({...m, L: [.92, 1.12, .82 - hit * .0], R: [-.86, 1.05, .74], Lf: [-.4 - .5 * hit, .0, .9], Rf: [.4, .1, .9], Lpn: [-1, 0, 0], Rpn: [1, 0, 0], curlL: 1.2, geluk: .9, head: [0, S(b * PI / 2) * .2, S(b * PI) * .1]}, t); dr.scale.setScalar(1 + hit * .03);
        put(trompet, X + 1.5 * s, 0, lerp(-2.6, -.10, inn), lerp(.05, .62, step(t, 3.6, 4.4))); trompet.pose({...m, L: [.16, 1.80, 1.0], R: [-.12, 1.84, .92], Lf: [-.6, .5, .5], Rf: [.4, .7, .5], Lpn: [-.6, 0, -.6], Rpn: [.6, 0, -.6], Lp: [1, -.4, -.1], Rp: [-1, -.4, -.1], schrik: .3 * blow, head: [-.10 - .08 * S(b * PI / 2), 0, 0]}, t);
        const hx = X + (pt ? 2.35 : 3.35); put(henk, hx, 0, pt ? 1.0 : .55, -.85); const loud = pulse(t, 4.3, 7.4, .4), ck = clapK(t, 132, .17); henk.pose(mix({...CLAP(ck), hips: [0, u * .03, 0], geluk: .8, head: [0, -.15, S(b * PI) * .08]}, {L: [.60, 2.14, .16], R: [-.60, 2.14, .16], Lf: [-.55, .8, 0], Rf: [.55, .8, 0], Lpn: [-1, 0, 0], Rpn: [1, 0, 0], schrik: .4, knipper: .8, head: [.06, S(t * 34) * .035, .04], sr: [-.05, 0, 0]}, loud), t);
        notes.forEach((g, i) => { const q = ((t * .55 + i / 7) % 1), src = i % 2 ? [X + 1.7 * s, 2.0, .9] : [X - 1.3 * s, 2.6, .4]; g.position.set(src[0] + S(q * 7 + i) * .25 + q * (i % 2 ? .7 : -.2), src[1] + q * 1.5, src[2]); g.scale.setScalar(t > 1.2 ? S(q * PI) * 1.2 + .001 : .001); g.rotation.z = S(t * 4 + i) * .3; });
        st.frame(pt ? {x: X + .1 + .85 * step(t, 3.4, 4.6), y: 1.75, z: .2, w: 4.5, h: 4.4} : {x: X + 1.0, y: 1.7, w: 7.2, h: 4.2, yaw: S(t * .4) * .08});
      }; }},
  rondje: {titel: 'Rondje van de zaak', cast: ['henk', 'co'], dur: 8, snd: [[1.0, 'tap'], [2.2, 'schuif'], [3.0, 'schuif'], [3.8, 'schuif'], [4.8, 'schuif'], [5.9, 'glas'], [6.2, 'aww']],
    maak({st, a, add: put3}) {
      const X = GX[4], bar = P.tap(), {henk, co} = a, gl = [0, 1, 2, 3].map(() => { const g = P.beer(); put3(g); return g; }); bar.position.set(X - .1, 0, .75); bar.scale.set(-1, 1, 1); put3(bar); bar.traverse(o => { if (o.material) { o.material = o.material.clone(); o.material.side = 2; } });
      return t => {
        put(henk, X - .85, 0, -.12, .25); put(co, X + 1.75, 0, .55, -1.05); const go = [2.2, 3.0, 3.8, 4.8], stop = [X + .95, X + .62, X + .29, X + 1.62];
        gl.forEach((g, i) => { const k = clamp((t - go[i]) / (i === 3 ? 1.05 : .7)), e = 1 - (1 - k) ** 2.2; let x = lerp(X - .55, stop[i], e), y = 1.10, z = i === 3 ? 1.0 : .72; g.visible = t > go[i] - .75; g.rotation.z = (k > 0 && k < 1 ? -.08 : 0); if (i === 3 && t > 5.75) { const q = step(t, 5.95, 6.6); x = lerp(stop[3], X + 1.42, q); y = lerp(1.10, 1.52, q); g.rotation.z = q * .35; z = 1.0 - q * .05; } g.position.set(x, y, z); });
        const pull = pulse(t, .9, 2.0, .3), push = go.reduce((s, g) => s + pulse(t, g - .15, g + .4, .2), 0); bar.handle.rotation.x = pull * .7;
        let p = mix({L: [.45, 1.22, .72], R: [-.62, 1.2, .72], Lf: [.2, -.1, 1], Lpn: [0, -1, 0], geluk: .5, head: [.08, .3, 0]}, {L: [.2, 1.72, .78], Lf: [0, .5, .8], Lpn: [0, -1, .2], curlL: 1.2, R: [-.3, 1.25, .8], head: [.2, .0, .05]}, pull); p = mix(p, {L: [.92, 1.22, .66], Lf: [1, 0, .2], Lpn: [0, -.2, .9], R: [-.5, 1.2, .7], cr: [0, .35, -.05], head: [.05, .45, .05], eyes: [.1, .3], geluk: .8}, clamp(push)); p = mix(p, {...CLAP(.2, 1.25), geluk: 1, head: [0, .5, S(t * 6) * .1]}, step(t, 6.2, 6.7)); henk.pose(p, t);
        const ct = {R: [-.10, 1.30, .92], Rf: [.2, .1, 1], Rpn: [1, 0, 0], curlR: .5, L: [.55, 1.15, .6]}; co.pose(track([[0, {geluk: .5}], [3.6, {geluk: .6, head: [.1, .2, 0]}], [4.8, {...ct, schrik: .5}], [5.75, {...ct, schrik: .8, hips: [0, -.08, .04]}], [6.6, {R: [-.22, 1.62, .78], Rf: [.2, .5, .8], Rpn: [1, 0, 0], curlR: .8, L: [.95, 1.75, .3], Lf: [.2, 1, 0], Lpn: [0, 0, 1], geluk: 1, mond: .5}]], t), t);
        st.frame({x: X + (portrait(st) ? lerp(-.35, .75, step(t, 4.7, 5.7)) : .35), y: 1.62, z: .4, w: portrait(st) ? 3.2 : 4.9, h: 3.8, yaw: .06});
      }; }},
  klap: {titel: 'Henk klapt mee', cast: ['henk', 'ko', 'co'], dur: 7.5, snd: [[.3, 'klapritme']],
    maak({st, a, add: put3}) {
      const {henk, ko, co} = a, X = GX[4], g = P.guest(.3, true); put3(g);
      return t => {
        const b = Math.max(0, t - .3) * 2, u = abs(S(b * PI)), k = clapK(t - .3, 120); for (const [o, s] of [[ko, -1], [co, 1]]) { put(o, X + s * (portrait(st) ? 1.12 : 1.5), 0, -.45, -s * .25); o.pose({...CLAP(k, 1.12), hips: [0, u * .035, 0], hr: [0, 0, S(b * PI / 2) * .05], geluk: .7, head: [0, s * (t > 3 ? -.5 : 0) * step(t, 3, 3.5), S(b * PI / 2) * .1], eyes: [.1, -s * .3 * step(t, 3, 3.5)]}, t); }
        const hk = clapK(t - .3, 97, .2); put(henk, X, 0, .15); henk.pose({...CLAP(hk, 1.2 + S(t * 2) * .06), hips: [S(t * 5) * .06, abs(S(t * 5)) * .05, 0], hr: [0, S(t * 2.5) * .12, S(t * 5) * .06], geluk: 1, mond: .3 + .3 * S(t * 5), head: [-.05, S(t * 1.7) * .25, S(t * 5) * .12]}, t);
        g.position.set(X + .72 - .0, .30 + abs(S(t * 5)) * .16, .95); g.rotation.set(0, -.3, S(t * 5) * .22); g.face.set(t > 3 ? 'sip' : 'gewoon');
        st.frame({x: X, y: 1.62, w: portrait(st) ? 3.4 : 4.6, h: 4.0 - .4 * step(t, 0, 7), yaw: S(t * .5) * .05});
      }; }},
  koffie: {titel: 'Eerst koffie', cast: ['henk'], dur: 7, snd: [[2.6, 'glas'], [3.6, 'pling'], [4.6, 'plop']],
    maak({st, a, add: put3}) {
      const {henk} = a, c = P.cup(), k = P.guest(.085), X = GX[1]; put3(c); c.add(k); k.position.set(-.115, .09, .07); k.rotation.set(-.35, .1, .1); const sm = P.puffs(8, '#e8ded0'); sm.dicht(.20).zweeft(); c.add(sm); sm.position.y = .2;
      return t => {
        const go = step(t, .2, 2.3), off = step(t, 2.3, 3.2), z = lerp(-2.2, .4, go); put(henk, X, 0, z); const w = t < 2.3 ? walk(t, 1.35, .15) : {}, by = 1.16 + off * .14, bz = lerp(.86, 1.08, off); const wob = (1 - off) * .02;
        henk.pose({...w, L: [.15, by - .02, bz - .06], R: [-.15, by - .02, bz - .06], Lf: [-.5, .1, .8], Rf: [.5, .1, .8], Lpn: [0, 1, -.2], Rpn: [0, 1, -.2], Lp: [1, -.7, -.3], Rp: [-1, -.7, -.3], sr: [off * .06, 0, 0], head: [lerp(.28, .02, off), 0, off * .10], eyes: [lerp(.3, 0, off), 0], geluk: step(t, 3.0, 3.6), mond: pulse(t, 3.4, 4.2) * .5}, t);
        c.position.set(X + S(t * 8.5) * wob, by + .05 + abs(S(t * 8.5)) * wob, z + bz + .06); c.scale.setScalar(1.35); c.rotation.z = S(t * 8.5) * wob * 2; sm.update(t, {spread: .06, size: .05, life: 1.8, rise: .32}); k.face.set(t > 4.4 ? 'oh' : 'gewoon'); k.position.y = .09 + pulse(t, 4.5, 5.0, .2) * .07; k.rotation.z = .1 + pulse(t, 4.5, 6.5, .3) * S(t * 14) * .1;
        const q = step(t, 2.6, 4.2), zz = step(t, 4.2, 5.2); st.frame({x: X, y: lerp(1.6, 1.62, q) - zz * .1, z: z * go + zz * .3, w: lerp(3.3, 2.5, q) - zz * .55, h: lerp(3.9, 3.0, q) - zz * .55, pitch: lerp(.06, .20, q) + zz * .08});
      }; }},
  slaap: {titel: 'In slaap gesukkeld', cast: ['henk'], dur: 9, snd: [[.4, 'snurk'], [2.4, 'snurk'], [3.6, 'blaas'], [6.6, 'snurk'], [8.0, 'snurk']],
    maak({st, a, add: put3}) {
      const {henk} = a, g = P.disc(true, .34), d = P.blanket(1.5, 1.25), X = 0; put3(g, d); g.face.set('slaap'); const z3 = [0, 1, 2].map(() => { const m = new THREE.Sprite(new THREE.SpriteMaterial({map: P.textCanvas((c, w, h) => { c.fillStyle = '#ffe9c0'; c.font = `800 ${h * .8}px ui-rounded, "SF Pro Rounded", system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Z', w / 2, h / 2); }, 128, 128), transparent: true, depthWrite: false})); put3(m); return m; });
      return t => {
        const br = S(t * 2.6) * .5 + .5; g.position.set(X + .55, .075, 1.35); g.rotation.set(.18, .25, 0); g.scale.setScalar(1.13 * (1 + br * .02));
        const go = step(t, .3, 2.6), lay = step(t, 3.0, 3.9), bend = pulse(t, 2.6, 4.4, .5), lie = step(t, 4.7, 5.9); const hx = lerp(-2.6, -.55, go), carry = 1 - lay; 
        const ang = lie * (PI / 2 - .10); henk.root.position.set(hx - lie * .55, lie * .46, lerp(.55, .50, go)); henk.root.rotation.set(0, lerp(PI / 2, .35, step(t, 3.9, 4.7)), 0); henk.root.rotation.order = 'YXZ'; henk.root.rotation.z = 0; if (lie > 0) { henk.root.rotation.y = lerp(.35, 0, lie); henk.root.rotation.z = -ang; henk.root.position.set(lerp(hx, -2.35, lie), lie * .60, lerp(.50, .62, lie)); }
        const w = t < 2.6 ? walk(t, 1.0, .13) : {}; let p = {...w, hips: [0, -.02 - bend * .16, bend * .05], sr: [bend * .28, 0, 0], cr: [bend * .25, 0, 0], L: [.34, 1.22 - bend * .38, .86], R: [-.34, 1.22 - bend * .38, .86], Lf: [0, -.1, 1], Rf: [0, -.1, 1], Lpn: [0, -1, 0], Rpn: [0, -1, 0], curlL: .8, curlR: .8, head: [.22, 0, 0], eyes: [.25, 0], geluk: .5}; if (t < 2.6) p.schrik = .2;
        p = mix(p, {geluk: .8, L: [.6, 1.2, .5], R: [-.6, 1.2, .5], head: [.1, .1, 0]}, step(t, 4.2, 4.7)); p = mix(p, {L: [.35, 1.85, .45], R: [-.05, 1.70, .62], Lf: [-.5, .7, 0], Rf: [.6, .6, 0], Lpn: [-1, 0, 0], Rpn: [1, 0, -.3], knipper: 1, geluk: 0, mond: br * .5, head: [0, -.05, .12], FL: [.0, .10, .15], hips: [0, 0, 0]}, lie); henk.pose(p, t);
        const wx = X + .55, wz = 1.35, k = lay; d.position.set(lerp(hx + 1.02, wx, k), lerp(1.12, 0, k * k), lerp(.55, wz, k)); d.drape((x, z) => .035 + .11 * Math.exp(-(((x * x + z * z) / .16) ** 1.6)), k); d.scale.setScalar(lerp(.55, .74, k)); d.visible = true; if (k > .99) { g.position.z = 1.20; d.position.z = 1.62; d.scale.set(.72, 1 + br * .05, .62); }
        z3.forEach((m, i) => { const q = (t * .42 + i / 3) % 1, from = lie > .9 && i % 2 ? [-.1, 1.15, .9] : [wx, .4, 1.3]; m.position.set(from[0] + q * .35 + S(q * 6) * .08, from[1] + q * 1.1, from[2]); m.scale.setScalar(.12 + q * .22); m.material.opacity = S(q * PI) * .95; });
        st.frame({x: lerp(-.25, -.55, step(t, 4.4, 6)), y: lerp(1.45, .85, step(t, 4.6, 6.4)), z: .8, w: lerp(3.6, 3.5, lie), h: lerp(3.8, 3.0, lie), pitch: lerp(.10, .28, step(t, 4.4, 6.4))});
      }; }},
};
function track1(k, t) { if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (t < k[i][0]) return lerp(k[i - 1][1], k[i][1], ease((t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]))); return k[k.length - 1][1]; }

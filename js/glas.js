// Liquid Glass in de bediening: een lens die meeglijdt en die je kunt verslepen, plus licht onder je vinger
const VEER = 'cubic-bezier(.3,1.35,.45,1)';
export function lens(bak, kies) {
  let l = bak.querySelector(':scope>.lens'); if (!l) { l = document.createElement('i'); l.className = 'lens'; bak.prepend(l); }
  const kn = () => [...bak.querySelectorAll(':scope>button')], aan = () => kn().find(b => b.matches('[aria-current],[aria-pressed=true]')) || kn()[0];
  const zet = (b, v = true) => { if (!b) return; l.style.transition = v ? `transform .48s ${VEER},width .48s ${VEER}` : 'none'; l.style.width = b.offsetWidth + 'px'; l.style.transform = `translateX(${b.offsetLeft}px)`; };
  requestAnimationFrame(() => zet(aan(), false)); bak._zet = () => zet(aan()); if (bak._lens) return; bak._lens = 1;
  let sl = null; bak.addEventListener('pointerdown', e => { if (!e.isPrimary) return; const b = e.target.closest('button'); sl = {x: e.clientX, id: e.pointerId, weg: false, b}; bak.classList.add('druk'); });
  bak.addEventListener('pointermove', e => { if (!sl || e.pointerId !== sl.id) return; if (!sl.weg && Math.abs(e.clientX - sl.x) > 7) { sl.weg = true; try { bak.setPointerCapture(e.pointerId); } catch {} } if (!sl.weg) return; const r = bak.getBoundingClientRect(), w = l.offsetWidth, x = Math.max(kn()[0].offsetLeft, Math.min(e.clientX - r.left - w / 2, r.width - w - kn()[0].offsetLeft)), v = Math.min(.16, Math.abs(e.movementX || 0) * .012); l.style.transition = 'transform .09s linear'; l.style.transform = `translateX(${x}px) scale(${1.10 + v},${1.12 - v})`; });
  const los = e => { if (!sl || e.pointerId !== sl.id) return; const s = sl; sl = null; bak.classList.remove('druk'); if (s.weg) { const b = kn().reduce((a, q) => { const r = q.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - e.clientX); return d < a[1] ? [q, d] : a; }, [null, 1e9])[0]; if (e.type !== 'pointercancel' && b) { bak._net = performance.now(); kies(b); } zet(aan()); } };
  bak.addEventListener('pointerup', los); bak.addEventListener('pointercancel', los);
  bak.addEventListener('click', e => { if (bak._net && performance.now() - bak._net < 350) { e.stopPropagation(); e.preventDefault(); return; } const b = e.target.closest('button'); if (b && bak.contains(b)) { kies(b); zet(aan()); } });
}
addEventListener('pointerdown', e => { const g = e.target.closest?.('.glas,.hoofd'); if (!g) return; const r = g.getBoundingClientRect(); g.style.setProperty('--px', e.clientX - r.left + 'px'); g.style.setProperty('--py', e.clientY - r.top + 'px'); g.classList.add('gloei'); const w = () => { g.classList.remove('gloei'); removeEventListener('pointerup', w); removeEventListener('pointercancel', w); }; addEventListener('pointerup', w); addEventListener('pointercancel', w); }, {passive: true});
/** meetgegevens voor het echte brekende glas in de 3D-laag */
export function vlakken(wortels) {
  const uit = []; for (const w of wortels) for (const e of [...(w.matches?.('[data-glas]') ? [w] : []), ...w.querySelectorAll('[data-glas]')]) { if (e.hidden || !e.offsetWidth) continue; const r = e.getBoundingClientRect(), o = +getComputedStyle(e).opacity; if (o < .05 || r.bottom < 0 || r.top > innerHeight) continue; const li = 'licht' in e.dataset; uit.push({x: r.left, y: r.top, w: r.width, h: r.height, r: parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0, waas: li ? 2.1 : 3.6, sterk: li ? .24 : .46, tint: '#07150f', schaduw: 1, druk: e.classList.contains('gloei') ? 1 : 0}); } return uit;
}

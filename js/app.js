// Sjoelcafé: schermen, spelverloop en opslag (alles blijft op dit apparaat)
import {VAK, SCHIJVEN, MAX, som, sets, punten, REGELS, kies} from './rules.js';
import {I} from './iconen.js';
import * as geluid from './geluid.js';
const $ = (s, r = document) => r.querySelector(s), app = $('#app'), vel = $('#vel'), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
const KOPPEN = ['henk', 'madame', 'ko', 'tuba', 'trom', 'trompet', 'co'], NAMEN = {henk: 'Henk', madame: 'Madame Quatre', ko: 'Ko', co: 'Co', tuba: 'Tuba-Ton', trom: 'Tromma', trompet: 'Toet'};
const TITELS = {raket: 'Het café stijgt op', plakboek: 'Henks plakboek', netniet: 'Net niet!', krekels: 'Krekels', tafel: 'Tafel voor één', deur: 'De verkeerde deur', vier: 'Vier op een rij', vollebak: 'Volle bak', polonaise: 'Polonaise', dweil: 'Het dweilorkest', rondje: 'Rondje van de zaak', klap: 'Henk klapt mee', koffie: 'Eerst koffie', slaap: 'In slaap gesukkeld'};
const KEY = 'sjoelcafe.v1'; let S = {spelers: [{naam: 'Speler 1', kop: 'henk'}], beurten: 3, stil: false, records: [], spel: null, gezien: []}, tab = 'spelen';
try { S = {...S, ...JSON.parse(localStorage.getItem(KEY) || '{}')}; } catch {}
const bewaar = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
geluid.zetStil(S.stil); addEventListener('pointerdown', geluid.wek, {capture: true}); addEventListener('keydown', geluid.wek, {capture: true});
const kop = k => `assets/kop_${k}.webp`;
const best = naam => Math.max(0, ...S.records.filter(r => r.naam.toLowerCase() === naam.toLowerCase()).map(r => r.score));
let mt; function meld(t) { const m = $('#meld'); m.textContent = t; m.classList.add('op'); clearTimeout(mt); mt = setTimeout(() => m.classList.remove('op'), 2600); }

// ---------- 3D pas laden als het nodig is
let P3; const drieD = () => P3 ??= import('./player.js');
const vooraf = () => { const f = async () => { try { const m = await drieD(); for (const k of ['vier', 'dweil', 'klap']) await m.laad(k); } catch {} }; (window.requestIdleCallback || (g => setTimeout(g, 1200)))(f); };
let slot; const wakker = async () => { try { slot = await navigator.wakeLock?.request('screen'); } catch {} }; document.addEventListener('visibilitychange', () => { if (!document.hidden && S.spel) wakker(); });

// ---------- schermen
const tabs = () => `<nav class="tabs" aria-label="Hoofdmenu">${[['spelen', 'Spelen'], ['records', 'Records'], ['film', 'Filmpjes']].map(([k, n]) => `<button data-tab="${k}" ${tab === k ? 'aria-current="page"' : ''}>${I[k]}<span>${n}</span></button>`).join('')}</nav>`;
function teken() { if (S.spel) return S.spel.klaar ? einde() : spel(); ({spelen: start, records, film})[tab](); }
function start() {
  app.innerHTML = `<main class="start"><div class="beeld"><picture><source media="(min-width:900px) and (orientation:landscape)" srcset="assets/groep_l.webp"><img src="assets/groep_p.webp" alt="Henk en zijn buren staan klaar voor de vier poortjes"></picture></div>
  <div class="blad"><h1>Wie gaan er sjoelen?</h1><div class="spelers">${S.spelers.map((p, i) => `<button class="speler" data-sp="${i}" aria-label="${esc(p.naam)} aanpassen"><img src="${kop(p.kop)}" alt=""><span>${esc(p.naam)}</span></button>`).join('')}${S.spelers.length < 8 ? `<button class="speler" data-sp="nieuw"><div class="leeg">${I.plus}</div><span>Erbij</span></button>` : ''}</div>
  <div class="rij"><span id="lb">Beurten</span><div class="seg" role="group" aria-labelledby="lb">${[1, 3, 5, 10].map(n => `<button data-bt="${n}" aria-pressed="${S.beurten === n}">${n}</button>`).join('')}</div></div>
  <button class="hoofd" id="go">Begin met sjoelen</button></div></main>${tabs()}`;
}
function spelerVel(i) {
  const nieuw = i === 'nieuw', p = nieuw ? {naam: '', kop: KOPPEN.find(k => !S.spelers.some(s => s.kop === k)) || 'henk'} : {...S.spelers[i]};
  open(`<header><h2>${nieuw ? 'Nieuwe speler' : 'Speler aanpassen'}</h2><button class="rond" data-dicht aria-label="Sluiten">${I.x}</button></header><form><input type="text" id="nm" maxlength="16" autocomplete="off" autocapitalize="words" enterkeyhint="done" aria-label="Naam" placeholder="Naam" value="${esc(p.naam)}"><div class="koppen" role="group" aria-label="Kies een gezicht">${KOPPEN.map(k => `<button type="button" data-kop="${k}" aria-pressed="${k === p.kop}" aria-label="${NAMEN[k]}"><img src="${kop(k)}" alt=""></button>`).join('')}</div><button class="hoofd">${nieuw ? 'Doe mee' : 'Bewaar'}</button>${!nieuw && S.spelers.length > 1 ? '<button type="button" class="tekst" data-weg style="display:block;margin:8px auto 0;color:#ff9c9c">Haal weg</button>' : ''}</form>`);
  if (nieuw) $('#nm').focus();
  vel.onclick = e => { const k = e.target.closest('[data-kop]'); if (k) { p.kop = k.dataset.kop; vel.querySelectorAll('[data-kop]').forEach(b => b.setAttribute('aria-pressed', b === k)); geluid.speel('tok'); } if (e.target.closest('[data-weg]')) { S.spelers.splice(i, 1); klaar(); } };
  const klaar = () => { bewaar(); vel.close(); teken(); };
  $('form', vel).onsubmit = e => { e.preventDefault(); p.naam = $('#nm').value.trim() || `Speler ${nieuw ? S.spelers.length + 1 : i + 1}`; if (nieuw) S.spelers.push(p); else S.spelers[i] = p; klaar(); };
}
function open(h) { vel.onclick = null; vel.innerHTML = h; if (!vel.open) vel.showModal(); }
vel.addEventListener('click', e => { if (e.target.closest('[data-dicht]') || (e.target === vel && e.clientY < vel.getBoundingClientRect().top)) vel.close(); });

const totaal = p => p.beurten.reduce((a, b) => a + b.score, 0);
const stand = (sp, nu = -1) => `<ol class="stand">${sp.spelers.map((p, i) => ({p, i})).sort((a, b) => nu >= 0 ? a.i - b.i : totaal(b.p) - totaal(a.p)).map(({p, i}) => `<li ${i === nu ? 'aria-current="true"' : ''}><img src="${kop(p.kop)}" alt=""><div><strong>${esc(p.naam)}</strong><small>${p.beurten.length ? p.beurten.map(b => b.score).join('  ') : 'Nog niet geweest'}</small></div><em>${totaal(p)}</em></li>`).join('')}</ol>`;
function spel() {
  const g = S.spel, p = g.spelers[g.aan];
  app.innerHTML = `<main class="spel"><div class="balk"><button class="rond" id="meer" aria-label="Menu">${I.meer}</button><p>Beurt ${p.beurten.length + 1} van ${g.beurten}</p><button class="rond" id="stil" aria-label="Geluid" aria-pressed="${!S.stil}">${S.stil ? I.stil : I.geluid}</button></div>
  <aside class="zij"><h2>Stand</h2>${stand(g, g.aan)}</aside>
  <div class="midden"><div class="nu"><img src="${kop(p.kop)}" alt=""><div><h1>${esc(p.naam)}</h1><p id="info"></p></div><output id="sc" aria-label="Score">0</output></div>
  <div class="bakhouder"><div class="bakblok"><div class="bak"><picture><source media="(orientation:portrait)" srcset="assets/bak_p.webp"><img class="hout" src="assets/bak.webp" alt=""></picture><div class="vakken">${VAK.map((v, i) => `<button class="vak" data-v="${i}"><b></b><div class="stapel"></div></button>`).join('')}</div></div><div class="minnen">${VAK.map((v, i) => `<button class="rond" data-m="${i}" aria-label="Eén schijf uit vak ${v} halen">${I.min}</button>`).join('')}</div></div></div></div>
  <div class="voet"><div class="over"><i></i></div><button class="hoofd" id="klaar">Beurt klaar</button></div></main>`;
  werkBij();
}
function werkBij(nieuw = -1) {
  const g = S.spel, n = g.n, s = punten(n), t = som(n), out = $('#sc');
  if (out.textContent !== String(s)) { out.textContent = s; if (nieuw !== -1) { out.classList.remove('tik'); void out.offsetWidth; out.classList.add('tik'); } }
  const set = sets(n); $('#info').textContent = t === 0 ? 'Tik op een vak voor elke schijf' : t === SCHIJVEN ? 'Alle 30 binnen' : `${set} ${set === 1 ? 'setje' : 'setjes'}, nog ${SCHIJVEN - t} over`;
  $('.over i').style.width = t / SCHIJVEN * 100 + '%'; $('#klaar').textContent = t ? 'Beurt klaar' : 'Niets geraakt';
  document.querySelectorAll('.vak').forEach((b, i) => {
    b.dataset.n = n[i]; $('b', b).textContent = n[i]; b.setAttribute('aria-label', `Vak ${VAK[i]}, ${n[i]} schijven. Tik voor één erbij`); const st = $('.stapel', b);
    while (st.children.length > n[i]) st.lastChild.remove();
    while (st.children.length < n[i]) { const k = st.children.length, m = new Image(); m.src = 'assets/schijf.webp'; m.alt = ''; m.style.cssText = `left:${k % 2 ? 53 + (k * 7 % 3) : 1 + (k * 5 % 3)}%;--dx:${k % 2 ? -40 : 40}%`; if (i === nieuw) m.className = 'nieuw'; st.append(m); }
    [...st.children].forEach((m, k) => { m.style.bottom = (k >> 1) * 2.2 + 'cqw'; m.style.zIndex = k; });
  });
  document.querySelectorAll('[data-m]').forEach((b, i) => b.disabled = !n[i]);
}
function einde() {
  const g = S.spel, r = [...g.spelers].sort((a, b) => totaal(b) - totaal(a)), top = totaal(r[0]), win = r.filter(p => totaal(p) === top), po = [[r[1], 'twee'], [r[0], 'een'], [r[2], 'drie']];
  app.innerHTML = `<main class="scherm" style="padding-bottom:calc(var(--sb) + 28px)"><div class="kolom"><h1>${r.length === 1 ? `Mooi gesjoeld, ${esc(r[0].naam)}` : win.length > 1 ? `Gelijkspel: ${win.map(p => esc(p.naam)).join(' en ')}` : `${esc(r[0].naam)} wint`}</h1><div class="podium">${po.map(([p, k]) => p ? `<div class="${k}"><img src="${kop(p.kop)}" alt=""><strong>${esc(p.naam)}</strong><div class="blok">${totaal(p)}</div></div>` : '<div></div>').join('')}</div><div class="los">${stand(g)}</div><button class="hoofd" id="weer">Nog een keer</button><button class="tekst" id="stop" style="display:block;margin:8px auto 0">Terug naar het begin</button></div></main>`;
}
function records() {
  const r = [...S.records].sort((a, b) => b.score - a.score).slice(0, 25), d = new Intl.DateTimeFormat('nl-NL', {day: 'numeric', month: 'long'});
  app.innerHTML = `<main class="scherm"><div class="kolom"><h1>Records</h1>${r.length ? `<ol class="records">${r.map((x, i) => `<li><i>${i + 1}</i><div><strong>${esc(x.naam)}</strong><small>${d.format(new Date(x.op))}, vakken ${x.n.join(' ')}</small></div><em>${x.score}</em></li>`).join('')}</ol>` : `<div class="leegte"><img src="icons/schijf.webp" alt=""><h2>Nog geen scores</h2><p>Je beste beurten komen hier te staan.</p></div>`}</div></main>${tabs()}`;
}
function film() {
  app.innerHTML = `<main class="scherm"><div class="kolom breed"><h1>Filmpjes</h1><p class="uitleg">Je hebt er ${new Set(S.gezien).size} van de 14 verdiend met sjoelen. Bekijken mag altijd.</p><div class="films">${REGELS.map(([id, r]) => `<button data-film="${id}"><img src="assets/f_${id}.webp" alt="" loading="lazy"><strong>${TITELS[id]}</strong><small>${r}${S.gezien.includes(id) ? ', verdiend' : ''}</small></button>`).join('')}</div></div></main>${tabs()}`;
}

// ---------- spelverloop
function begin() { S.spel = {spelers: S.spelers.map(p => ({...p, beurten: []})), beurten: S.beurten, aan: 0, n: [0, 0, 0, 0]}; bewaar(); wakker(); vooraf(); geluid.speel('klaar'); teken(); }
function afronden(bonus = 0) {
  const g = S.spel, p = g.spelers[g.aan], n = [...g.n], basis = punten(n), score = basis + bonus, vorig = best(p.naam), record = vorig > 0 && score > vorig, k = kies(n, record);
  p.beurten.push({n, score}); S.records.push({naam: p.naam, score, n, op: Date.now()}); S.records.sort((a, b) => b.score - a.score); if (S.records.length > 300) S.records.length = 300; S.gezien = [...new Set([...S.gezien, k.id])];
  g.n = [0, 0, 0, 0]; g.aan = (g.aan + 1) % g.spelers.length; g.klaar = g.spelers.every(q => q.beurten.length >= g.beurten); bewaar();
  vertoon(k.id, {...k, score, naam: p.naam, verder: g.klaar ? 'Naar de uitslag' : g.spelers.length > 1 ? `Nu ${g.spelers[g.aan].naam}` : 'Volgende beurt', record: record && k.id !== 'plakboek'}, teken);
}
function bonusVel() {
  const b = [0, 0]; open(`<header><h2>148! Alles binnen</h2><button class="rond" data-dicht aria-label="Sluiten">${I.x}</button></header><p>Voor elke ronde die je overhield, mag je één schijf opnieuw gooien. In welk vak kwam die?</p>${[0, 1].map(i => `<div class="bonus"><span id="bo${i}">Extra worp ${i + 1}</span><div class="seg" role="group" aria-labelledby="bo${i}">${[0, 2, 3, 4, 1].map(v => `<button data-b="${i}" data-w="${v}" aria-pressed="${v === 0}">${v || 'Geen'}</button>`).join('')}</div></div>`).join('')}<button class="hoofd" id="bk">Beurt klaar</button>`);
  vel.onclick = e => { const x = e.target.closest('[data-b]'); if (x) { b[x.dataset.b] = +x.dataset.w; vel.querySelectorAll(`[data-b="${x.dataset.b}"]`).forEach(q => q.setAttribute('aria-pressed', q === x)); geluid.speel('tok'); } if (e.target.closest('#bk')) { vel.close(); afronden(b[0] + b[1]); } };
}
function menu() {
  const g = S.spel, eerder = g.spelers.some(p => p.beurten.length); open(`<header><h2>Stand</h2><button class="rond" data-dicht aria-label="Sluiten">${I.x}</button></header>${stand(g, g.aan)}<div class="lijst" style="margin-top:18px"><button data-a="leeg">Vakken leegmaken</button>${eerder ? '<button data-a="terug">Vorige beurt aanpassen</button>' : ''}<button data-a="stop" class="weg">Stop dit spel</button></div>`);
  vel.onclick = e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'leeg') g.n = [0, 0, 0, 0];
    if (a === 'terug') { g.aan = (g.aan - 1 + g.spelers.length) % g.spelers.length; const q = g.spelers[g.aan], b = q.beurten.pop(); g.n = [...b.n]; const i = S.records.findIndex(r => r.naam === q.naam && r.score === b.score && String(r.n) === String(b.n)); if (i >= 0) S.records.splice(i, 1); meld(`De beurt van ${q.naam} staat weer open`); }
    if (a === 'stop') { if (e.target.dataset.zeker) { S.spel = null; slot?.release?.(); } else { e.target.dataset.zeker = 1; e.target.textContent = 'Tik nog een keer om te stoppen'; return; } }
    bewaar(); vel.close(); teken(); };
}
app.addEventListener('pointerdown', e => { const v = e.target.closest('.vak'); if (v && e.isPrimary && e.button === 0) { e.preventDefault(); erbij(+v.dataset.v); } });
function erbij(i) { const n = S.spel.n; if (som(n) >= SCHIJVEN) return meld('Alle 30 schijven liggen al in een vak'); n[i]++; geluid.speel('tok'); bewaar(); werkBij(i); }
app.addEventListener('keydown', e => { const v = e.target.closest('.vak'); if (v && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); erbij(+v.dataset.v); } });
app.addEventListener('click', e => {
  const q = s => e.target.closest(s); let x;
  if (q('.vak') && e.detail === 0) return erbij(+q('.vak').dataset.v); // VoiceOver
  if (x = q('[data-tab]')) { tab = x.dataset.tab; return teken(); }
  if (x = q('[data-sp]')) return spelerVel(x.dataset.sp === 'nieuw' ? 'nieuw' : +x.dataset.sp);
  if (x = q('[data-bt]')) { S.beurten = +x.dataset.bt; bewaar(); return document.querySelectorAll('[data-bt]').forEach(b => b.setAttribute('aria-pressed', b === x)); }
  if (x = q('[data-film]')) { const id = x.dataset.film, vb = {raket: 148, plakboek: 121, netniet: 144, krekels: 0, tafel: 64, deur: 58, vier: 100, vollebak: 78, polonaise: 126, dweil: 108, rondje: 88, klap: 69, koffie: 47, slaap: 23}; return vertoon(id, {score: vb[id], leeg: 3, vol: 3, naam: 'Voorbeeld', verder: 'Klaar'}, () => {}); }
  if (x = q('[data-m]')) { const i = +x.dataset.m; if (S.spel.n[i]) { S.spel.n[i]--; geluid.speel('terug'); bewaar(); werkBij(); } return; }
  if (q('#go') || q('#weer')) return begin(); if (q('#stop')) { S.spel = null; bewaar(); return teken(); }
  if (q('#klaar')) return punten(S.spel.n) >= MAX ? bonusVel() : afronden(); if (q('#meer')) return menu();
  if (x = q('#stil')) { S.stil = !S.stil; geluid.zetStil(S.stil); bewaar(); x.innerHTML = S.stil ? I.stil : I.geluid; x.setAttribute('aria-pressed', !S.stil); }
});

// ---------- animatie
const sh = $('#show'); $('#shSluit').innerHTML = I.x; $('#shWeer').innerHTML = I.herhaal; let raf, bezig = 0;
async function vertoon(id, o, daarna) {
  const ik = ++bezig, rustig = matchMedia('(prefers-reduced-motion:reduce)').matches; let A, t0, laatst = 0, klaar = false, cues = [], lang = 0, beeld = 0, op0 = 0;
  $('#shNaam').textContent = o.naam; $('#shScore').textContent = o.score; $('#shTitel').textContent = o.record ? `${TITELS[id]} En een persoonlijk record!`.replace(/([^!?.]) En/, '$1. En') : TITELS[id]; $('#shVerder').textContent = o.verder; const onder = $('#shOnder'), laad = $('#shLaad'); onder.classList.remove('op'); laad.classList.remove('weg'); sh.hidden = false; document.body.style.background = '#1a0f09';
  const toon = () => { if (klaar) return; klaar = true; op0 = performance.now(); onder.classList.add('op'); $('#shSluit').hidden = true; tel(); setTimeout(() => $('#shVerder').focus({preventScroll: true}), 520); };
  const tel = () => { const s0 = performance.now(), out = $('#shScore'); if (rustig) return; const f = n => { if (ik !== bezig) return; const k = Math.min(1, (n - s0) / 700); out.textContent = Math.round(o.score * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); };
  const weg = () => { bezig++; cancelAnimationFrame(raf); geluid.stop(); sh.hidden = true; document.body.style.background = ''; daarna(); };
  const lus = n => { if (ik !== bezig) return; raf = requestAnimationFrame(lus); if (document.hidden) { t0 += n - laatst; laatst = n; return; } t0 ??= n; const dt = n - laatst; laatst = n; if (dt < 200) { lang += dt; if (++beeld === 45) { if (lang / 45 > 27 && A.st.r.getPixelRatio() > 1.2) { A.st.r.setPixelRatio(1.2); A.st.w = 0; } lang = beeld = 0; } } const t = (n - t0) / 1000; while (cues.length && cues[0][0] <= t) geluid.speel(cues.shift()[1]); til(); A.teken(Math.min(t, A.dur + 3)); if (t > A.dur - 1.3) toon(); if (t > A.dur + 3) cancelAnimationFrame(raf); };
  const til = (v = false) => { const k = v ? 1 : klaar ? Math.min(1, (performance.now() - op0) / 550) : 0; A.st.til($('#shOnder').offsetHeight * .5 * (1 - (1 - k) ** 3)); };
  const speel = () => { geluid.stop(); cancelAnimationFrame(raf); t0 = undefined; laatst = performance.now(); cues = [...A.snd]; if (rustig) { til(true); A.teken(A.dur * .8); toon(); } else raf = requestAnimationFrame(lus); };
  $('#shVerder').onclick = weg; $('#shSluit').hidden = false; $('#shSluit').onclick = () => { geluid.stop(); if (A) { cancelAnimationFrame(raf); til(true); A.teken(A.dur * .86); } laad.classList.add('weg'); toon(); }; $('#shWeer').hidden = false; $('#shWeer').onclick = () => { klaar = false; onder.classList.remove('op'); $('#shSluit').hidden = false; speel(); };
  try { const m = await drieD(); A = await m.bouw($('#doek'), id, o); if (ik !== bezig) return; A.st.til(0); A.teken(0); await new Promise(r => setTimeout(r, 120)); if (ik !== bezig || klaar) return; laad.classList.add('weg'); speel(); }
  catch (e) { console.error(e); if (ik !== bezig) return; laad.classList.add('weg'); $('#shWeer').hidden = true; toon(); }
}
document.addEventListener('gesturestart', e => e.preventDefault());
teken(); if (S.spel) { wakker(); vooraf(); } if (location.protocol === 'https:' || location.hostname === 'localhost') navigator.serviceWorker?.register('sw.js').catch(() => {});

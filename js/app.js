// Sjoelcafé: schermen, spelverloop en opslag (alles blijft op dit apparaat)
import {VAK, SCHIJVEN, MAX, som, sets, punten, REGELS, kies} from './rules.js';
import {I} from './iconen.js';
import * as geluid from './geluid.js';
import {verf} from './randen.js';
import {lens, vlakken} from './glas.js';
import {camera, uitBestand} from './gezicht.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], app = $('#app'), vel = $('#vel'), nav = $('#tabs'), doek = $('#doek'), achter = $('#achter'), sh = $('#show');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`), wacht = ms => new Promise(r => setTimeout(r, ms)), rustig = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const KOPPEN = ['henk', 'madame', 'ko', 'tuba', 'trom', 'trompet', 'co'], NAMEN = {henk: 'Henk', madame: 'Madame Quatre', ko: 'Ko', co: 'Co', tuba: 'Tuba-Ton', trom: 'Tromma', trompet: 'Toet'};
const TITELS = {raket: 'Het café stijgt op', plakboek: 'Henks plakboek', netniet: 'Net niet!', krekels: 'Krekels', tafel: 'Tafel voor één', deur: 'De verkeerde deur', vier: 'Vier op een rij', vollebak: 'Volle bak', polonaise: 'Polonaise', dweil: 'Het dweilorkest', rondje: 'Rondje van de zaak', klap: 'Henk klapt mee', koffie: 'Eerst koffie', slaap: 'In slaap gesukkeld'};
const GROEN = '#0e3a2c', HOUT = '#23110a';
const KEY = 'sjoelcafe.v1'; let S = {spelers: [], beurten: 3, stil: false, film: true, uitleg: false, records: [], spel: null, gezien: [], fotos: {}}, tab = 'spelen', stap = null, reclijst = 'beurten';
try { S = {...S, ...JSON.parse(localStorage.getItem(KEY) || '{}')}; } catch {}
if (S.spelers.length === 1 && S.spelers[0].naam === 'Speler 1' && !S.records.length && !S.spel) S.spelers = [];
{ const nodig = new Set([...S.spelers, ...(S.spel?.spelers || [])].map(p => p.foto)); for (const k in S.fotos) if (!nodig.has(k)) delete S.fotos[k]; }
const bewaar = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); return true; } catch { return false; } };
geluid.zetStil(S.stil); addEventListener('pointerdown', geluid.wek, {capture: true}); addEventListener('keydown', geluid.wek, {capture: true});
const kop = k => `assets/kop_${k}.webp`, gezicht = p => (p.foto && S.fotos[p.foto]) || kop(p.kop);
/** ieder gezicht zit op een houten sjoelschijf */
const schijf = (p, x = '') => `<span class="schijf ${x}"><img src="${gezicht(p)}" alt=""></span>`;
const best = naam => Math.max(0, ...S.records.filter(r => r.naam.toLowerCase() === naam.toLowerCase()).map(r => r.score));
let mt; function meld(t) { const m = $('#meld'); m.textContent = t; m.classList.add('op'); clearTimeout(mt); mt = setTimeout(() => m.classList.remove('op'), 2600); }
const cijfers = n => String(n).split('').map((c, i, a) => `<span class="rol" style="--c:${c};--i:${a.length - i}"><i>${[...'0123456789'].map(x => `<b>${x}</b>`).join('')}</i></span>`).join('');
function rol(el, n) { const s = String(n); if (el.dataset.n === s) return; if (el.children.length !== s.length) { el.innerHTML = cijfers(n).replace(/--c:\d/g, '--c:0'); void el.offsetWidth; } [...s].forEach((c, i) => el.children[i].style.setProperty('--c', c)); el.dataset.n = s; el.setAttribute('aria-label', s); }

// ---------- 3D: het café op de achtergrond en de animaties delen één podium
// eigen tempo van het scherm: 60 of 120 beeldjes, of 30 in de energiebesparing
let ritme = 16.7; { const d = []; let l = 0; const f = n => { if (l) d.push(n - l); l = n; if (d.length < 14) requestAnimationFrame(f); else ritme = Math.max(8, Math.min(34, d.sort((a, b) => a - b)[4])); }; requestAnimationFrame(f); }
// meter voor het testen op een telefoon: open de app met ?fps achter het adres
const meter = /[?&]fps/.test(location.search) && document.body.appendChild(Object.assign(document.createElement('output'), {className: 'meter'})), mTijd = []; let mlaatst = 0;
const meetTempo = (dt, st) => { if (!meter) return; mTijd.push(dt); if (mTijd.length > 240) mTijd.shift(); const n = performance.now(); if (n - mlaatst < 500) return; mlaatst = n; const som = mTijd.reduce((a, b) => a + b, 0); meter.textContent = `${Math.round(1000 * mTijd.length / som)} fps, traagste ${Math.round(Math.max(...mTijd))} ms, stand ${st.niveau}, scherm ${Math.round(1000 / ritme)}`; };
let P3; const drieD = () => P3 ??= import('./player.js'); let thuisRaf = 0, thuisId = 0, bezig = 0, raf;
const thuisAan = () => !achter.hidden;
async function leef() {
  const ik = ++thuisId; if (rustig() || navigator.connection?.saveData) return;
  try {
    const m = await drieD(); if (ik !== thuisId || !thuisAan()) return; const A = await m.bouw(doek, 'thuis'); if (!A || ik !== thuisId || !thuisAan()) return; await A.st.warm(A, false); if (ik !== thuisId || !thuisAan()) return;
    const st = A.st, u = st.lens.u; u.open.value = 1; u.dek.value = 1; u.leeg.value = 0; u.onder.value = 0; st.glas = () => vlakken([app, nav]); let t0 = performance.now(), l = 0, n = 0, som_ = 0, tel = 0;
    const f = q => { if (ik !== thuisId) return; thuisRaf = requestAnimationFrame(f); if (document.hidden || vel.open) return; const dt = q - l; if (dt < 30) return; l = q; if (dt < 300) { som_ += dt; if (++tel === 40) { if (som_ / 40 > 52) st.zakken(); som_ = tel = 0; } }
      const p = $('.paneel'), r = p?.getBoundingClientRect(), breed = r && r.left > innerWidth * .4; st.til(r && !breed ? (innerHeight - r.top) / 2 : 0, breed ? (innerWidth - r.left) / 2 : 0); A.teken((q - t0) / 1000); if (++n === 2) { document.body.classList.add('live'); } if (n === 3 || n === 40) verf(...st.randen()); };
    thuisRaf = requestAnimationFrame(f);
  } catch (e) { console.warn('3D niet beschikbaar', e); }
}
function achtergrond(aan) { if (achter.hidden === !aan && aan) return; achter.hidden = !aan; if (aan) { verf(HOUT, HOUT); leef(); } else { thuisId++; cancelAnimationFrame(thuisRaf); document.body.classList.remove('live'); verf(GROEN, GROEN); } }
const vooraf = () => { const f = async () => { try { const m = await drieD(); for (const k of ['vier', 'dweil', 'klap']) await m.laad(k); geluid.bereid(['sting', 'plop', 'juich', 'applaus', 'oeh', 'lach', 'klap', 'bonk', 'pling', 'dans', 'dweil', 'klapritme']); if (sh.hidden && !thuisAan()) await m.opwarmen(doek); } catch {} }; (window.requestIdleCallback || (g => setTimeout(g, 1200)))(f); };
let slot; const wakker = async () => { try { slot = await navigator.wakeLock?.request('screen'); } catch {} }; document.addEventListener('visibilitychange', () => { if (!document.hidden && S.spel) wakker(); });

// ---------- navigatie
nav.innerHTML = [['spelen', 'Spelen'], ['records', 'Records'], ['film', 'Filmpjes']].map(([k, n]) => `<button data-tab="${k}">${I[k]}<span>${n}</span></button>`).join('');
const naarTab = b => { if (tab === b.dataset.tab) return; tab = b.dataset.tab; geluid.speel('terug'); teken(); };
function tabs(aan) { nav.hidden = !aan; nav.classList.remove('klein'); $$('button', nav).forEach(b => b.dataset.tab === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')); if (aan) { lens(nav, naarTab); nav._zet?.(); } }
let sy = 0; app.addEventListener('scroll', e => { const y = e.target.scrollTop; if (Math.abs(y - sy) < 8) return; const kl = y > sy && y > 60; if (kl !== nav.classList.contains('klein')) { nav.classList.toggle('klein', kl); setTimeout(() => nav._zet?.(), 20); setTimeout(() => nav._zet?.(), 380); } sy = y; }, {capture: true, passive: true});
nav.addEventListener('pointerdown', () => { if (nav.classList.contains('klein')) { nav.classList.remove('klein'); setTimeout(() => nav._zet?.(), 380); } }, true);

function teken() {
  if (S.spel) { achtergrond(false); tabs(false); return S.spel.klaar ? einde() : spel(); }
  if (!S.spelers.length && !stap) stap = {n: 'welkom'};
  if (stap) { tabs(false); achtergrond(true); return kennis(); }
  achtergrond(tab === 'spelen'); tabs(true); ({spelen: start, records, film})[tab]();
}
const seg = (naam, lijst, nu, label) => `<div class="seg" role="group" data-seg="${naam}" aria-label="${label}">${lijst.map(([v, t]) => `<button data-v="${v}" aria-pressed="${String(v) === String(nu)}">${t}</button>`).join('')}</div>`;
function segs(r, f) { $$('.seg', r).forEach(s => lens(s, b => { $$('button', s).forEach(q => q.setAttribute('aria-pressed', q === b)); geluid.speel('terug'); f(s.dataset.seg, b.dataset.v); })); }

function start() {
  app.innerHTML = `<main class="thuis"><section class="paneel glas" data-glas><h1>Wie gaan er sjoelen?</h1><div class="spelers">${S.spelers.map((p, i) => `<button class="speler" data-sp="${i}" aria-label="${esc(p.naam)} aanpassen">${schijf(p)}<span>${esc(p.naam)}</span></button>`).join('')}${S.spelers.length < 8 ? `<button class="speler" data-nieuw><span class="schijf leeg">${I.plus}</span><span>Erbij</span></button>` : ''}</div>
  <div class="rij"><span>Beurten</span>${seg('beurten', [1, 3, 5, 10].map(n => [n, n]), S.beurten, 'Beurten per speler')}</div><button class="hoofd" id="go">Begin met sjoelen</button></section></main>`;
  segs(app, (_, v) => { S.beurten = +v; bewaar(); });
}

// ---------- kennismaken: naam, gezicht, uitleg, welkom
let cam = null; const camUit = () => { cam?.stop(); cam = null; };
function kennis() {
  const s = stap, p = s.p ||= {naam: '', kop: KOPPEN.find(k => !S.spelers.some(q => q.kop === k && !q.foto)) || 'henk'}, volg = ['naam', 'gezicht', ...(S.uitleg ? [] : ['uitleg']), 'klaar'], i = volg.indexOf(s.n); camUit();
  const kopje = s.n === 'welkom' ? '' : `<header class="stapkop">${i < volg.length - 1 ? `<button class="rond vol" data-stap="terug" aria-label="Terug">${I.terug}</button>` : '<span></span>'}<ol class="stippen" aria-label="Stap ${i + 1} van ${volg.length}">${volg.map((_, k) => `<li ${k === i ? 'aria-current="step"' : ''}></li>`).join('')}</ol><span></span></header>`;
  const lijf = {
    welkom: () => `<h1>Welkom in het Sjoelcafé</h1><p>Henk en zijn buren tellen je score en vieren elke beurt met je mee. Zelfs de slechte.</p><button class="hoofd" data-stap="naam">Kom binnen</button>`,
    naam: () => `<h1>${S.spelers.length ? 'Wie komt erbij?' : 'Hoe heet je?'}</h1><form id="nf"><input type="text" id="nm" maxlength="16" autocomplete="off" autocapitalize="words" enterkeyhint="next" aria-label="Naam" placeholder="Je naam" value="${esc(p.naam)}"><button class="hoofd">Verder</button></form>`,
    gezicht: () => `<h1>Kom op de schijf, ${esc(p.naam)}</h1>${kiezer(p)}<button class="hoofd" data-stap="verder">Mooi zo</button>`,
    uitleg: () => `<h1>Zo telt het</h1><p id="ul" aria-live="polite">Een schijf in elk vak is een setje van 20 punten. Tik ze alle vier aan.</p><div class="mini">${VAK.map(v => `<button data-mini="${v}" aria-pressed="false" aria-label="Schijf in vak ${v}"><b>${v}</b><img src="icons/schijf.webp" alt=""></button>`).join('')}</div><button class="hoofd" data-stap="verder" id="uk">Snap ik al</button>`,
    klaar: () => `<div class="welkomst">${schijf(p, 'groot draai')}<h1>Welkom, ${esc(p.naam)}!</h1><p>${['Henk heeft je stoel al warm gehouden.', 'Henk zwaait. Hij is blij met elk bezoek.', 'Je schijf ligt klaar bij poort 1.'][S.spelers.length % 3]}</p></div><button class="hoofd" data-stap="af">Klaar om te sjoelen</button>${S.spelers.length < 8 ? '<button class="tekst breed" data-stap="nog">Nog iemand erbij</button>' : ''}`,
  }[s.n]();
  app.innerHTML = `<main class="thuis"><section class="paneel glas stap" data-glas>${kopje}<div class="stapin">${lijf}</div></section></main>`;
  if (s.n === 'naam') { $('#nf').onsubmit = e => { e.preventDefault(); p.naam = $('#nm').value.trim() || `Speler ${S.spelers.length + 1}`; s.n = 'gezicht'; geluid.speel('tok'); kennis(); }; $('#nm').focus({preventScroll: true}); }
  if (s.n === 'gezicht') kiezerAan(p); if (s.n === 'klaar') { geluid.speel('klaar'); }
}
function naarStap(k) {
  const s = stap, volg = ['naam', 'gezicht', ...(S.uitleg ? [] : ['uitleg']), 'klaar'], i = volg.indexOf(s.n); geluid.speel('tok');
  const bij = () => { if (!s.erin) { S.spelers.push(s.p); s.erin = 1; if (!bewaar()) { delete S.fotos[s.p.foto]; delete s.p.foto; bewaar(); meld('De selfie paste niet meer in de opslag'); } } };
  if (k === 'naam') s.n = 'naam'; else if (k === 'terug') { if (i <= 0) { if (S.spelers.length) { stap = null; camUit(); return teken(); } s.n = 'welkom'; } else s.n = volg[i - 1]; }
  else if (k === 'verder') { const w = s.n === 'uitleg'; s.n = volg[i + 1]; if (s.n === 'klaar') bij(); if (w) { S.uitleg = true; bewaar(); } }
  else if (k === 'nog') { stap = {n: 'naam'}; } else if (k === 'af') { stap = null; tab = 'spelen'; camUit(); return teken(); } kennis();
}
/** gezicht kiezen: selfie, foto of een bewoner */
const kiezer = p => `<div class="kiezer"><div class="spiegel"><span class="schijf groot"><img id="gz" src="${gezicht(p)}" alt="Jouw schijf"><video id="vid" muted playsinline hidden></video><b id="aftel" aria-live="assertive"></b></span></div><div class="kzr"><button type="button" class="knop" id="selfie">${I.camera}<span>Maak een selfie</span></button><label class="rond vol" aria-label="Kies een foto">${I.fotos}<input type="file" id="fb" accept="image/*" hidden></label></div><div class="koppen" role="group" aria-label="Of kies een buur">${KOPPEN.map(k => `<button type="button" data-kop="${k}" aria-pressed="${!p.foto && k === p.kop}" aria-label="${NAMEN[k]}"><img src="${kop(k)}" alt=""></button>`).join('')}</div><p class="klein" id="kt">Je selfie blijft op dit apparaat.</p></div>`;
function kiezerAan(p) {
  const vid = $('#vid'), im = $('#gz'), kn = $('#selfie'), lab = $('span', kn), tx = $('#kt'), zet = url => { const id = 'f' + Date.now().toString(36); S.fotos[id] = url; p.foto = id; im.src = url; im.hidden = false; vid.hidden = true; lab.textContent = 'Nieuwe selfie'; $$('[data-kop]').forEach(b => b.setAttribute('aria-pressed', false)); im.parentNode.classList.remove('plof'); void im.offsetWidth; im.parentNode.classList.add('plof'); geluid.speel('plop'); };
  if (p.foto) lab.textContent = 'Nieuwe selfie';
  kn.onclick = async () => {
    if (cam?.tel) return; if (!cam) { lab.textContent = 'Camera starten'; try { const c = await camera(vid); if (!document.contains(vid)) return c.stop(); cam = c; vid.hidden = false; im.hidden = true; lab.textContent = 'Klik'; tx.textContent = 'Kijk in de camera en tik op Klik.'; } catch (e) { lab.textContent = 'Maak een selfie'; tx.textContent = e.name === 'NotAllowedError' ? 'De camera staat uit voor deze site. Kies een foto, of zet hem aan bij de instellingen van Safari.' : 'Geen camera gevonden. Kies een foto of een buur.'; } return; }
    cam.tel = 1; for (const n of [3, 2, 1]) { if (!cam) return; const a = $('#aftel'); a.textContent = n; a.classList.remove('tik'); void a.offsetWidth; a.classList.add('tik'); geluid.speel('tok'); await wacht(620); } if (!cam) return; $('#aftel').textContent = ''; const url = cam.maak(); camUit(); zet(url); tx.textContent = 'Deze komt ook op de schijf die Henk vasthoudt.';
  };
  $('#fb').onchange = async e => { const f = e.target.files[0]; if (!f) return; camUit(); try { zet(await uitBestand(f)); } catch { tx.textContent = 'Deze foto kan ik niet openen. Probeer een andere.'; } };
  $$('[data-kop]').forEach(b => b.onclick = () => { camUit(); p.kop = b.dataset.kop; delete p.foto; vid.hidden = true; im.hidden = false; im.src = kop(p.kop); lab.textContent = 'Maak een selfie'; $$('[data-kop]').forEach(q => q.setAttribute('aria-pressed', q === b)); geluid.speel('tok'); });
}
function spelerVel(i) {
  const p = {...S.spelers[i]}; open(`<header><h2>${esc(p.naam)}</h2>${dicht}</header><form><input type="text" id="nm" maxlength="16" autocomplete="off" autocapitalize="words" enterkeyhint="done" aria-label="Naam" value="${esc(p.naam)}">${kiezer(p)}<button class="hoofd">Bewaar</button><button type="button" class="tekst breed weg" data-weg>Haal weg</button></form>`); kiezerAan(p);
  const klaar = () => { if (!bewaar()) meld('De selfie paste niet meer in de opslag'); vel.close(); teken(); }; $('[data-weg]', vel).onclick = () => { S.spelers.splice(i, 1); klaar(); };
  $('form', vel).onsubmit = e => { e.preventDefault(); p.naam = $('#nm').value.trim() || p.naam; S.spelers[i] = p; klaar(); };
}
const dicht = `<button class="rond vol" data-dicht aria-label="Sluiten">${I.x}</button>`;
function open(h) { vel.onclick = null; vel.classList.remove('uit'); vel.innerHTML = `<div class="vin">${h}</div>`; if (!vel.open) vel.showModal(); vel.scrollTop = 0; }
vel.addEventListener('close', camUit); vel.addEventListener('click', e => { const r = vel.getBoundingClientRect(); if (e.target.closest('[data-dicht]') || (e.target === vel && (e.clientY < r.top || e.clientX < r.left || e.clientX > r.right))) vel.close(); });
{ let y0 = null; vel.addEventListener('pointerdown', e => { if (e.clientY - vel.getBoundingClientRect().top < 40 && !e.target.closest('button')) { y0 = e.clientY; vel.setPointerCapture(e.pointerId); } }); vel.addEventListener('pointermove', e => { if (y0 !== null) vel.style.translate = `0 ${Math.max(0, e.clientY - y0)}px`; }); const w = e => { if (y0 === null) return; const d = e.clientY - y0; y0 = null; vel.style.translate = ''; if (d > 90) vel.close(); }; vel.addEventListener('pointerup', w); vel.addEventListener('pointercancel', w); }

// ---------- spelen
const totaal = p => p.beurten.reduce((a, b) => a + b.score, 0);
const stand = (sp, nu = -1) => `<ol class="stand">${sp.spelers.map((p, i) => ({p, i})).sort((a, b) => nu >= 0 ? a.i - b.i : totaal(b.p) - totaal(a.p)).map(({p, i}) => `<li ${i === nu ? 'aria-current="true"' : ''}>${schijf(p)}<div><strong>${esc(p.naam)}</strong><small>${p.beurten.length ? p.beurten.map(b => b.score).join('  ') : 'Nog niet geweest'}</small></div><em>${totaal(p)}</em></li>`).join('')}</ol>`;
function spel() {
  const g = S.spel, p = g.spelers[g.aan];
  app.innerHTML = `<main class="spel"><div class="balk"><button class="rond glas" id="meer" aria-label="Stand en opties">${I.meer}</button><p>Beurt ${p.beurten.length + 1} van ${g.beurten}</p><button class="rond glas" id="stil" aria-label="Geluid" aria-pressed="${!S.stil}">${S.stil ? I.stil : I.geluid}</button></div>
  <aside class="zij"><h2>Stand</h2>${stand(g, g.aan)}</aside>
  <div class="midden"><div class="nu">${schijf(p)}<div><h1>${esc(p.naam)}</h1><p id="info" aria-live="polite"></p></div><output id="sc" class="rollen" aria-label="0"></output></div>
  <div class="bakhouder"><div class="bakblok"><div class="bak"><picture><source media="(orientation:portrait)" srcset="assets/bak_p.webp"><img class="hout" src="assets/bak.webp" alt=""></picture><div class="vakken">${VAK.map((v, i) => `<button class="vak" data-v="${i}"><b></b><div class="stapel"></div></button>`).join('')}</div></div><div class="minnen">${VAK.map((v, i) => `<button class="rond" data-m="${i}" aria-label="Eén schijf uit vak ${v} halen">${I.min}</button>`).join('')}</div></div></div></div>
  <div class="voet"><button class="hoofd" id="klaar"><i class="vul"></i><span></span></button></div></main>`;
  werkBij();
}
function tip(n) { // wat levert nu het meeste op?
  const t = som(n), s = sets(n), over = SCHIJVEN - t; if (!t) return S.spel.spelers.some(p => p.beurten.length) ? 'Tik voor één, veeg omhoog voor meer' : 'Tik per schijf, of veeg omhoog'; if (!over) return 'Alle 30 binnen'; const mis = VAK.filter((_, i) => n[i] === s), st = `${s} ${s === 1 ? 'setje' : 'setjes'}`;
  return mis.length === 1 ? `${st}, nog één in vak ${mis[0]}` : `${st}, nog ${over} over`;
}
function werkBij(nieuw = -1) {
  const n = S.spel.n, t = som(n); rol($('#sc'), punten(n)); $('#info').textContent = tip(n); $('#klaar').style.setProperty('--v', t / SCHIJVEN); $('#klaar span').textContent = t ? 'Beurt klaar' : 'Niets geraakt'; $('#klaar').classList.toggle('stilte', !t);
  $$('.vak').forEach((b, i) => {
    b.dataset.n = n[i]; const c = $('b', b); if (c.textContent !== String(n[i])) { c.textContent = n[i]; if (i === nieuw) { c.classList.remove('tik'); void c.offsetWidth; c.classList.add('tik'); } } b.setAttribute('aria-label', `Vak ${VAK[i]}, ${n[i]} schijven. Tik voor één erbij`); const st = $('.stapel', b);
    while (st.children.length > n[i]) st.lastChild.remove();
    while (st.children.length < n[i]) { const k = st.children.length, m = new Image(); m.src = 'assets/schijf.webp'; m.alt = ''; m.style.cssText = `left:${k % 2 ? 53 + (k * 7 % 3) : 1 + (k * 5 % 3)}%;--dx:${k % 2 ? -40 : 40}%;bottom:${(k >> 1) * 2.2}cqw;z-index:${k}`; if (i === nieuw) m.className = 'nieuw'; st.append(m); }
  }); $$('[data-m]').forEach((b, i) => b.disabled = !n[i]);
}
function zetVak(i, v, m = i) { const n = S.spel.n, max = SCHIJVEN - som(n) + n[i], w = Math.max(0, Math.min(max, v)); if (w === n[i]) { if (v > max) meld('Alle 30 schijven liggen al in een vak'); return; } const op = w > n[i]; n[i] = w; geluid.speel(op ? 'tok' : 'terug'); bewaar(); werkBij(op ? m : -1); }
{ let v = null; // tik is één schijf, vegen telt door
  app.addEventListener('pointerdown', e => { const b = e.target.closest('.vak'); if (!b || !e.isPrimary || e.button) return; e.preventDefault(); const i = +b.dataset.v; v = {i, y: e.clientY, n0: S.spel.n[i], veeg: false}; try { b.setPointerCapture(e.pointerId); } catch {} zetVak(i, v.n0 + 1); });
  app.addEventListener('pointermove', e => { if (!v || !e.isPrimary) return; const d = v.y - e.clientY; if (!v.veeg && Math.abs(d) > 14) v.veeg = true; if (v.veeg) zetVak(v.i, v.n0 + (d > 0 ? 1 + Math.floor(d / 17) : -Math.floor(-d / 17))); });
  const los = () => v = null; app.addEventListener('pointerup', los); app.addEventListener('pointercancel', los); }
app.addEventListener('keydown', e => { const b = e.target.closest('.vak'); if (!b) return; const i = +b.dataset.v, k = {Enter: 1, ' ': 1, ArrowUp: 1, ArrowDown: -1}[e.key]; if (k) { e.preventDefault(); zetVak(i, S.spel.n[i] + k); } });

function einde() {
  const g = S.spel, r = [...g.spelers].sort((a, b) => totaal(b) - totaal(a)), top = totaal(r[0]), win = r.filter(p => totaal(p) === top), po = [[r[1], 'twee'], [r[0], 'een'], [r[2], 'drie']];
  const kopje = r.length === 1 ? `Mooi gesjoeld, ${esc(r[0].naam)}` : win.length > 1 ? `Gelijkspel: ${win.map(p => esc(p.naam)).join(' en ')}` : `${esc(r[0].naam)} wint`;
  app.innerHTML = `<main class="scherm slot"><div class="kolom"><h1>${kopje}</h1><div class="podium ${['', 'solo', 'duo'][r.length] || ''}">${po.map(([p, k]) => p ? `<div class="${k}">${schijf(p)}<strong>${esc(p.naam)}</strong><div class="blok">${totaal(p)}</div></div>` : '').join('')}</div>${stand(g)}</div></main><div class="onderbalk"><button class="rond glas" id="deel" aria-label="Uitslag delen">${I.deel}</button><button class="hoofd" id="weer">Nog een keer</button><button class="rond glas" id="stop" aria-label="Naar het begin">${I.x}</button></div>`; geluid.speel('fanfare');
}
async function deel() { const g = S.spel, t = `Sjoelcafé\n${[...g.spelers].sort((a, b) => totaal(b) - totaal(a)).map((p, i) => `${i + 1}. ${p.naam}: ${totaal(p)} (${p.beurten.map(b => b.score).join(', ')})`).join('\n')}`; try { if (navigator.share) await navigator.share({text: t}); else { await navigator.clipboard.writeText(t); meld('Uitslag gekopieerd'); } } catch {} }
function records() {
  const d = new Intl.DateTimeFormat('nl-NL', {day: 'numeric', month: 'long'}), r = [...S.records].sort((a, b) => b.score - a.score), pp = Object.values(r.reduce((a, x) => { const k = x.naam.toLowerCase(), q = a[k] ??= {naam: x.naam, best: x, n: 0, s: 0}; q.n++; q.s += x.score; return a; }, {})), wie = n => S.spelers.find(p => p.naam.toLowerCase() === n.toLowerCase()) || {kop: 'henk'};
  app.innerHTML = `<main class="scherm"><div class="kolom"><h1>Records</h1>${r.length ? `${seg('rec', [['beurten', 'Beste beurten'], ['spelers', 'Per speler']], reclijst, 'Soort records')}<ol class="records">${reclijst === 'beurten' ? r.slice(0, 25).map((x, i) => `<li><i>${i + 1}</i><div><strong>${esc(x.naam)}</strong><small>${d.format(new Date(x.op))}, vakken ${x.n.join(' ')}</small></div><em>${x.score}</em></li>`).join('') : pp.map(q => `<li class="met">${schijf(wie(q.naam))}<div><strong>${esc(q.naam)}</strong><small>${q.n} ${q.n === 1 ? 'beurt' : 'beurten'}, gemiddeld ${Math.round(q.s / q.n)}</small></div><em>${q.best.score}</em></li>`).join('')}</ol>` : `<div class="leegte"><img src="icons/schijf.webp" alt=""><h2>Nog geen scores</h2><p>Je beste beurten komen hier te staan.</p></div>`}</div></main>`; segs(app, (_, v) => { reclijst = v; setTimeout(records, 260); });
}
function film() {
  app.innerHTML = `<main class="scherm"><div class="kolom breed"><h1>Filmpjes</h1><p class="uitleg">${new Set(S.gezien).size} van de 14 verdiend met sjoelen. Bekijken mag altijd.</p><div class="films">${REGELS.map(([id, r]) => `<button data-film="${id}"><span class="still"><img src="assets/f_${id}.webp" alt="" loading="lazy">${S.gezien.includes(id) ? `<i aria-label="Verdiend">${I.vink}</i>` : ''}</span><strong>${TITELS[id]}</strong><small>${r}</small></button>`).join('')}</div></div></main>`;
}

// ---------- spelverloop
function begin() { S.spel = {spelers: S.spelers.map(p => ({...p, beurten: []})), beurten: S.beurten, aan: 0, n: [0, 0, 0, 0]}; bewaar(); wakker(); vooraf(); geluid.speel('klaar'); teken(); }
function heropen() { const g = S.spel; g.klaar = false; g.aan = (g.aan - 1 + g.spelers.length) % g.spelers.length; const q = g.spelers[g.aan], b = q.beurten.pop(); g.n = [...b.n]; const i = S.records.findIndex(r => r.naam === q.naam && r.score === b.score && String(r.n) === String(b.n)); if (i >= 0) S.records.splice(i, 1); bewaar(); meld(`De beurt van ${q.naam} staat weer open`); }
function afronden(bonus, bron) {
  const g = S.spel, p = g.spelers[g.aan], n = [...g.n], score = punten(n) + bonus, vorig = best(p.naam), record = vorig > 0 && score > vorig, k = kies(n, record);
  p.beurten.push({n, score}); S.records.push({naam: p.naam, score, n, op: Date.now()}); S.records.sort((a, b) => b.score - a.score); if (S.records.length > 300) S.records.length = 300; S.gezien = [...new Set([...S.gezien, k.id])];
  g.n = [0, 0, 0, 0]; g.aan = (g.aan + 1) % g.spelers.length; g.klaar = g.spelers.every(q => q.beurten.length >= g.beurten); bewaar();
  if (!S.film) { meld(`${p.naam}: ${score} punten${record ? ', een record!' : ''}`); geluid.speel('klaar'); return teken(); }
  vertoon(k.id, {...k, score, speler: p, info: record ? 'Persoonlijk record' : `${sets(n)} ${sets(n) === 1 ? 'setje' : 'setjes'}, totaal ${totaal(p)}`, verder: g.klaar ? 'Naar de uitslag' : g.spelers.length > 1 ? `Nu ${g.spelers[g.aan].naam}` : 'Volgende beurt', fout: true}, teken, bron);
}
function bonusVel() {
  const b = [0, 0]; open(`<header><h2>148! Alles binnen</h2>${dicht}</header><p>Voor elke ronde die je overhield, mag je één schijf opnieuw gooien. In welk vak kwam die?</p>${[0, 1].map(i => `<div class="bonus"><span>Extra worp ${i + 1}</span>${seg(i, [[0, 'Geen'], [2, 2], [3, 3], [4, 4], [1, 1]], 0, `Extra worp ${i + 1}`)}</div>`).join('')}<button class="hoofd" id="bk">Beurt klaar</button>`);
  segs(vel, (i, v) => b[i] = +v); $('#bk').onclick = e => { const m = midden(e.currentTarget); vel.close(); afronden(b[0] + b[1], m); };
}
const schakel = (id, t, aan) => `<label class="wissel"><span>${t}</span><input type="checkbox" role="switch" data-w="${id}" ${aan ? 'checked' : ''}><i></i></label>`;
function menu() {
  const g = S.spel, eerder = g.spelers.some(p => p.beurten.length); open(`<header><h2>Stand</h2>${dicht}</header>${stand(g, g.aan)}<div class="lijst">${schakel('film', 'Filmpje na elke beurt', S.film)}${schakel('geluid', 'Geluid', !S.stil)}</div><div class="lijst"><button data-a="leeg">Vakken leegmaken</button>${eerder ? '<button data-a="terug">Vorige beurt aanpassen</button>' : ''}<button data-a="stop" class="weg">Stop dit spel</button></div>`);
  $$('[data-w]', vel).forEach(w => w.onchange = () => { if (w.dataset.w === 'film') S.film = w.checked; else { S.stil = !w.checked; geluid.zetStil(S.stil); const k = $('#stil'); k.innerHTML = S.stil ? I.stil : I.geluid; k.setAttribute('aria-pressed', !S.stil); } bewaar(); geluid.speel('terug'); });
  vel.onclick = e => { const k = e.target.closest('[data-a]'), a = k?.dataset.a; if (!a) return; if (a === 'leeg') g.n = [0, 0, 0, 0]; if (a === 'terug') heropen(); if (a === 'stop') { if (!k.dataset.zeker) { k.dataset.zeker = 1; k.textContent = 'Tik nog een keer om te stoppen'; return; } S.spel = null; slot?.release?.(); } bewaar(); vel.close(); teken(); };
}
const midden = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
app.addEventListener('click', e => {
  const q = s => e.target.closest(s); let x;
  if (q('.vak') && e.detail === 0 && e.pointerType !== 'touch') return zetVak(+q('.vak').dataset.v, S.spel.n[+q('.vak').dataset.v] + 1);
  if (x = q('[data-stap]')) return naarStap(x.dataset.stap); if (x = q('[data-mini]')) { x.setAttribute('aria-pressed', true); geluid.speel('tok'); if ($$('[data-mini][aria-pressed=false]').length === 0) { $('#ul').textContent = 'Een setje! Dat zijn 20 punten. Schijven die overblijven tellen voor hun eigen vak.'; $('#uk').textContent = 'Duidelijk'; $('.mini').classList.add('setje'); geluid.speel('klaar'); } return; }
  if (q('[data-nieuw]')) { stap = {n: 'naam'}; return teken(); } if (x = q('[data-sp]')) return spelerVel(+x.dataset.sp);
  if (x = q('[data-film]')) { const id = x.dataset.film, vb = {raket: 148, plakboek: 121, netniet: 144, krekels: 0, tafel: 64, deur: 58, vier: 100, vollebak: 78, polonaise: 126, dweil: 108, rondje: 88, klap: 69, koffie: 47, slaap: 23}; return vertoon(id, {score: vb[id], leeg: 3, vol: 3, speler: S.spelers[0], info: REGELS.find(r => r[0] === id)[1], verder: 'Klaar'}, () => {}, midden($('.still', x))); }
  if (x = q('[data-m]')) return zetVak(+x.dataset.m, S.spel.n[+x.dataset.m] - 1); if (q('#go') || q('#weer')) return begin(); if (q('#stop')) { S.spel = null; bewaar(); tab = 'spelen'; return teken(); } if (q('#deel')) return deel();
  if (x = q('#klaar')) return punten(S.spel.n) >= MAX ? bonusVel() : afronden(0, midden(x)); if (q('#meer')) return menu();
  if (x = q('#stil')) { S.stil = !S.stil; geluid.zetStil(S.stil); bewaar(); x.innerHTML = S.stil ? I.stil : I.geluid; x.setAttribute('aria-pressed', !S.stil); }
});

// ---------- animatie: ringen sluiten, titelkaart, ringen openen, film, score
$('#shSluit').innerHTML = I.x; $('#shWeer').innerHTML = I.herhaal; $('#shFout').innerHTML = I.potlood;
const tussen = (ms, f) => new Promise(r => { const t = performance.now(), s = n => { const k = Math.min(1, (n - t) / ms); f(Math.max(0, k)); k < 1 ? requestAnimationFrame(s) : r(); }; requestAnimationFrame(s); });
async function vertoon(id, o, daarna, bron = [innerWidth / 2, innerHeight * .8]) {
  const ik = ++bezig, onder = $('#shOnder'), kaart = $('#kaart'), kalm = rustig(), hier = () => ik === bezig; let A, st, u, R, t = 0, vorig = 0, klaar = false, cues = [], op0 = 0, lang = 0, beeld = 0, maat = ritme, over = false;
  thuisId++; cancelAnimationFrame(thuisRaf); document.body.classList.remove('live'); onder.classList.remove('op'); sh.classList.remove('speelt', 'nood'); sh.hidden = false; $('#shNaam').innerHTML = `${o.speler ? schijf(o.speler) : ''}<span>${esc(o.speler?.naam || 'Voorbeeld')}</span>`; $('#shTitel').textContent = TITELS[id]; $('#shInfo').textContent = o.info || ''; $('#shVerder').textContent = o.verder; $('#shFout').hidden = !o.fout; $('#shWeer').hidden = false; $('#shSluit').hidden = false; $('#shScore').innerHTML = cijfers(o.score).replace(/--c:\d/g, '--c:0');
  const mid = ([x, y]) => u.mid.value.set(x * u.dpr.value, (innerHeight - y) * u.dpr.value), klok = k => k * k * (3 - 2 * k);
  const toon = () => { if (klaar) return; klaar = true; op0 = performance.now(); onder.classList.add('op'); $('#shSluit').hidden = true; setTimeout(() => { [...String(o.score)].forEach((c, i) => $('#shScore').children[i]?.style.setProperty('--c', c)); $('#shScore').setAttribute('aria-label', o.score); }, 160); setTimeout(() => hier() && $('#shVerder').focus({preventScroll: true}), 560); };
  const til = (v = false) => { const k = v ? 1 : klaar ? Math.min(1, (performance.now() - op0) / 620) : 0; st.til((onder.offsetHeight + 10) * .46 * (1 - (1 - k) ** 3)); };
  const lus = n => { if (!hier()) return; raf = requestAnimationFrame(lus); const echt = Math.min(90, Math.max(0, n - vorig)); vorig = n; if (document.hidden) return; meetTempo(echt, st); maat += (echt - maat) * .08; const dt = Math.abs(echt - maat) < maat * .45 ? maat : echt; if (++beeld > 8 && echt > ritme * 1.45) lang++; if (beeld >= 38) { if (lang > 5) st.zakken(); lang = beeld = 0; } t += dt / 1000 * A.tempo(t); while (cues.length && cues[0][0] <= t) geluid.speel(cues.shift()[1]); til(); A.teken(Math.min(t, A.dur + 5)); if (t > A.dur - 1.3) toon(); if (t > A.dur + 5) cancelAnimationFrame(raf); };
  const speel = () => { geluid.stop(); cancelAnimationFrame(raf); t = 0; vorig = performance.now(); cues = [...A.snd]; if (kalm) { til(true); A.teken(A.dur * .8); verf(...st.randen()); toon(); } else raf = requestAnimationFrame(lus); };
  const titel = async () => { kaart.style.color = R.inkt; kaart.innerHTML = `<h2>${TITELS[id].split(' ').map((w, a, l) => `<span class="wd">${[...w].map((c, i) => `<i style="--i:${l.slice(0, a).join('').length + i}">${esc(c)}</i>`).join('')}</span>`).join(' ')}</h2>`; kaart.classList.add('aan'); geluid.speel('sting'); };
  const open_ = async () => { kaart.classList.add('uit'); speel(); sh.classList.add('speelt'); if (!kalm) await tussen(820, k => { if (!over) u.open.value = klok(k); }); u.open.value = 1; kaart.classList.remove('aan', 'uit'); };
  const weg = async heropend => {
    if (!hier()) return; geluid.stop(); $('#shVerder').disabled = true; onder.classList.remove('op'); sh.classList.remove('speelt'); const gaan = () => { bezig++; cancelAnimationFrame(raf); sh.hidden = true; doek.classList.remove('voor'); $('#shVerder').disabled = false; };
    if (!u || kalm) { gaan(); if (heropend) heropen(); daarna(); if (thuisAan()) leef(); else verf(S.spel || tab !== 'spelen' ? GROEN : HOUT); return; }
    mid(midden($('#shVerder'))); u.onder.value = 1; u.open.value = 0; u.dek.value = 0; st.glas = () => []; geluid.speel('plop'); await tussen(460, k => { u.dek.value = klok(k); }); cancelAnimationFrame(raf); if (!hier()) return; if (heropend) heropen(); daarna(); verf(GROEN, GROEN); u.leeg.value = 1; mid([innerWidth / 2, innerHeight * .42]); await tussen(560, k => { u.open.value = klok(k); st.render(true); }); if (!hier()) return; gaan(); u.leeg.value = u.onder.value = 0; if (thuisAan()) leef();
  };
  $('#shVerder').disabled = false; $('#shVerder').onclick = () => weg(false); $('#shFout').onclick = () => weg(true); $('#shSluit').onclick = () => { geluid.stop(); if (A) { over = true; u.open.value = 1; kaart.classList.remove('aan', 'uit'); sh.classList.add('speelt'); cancelAnimationFrame(raf); cues = []; t = Math.max(t, A.dur * .84); vorig = performance.now(); if (kalm) { til(true); A.teken(t); } else raf = requestAnimationFrame(lus); } else { over = true; sh.classList.add('nood'); } toon(); }; $('#shWeer').onclick = async () => { klaar = false; onder.classList.remove('op'); $('#shSluit').hidden = false; [...$('#shScore').children].forEach(c => c.style.setProperty('--c', 0)); speel(); };
  try {
    const m = await drieD(); if (!hier()) return; R = m.REGIE[id]; m.zetFoto(o.speler?.foto ? S.fotos[o.speler.foto] : null); st = m.krijgStage(doek); st.size(); u = st.lens.u; st.glas = () => []; R.kleuren.forEach((c, i) => u.kleur.value[i].set(c)); mid(bron); u.dek.value = 0; u.open.value = 0; u.leeg.value = 0; u.onder.value = 0; st.render(true); doek.classList.add('voor'); geluid.speel('plop');
    if (!kalm) await tussen(520, k => { u.dek.value = klok(k); st.render(true); }); u.dek.value = 1; st.render(true); if (!hier()) return; verf(R.kleuren[3], R.kleuren[3]); await titel(); await wacht(60); const h0 = performance.now(), traag = setTimeout(() => kaart.classList.add('wacht'), 1500), B = await m.bouw(doek, id, o); if (!hier() || !B) return; st.til(0); geluid.bereid(B.snd.map(q => q[1])); await B.klaar(); if (!hier()) return; if (!kalm) verf(...B.randen()); clearTimeout(traag); kaart.classList.remove('wacht'); st.glas = () => sh.hidden || !sh.classList.contains('speelt') ? [] : vlakken([sh]); B.teken(0); A = B; if (over) { sh.classList.remove('nood'); u.open.value = 1; kaart.classList.remove('aan', 'uit'); sh.classList.add('speelt'); t = A.dur * .84; vorig = performance.now(); raf = requestAnimationFrame(lus); return; } await wacht(Math.max(0, (kalm ? 500 : 1050) - (performance.now() - h0))); if (!hier() || klaar) return; await open_();
  } catch (e) { console.error(e); if (!hier()) return; sh.style.setProperty('--still', `url(assets/f_${id}.webp)`); sh.classList.add('nood'); $('#shWeer').hidden = true; toon(); }
}
document.addEventListener('gesturestart', e => e.preventDefault()); addEventListener('resize', () => { nav._zet?.(); $$('.seg').forEach(s => s._zet?.()); });
teken(); if (S.spel) { wakker(); vooraf(); } if (location.protocol === 'https:' || location.hostname === 'localhost') navigator.serviceWorker?.register('sw.js').catch(() => {});

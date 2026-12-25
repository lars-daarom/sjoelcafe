// Vult de bestandslijst van de service worker. Draai na elke wijziging: node gereedschap/maak-sw.mjs
import {readdirSync, readFileSync, writeFileSync} from 'node:fs'; import {createHash} from 'node:crypto';
const map = d => readdirSync(d).filter(f => !f.startsWith('LICENSE')).map(f => `${d}/${f}`), kern = ['index.html', 'app.css', 'manifest.webmanifest', ...map('js'), ...map('lib'), 'icons/schijf.webp', 'icons/icon-180.png', ...map('assets').filter(f => /(groep|kop|schijf|bak|hout\.|beuken\.)/.test(f))], rest = [...map('assets'), ...map('icons')].filter(f => !kern.includes(f) && !f.includes('1024'));
const h = createHash('sha256'); for (const f of [...kern, ...rest]) h.update(f).update(readFileSync(f));
writeFileSync('sw.js', readFileSync('gereedschap/sw.sjabloon.js', 'utf8').replace('__V__', h.digest('hex').slice(0, 10)).replace('__KERN__', JSON.stringify(['./', ...kern])).replace('__REST__', JSON.stringify(rest))); console.log(kern.length, rest.length);

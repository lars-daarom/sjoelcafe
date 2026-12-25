// Spelregels: vier vakken (van links naar rechts 2, 3, 4, 1), 30 schijven, drie rondes per beurt.
export const VAK = [2, 3, 4, 1], SCHIJVEN = 30, MAX = 148;
export const som = n => n.reduce((a, b) => a + b, 0);
export const sets = n => Math.min(...n);
/** elk compleet setje is 20 punten, extra schijven tellen voor hun vak */
export const punten = n => sets(n) * 20 + n.reduce((s, x, i) => s + (x - sets(n)) * VAK[i], 0);
/** Kies de animatie: de bovenste regel die past. */
export const REGELS = [
  ['raket', '148 punten', (n, s) => s >= MAX],
  ['plakboek', 'Persoonlijk record', (n, s, r) => r && s > 0],
  ['netniet', '140 t/m 147 punten', (n, s) => s >= 140],
  ['krekels', 'Geen enkele schijf in een vak', (n, s) => s === 0],
  ['tafel', 'Vak 1 is leeg', n => n[3] === 0],
  ['deur', 'Vak 2, 3 of 4 is leeg', n => sets(n) === 0],
  ['vier', 'Alle vakken precies gelijk', n => n.every(x => x === n[0])],
  ['vollebak', '12 of meer schijven in één vak', n => Math.max(...n) >= 12],
  ['polonaise', '120 t/m 139 punten', (n, s) => s >= 120],
  ['dweil', '100 t/m 119 punten', (n, s) => s >= 100],
  ['rondje', '80 t/m 99 punten', (n, s) => s >= 80],
  ['klap', '60 t/m 79 punten', (n, s) => s >= 60],
  ['koffie', '40 t/m 59 punten', (n, s) => s >= 40],
  ['slaap', '1 t/m 39 punten', () => true],
];
export function kies(n, record = false) {
  const s = punten(n), r = REGELS.find(x => x[2](n, s, record));
  return {id: r[0], reden: r[1], leeg: VAK[n.findIndex((x, i) => x === 0 && i < 3)], vol: VAK[n.indexOf(Math.max(...n))]};
}

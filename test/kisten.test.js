import test from 'node:test';
import assert from 'node:assert/strict';
import { STUFEN, KISTE } from '../gemeinsam/balance.js';
import { chancen, ziehen, wert, direktpreis, erwarteterWert, bisGarantie, TYPEN } from '../gemeinsam/kisten.js';

// Fester Zufall (mulberry32), damit der Test immer gleich läuft
function zufall(a) {
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const nah = (a, b, tol, was) => assert.ok(Math.abs(a - b) <= tol, `${was}: ${a} statt ${b}`);

test('angezeigte Chancen ergeben bei jedem Zählerstand 100 %', () => {
  for (let z = 0; z < KISTE.garantieNach; z++) nah(chancen(z).reduce((a, b) => a + b), 100, 1e-9, `Zähler ${z}`);
});

test('gezogene Stufen entsprechen der Anzeige, bei jedem Zählerstand', () => {
  const r = zufall(1), n = 200000;
  for (let z = 0; z < KISTE.garantieNach; z++) {
    const treffer = STUFEN.map(() => 0);
    for (let i = 0; i < n; i++) treffer[ziehen(z, r).waffe.stufe]++;
    // 5 Standardabweichungen Spielraum; Chance 0 muss genau 0 sein
    chancen(z).forEach((c, i) => nah(treffer[i] / n, c / 100, 5 * Math.sqrt((c / 100) * (1 - c / 100) / n), `Zähler ${z}, ${STUFEN[i].name}`));
  }
});

test('Garantie greift spätestens bei der angekündigten Kiste', () => {
  const r = zufall(2);
  let z = 0, ohne = 0, laengste = 0;
  for (let i = 0; i < 500000; i++) {
    const vorher = bisGarantie(z), erg = ziehen(z, r);
    if (vorher === 1) assert.ok(erg.waffe.stufe >= KISTE.garantieStufe);
    if (erg.waffe.stufe >= KISTE.garantieStufe) { ohne = 0; assert.equal(erg.zaehler, 0); } else { ohne++; assert.equal(erg.zaehler, z + 1); }
    laengste = Math.max(laengste, ohne); z = erg.zaehler;
  }
  assert.equal(laengste, KISTE.garantieNach - 1);
  // Schlimmster Fall: immer der schlechteste Wurf
  z = 0; for (let i = 1; i <= KISTE.garantieNach; i++) { const e = ziehen(z, () => 0); assert.equal(e.waffe.stufe >= KISTE.garantieStufe, i === KISTE.garantieNach); z = e.zaehler; }
});

test('alle Waffen gleich wahrscheinlich, mittlerer Wert stimmt und liegt unter dem Kistenpreis', () => {
  const r = zufall(3), n = 1000000, typen = {};
  for (const z of [0, KISTE.garantieNach - 1]) {
    let summe = 0;
    for (let i = 0; i < n; i++) { const { waffe } = ziehen(z, r); summe += wert(waffe); typen[waffe.typ] = (typen[waffe.typ] ?? 0) + 1; }
    nah(summe / n / erwarteterWert(z), 1, 0.02, 'mittlerer Wert');
  }
  for (const t of TYPEN) nah(typen[t] / (2 * n), 1 / TYPEN.length, 0.003, t);
  let z = 0, summe = 0;
  for (let i = 0; i < n; i++) { const e = ziehen(z, r); summe += wert(e.waffe); z = e.zaehler; }
  console.log(`Mittelwert je Kiste mit Garantie: ${(summe / n).toFixed(0)} bei Preis ${KISTE.preis}`);
  assert.ok(summe / n < KISTE.preis);
});

test('Direktkauf kostet immer mehr, als der Verkauf bringt', () => {
  for (const t of TYPEN) STUFEN.forEach((_, s) => assert.ok(direktpreis(t, s) > wert({ typ: t, stufe: s, zustand: 1 })));
});

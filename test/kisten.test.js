import test from 'node:test';
import assert from 'node:assert/strict';
import { STUFEN, KISTEN } from '../gemeinsam/balance.js';
import { chancen, ziehen, wert, direktpreis, erwarteterWert, bisGarantie, kistenTypen, TYPEN } from '../gemeinsam/kisten.js';

// Fester Zufall (mulberry32), damit der Test immer gleich läuft
function zufall(a) {
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const nah = (a, b, tol, was) => assert.ok(Math.abs(a - b) <= tol, `${was}: ${a} statt ${b}`), IDS = Object.keys(KISTEN), staende = (id) => Array.from({ length: KISTEN[id].garantie?.nach ?? 1 }, (_, i) => i);

test('es gibt mehrere Kisten, jede mit eigenem Namen, Preis und eigenen Chancen', () => {
  assert.ok(IDS.length >= 4); for (const f of ['name', 'preis', 'chancen']) assert.equal(new Set(IDS.map((id) => String(KISTEN[id][f]))).size, IDS.length, f);
});

test('angezeigte Chancen ergeben bei jeder Kiste und jedem Zählerstand 100 %', () => {
  for (const id of IDS) for (const z of staende(id)) { assert.equal(chancen(id, z).length, STUFEN.length); nah(chancen(id, z).reduce((a, b) => a + b), 100, 1e-9, `${id}, Zähler ${z}`); }
});

test('gezogene Stufen entsprechen der Anzeige, bei jeder Kiste und jedem Zählerstand', () => {
  const r = zufall(1), n = 60000;
  for (const id of IDS) for (const z of staende(id)) {
    const treffer = STUFEN.map(() => 0);
    for (let i = 0; i < n; i++) treffer[ziehen(id, z, r).waffe.stufe]++;
    // 5 Standardabweichungen Spielraum; Chance 0 muss genau 0 sein
    chancen(id, z).forEach((c, i) => nah(treffer[i] / n, c / 100, 5 * Math.sqrt((c / 100) * (1 - c / 100) / n), `${id}, Zähler ${z}, ${STUFEN[i].name}`));
  }
});

test('Garantie greift spätestens bei der angekündigten Kiste', () => {
  const r = zufall(2), mit = IDS.filter((id) => KISTEN[id].garantie); assert.ok(mit.length > 0);
  for (const id of mit) {
    const { nach, stufe } = KISTEN[id].garantie; let z = 0, ohne = 0, laengste = 0;
    for (let i = 0; i < 200000; i++) {
      const vorher = bisGarantie(id, z), erg = ziehen(id, z, r);
      if (vorher === 1) assert.ok(erg.waffe.stufe >= stufe);
      if (erg.waffe.stufe >= stufe) { ohne = 0; assert.equal(erg.zaehler, 0); } else { ohne++; assert.equal(erg.zaehler, z + 1); }
      laengste = Math.max(laengste, ohne); z = erg.zaehler;
    }
    assert.ok(laengste <= nach - 1);
    z = 0; for (let i = 1; i <= nach; i++) { const e = ziehen(id, z, () => 0); assert.equal(e.waffe.stufe >= stufe, i === nach); z = e.zaehler; } // immer der schlechteste Wurf
  }
});

test('Waffenarten einer Kiste sind gleich wahrscheinlich, andere kommen nicht vor', () => {
  const r = zufall(3), n = 100000;
  for (const id of IDS) { const typen = {}; for (let i = 0; i < n; i++) { const { waffe } = ziehen(id, 0, r); typen[waffe.typ] = (typen[waffe.typ] ?? 0) + 1; } assert.deepEqual(Object.keys(typen).sort(), [...kistenTypen(id)].sort(), id); for (const t of kistenTypen(id)) nah(typen[t] / n, 1 / kistenTypen(id).length, 0.008, `${id} ${t}`); }
  assert.deepEqual(kistenTypen('jahrmarkt'), TYPEN); assert.deepEqual(kistenTypen('automatik'), ['automatik']);
});

test('mittlerer Wert stimmt mit der Anzeige und liegt auch mit Garantie unter dem Preis', () => {
  const r = zufall(4), n = 200000;
  for (const id of IDS) {
    let summe = 0; for (let i = 0; i < n; i++) summe += wert(ziehen(id, 0, r).waffe); nah(summe / n / erwarteterWert(id, 0), 1, 0.03, `${id}: mittlerer Wert`);
    let z = 0; summe = 0; for (let i = 0; i < n; i++) { const e = ziehen(id, z, r); summe += wert(e.waffe); z = e.zaehler; }
    const anteil = summe / n / KISTEN[id].preis; assert.ok(anteil > 0.65 && anteil < 0.92, `${id}: im Schnitt ${(anteil * 100).toFixed(0)} % des Preises`);
  }
});

test('Direktkauf kostet immer mehr, als der Verkauf bringt', () => {
  for (const t of TYPEN) STUFEN.forEach((_, s) => assert.ok(direktpreis(t, s) > wert({ typ: t, stufe: s, zustand: 1 })));
});

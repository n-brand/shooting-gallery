import test from 'node:test';
import assert from 'node:assert/strict';
import { WAFFEN, STUFEN, FORMEN } from '../gemeinsam/balance.js';
import { ziehen, TYPEN } from '../gemeinsam/kisten.js';
import { formenFuer, formVon, werteVon, eigenheiten } from '../gemeinsam/formen.js';

const LEGENDAER = STUFEN.length - 1;
function zufall(a) {
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

test('jede Waffenart hat in jeder Stufe mindestens vier Ausführungen', () => {
  for (const t of TYPEN) STUFEN.forEach((s, i) => assert.ok(formenFuer(t, i).length >= 4, `${t} ${s.name}: ${formenFuer(t, i)}`));
});

test('legendäre Ausführungen gibt es in keiner tieferen Stufe', () => {
  for (const t of TYPEN) for (const f of formenFuer(t, LEGENDAER)) assert.deepEqual(FORMEN[f].stufen, [LEGENDAER], f);
});

test('Namen sind eindeutig', () => {
  const namen = Object.values(FORMEN).map((f) => f.name);
  assert.equal(new Set(namen).size, namen.length);
});

test('Kisten liefern nur passende Ausführungen, innerhalb von Art und Stufe alle gleich oft', () => {
  const r = zufall(7), n = 600000, treffer = {}, gruppe = {};
  for (let i = 0; i < n; i++) {
    const { waffe: w } = ziehen(9, r), g = `${w.typ} ${w.stufe}`; // Zähler 9: nur Selten und besser, darum genug Legendäre
    assert.ok(formenFuer(w.typ, w.stufe).includes(w.form), `${g}: ${w.form}`);
    treffer[`${g} ${w.form}`] = (treffer[`${g} ${w.form}`] ?? 0) + 1; gruppe[g] = (gruppe[g] ?? 0) + 1;
  }
  for (const t of TYPEN) for (const s of [2, 3, 4]) {
    const formen = formenFuer(t, s), p = 1 / formen.length, m = gruppe[`${t} ${s}`];
    for (const f of formen) assert.ok(Math.abs((treffer[`${t} ${s} ${f}`] ?? 0) / m - p) < 5 * Math.sqrt((p * (1 - p)) / m), `${t} ${s} ${f}`);
  }
});

test('Waffen ohne oder mit fremder Ausführung gelten als Grundform ihrer Art', () => {
  assert.equal(formVon({ typ: 'schrotflinte', stufe: 4, zustand: 1 }), 'schrotflinte');
  assert.equal(formVon({ typ: 'schrotflinte', stufe: 1, zustand: 1, form: 'gibtsnicht' }), 'schrotflinte');
  assert.equal(formVon({ typ: 'schrotflinte', stufe: 1, zustand: 1, form: 'revolver' }), 'schrotflinte');
  assert.equal(formVon({ typ: 'pistole', stufe: 1, zustand: 1, form: 'revolver' }), 'revolver');
});

test('eine Ausführung ändert nur ihre eigenen Werte, der Rest kommt von der Waffenart', () => {
  const w = werteVon('revolver');
  assert.equal(w.magazin, 6); assert.equal(w.name, 'Revolver');
  assert.equal(w.reichweite, WAFFEN.pistole.reichweite); assert.equal(w.wert, WAFFEN.pistole.wert);
  assert.equal(WAFFEN.pistole.magazin, 12);
});

test('Granatwerfer-Ausführungen behalten alle Angaben zur Granate', () => {
  for (const f of Object.keys(FORMEN).filter((x) => FORMEN[x].typ === 'granatwerfer')) {
    const g = werteVon(f).granate; for (const k of Object.keys(WAFFEN.granatwerfer.granate)) assert.ok(g[k] > 0, `${f}.${k}`);
  }
});

test('Eigenheiten beschreiben genau die Abweichungen von der Grundform', () => {
  assert.deepEqual(eigenheiten('pistole'), []);
  const e = eigenheiten('revolver'); assert.ok(e.includes('6 Schuss')); assert.ok(e.includes('schiesst langsamer')); assert.ok(!e.includes('Dauerfeuer'));
  assert.ok(eigenheiten('neonviper').includes('Dauerfeuer'));
  for (const f of Object.keys(FORMEN)) if (f !== FORMEN[f].typ) assert.ok(eigenheiten(f).length > 0, `${f} spielt sich gleich wie die Grundform`);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { WAFFEN, STUFEN, FORMEN, DESIGNS } from '../gemeinsam/balance.js';
import { ziehen, TYPEN } from '../gemeinsam/kisten.js';
import { formenFuer, formVon, waffeVon, nameVon, designName, werteVon, bezeichnung, eckdaten, designsFuer, designVon } from '../gemeinsam/formen.js';

const LEGENDAER = STUFEN.length - 1, NORMALE = Object.keys(FORMEN).filter((f) => FORMEN[f].stufen.includes(0));
function zufall(a) {
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

test('jede Waffenart hat in jeder Stufe mindestens vier Waffen', () => {
  for (const t of TYPEN) STUFEN.forEach((s, i) => assert.ok(formenFuer(t, i).length >= 4, `${t} ${s.name}: ${formenFuer(t, i)}`));
});

test('legendäre Waffen gibt es in keiner tieferen Stufe', () => {
  for (const t of TYPEN) for (const f of formenFuer(t, LEGENDAER)) assert.deepEqual(FORMEN[f].stufen, [LEGENDAER], f);
});

test('Namen von Waffen und Designs sind eindeutig', () => {
  for (const liste of [FORMEN, DESIGNS]) { const namen = Object.values(liste).map((f) => f.name); assert.equal(new Set(namen).size, namen.length); }
});

test('jede Waffe hat eine genaue Bezeichnung mit der Magazingrösse aus der Balance', () => {
  assert.equal(bezeichnung('automatik'), 'Maschinenpistole, 30-Schuss-Magazin');
  assert.equal(bezeichnung('mg34'), 'Maschinengewehr, 300-Schuss-Gurt');
  assert.equal(bezeichnung('revolver'), 'Trommelrevolver, 6-Schuss-Trommel');
  for (const f of Object.keys(FORMEN)) assert.match(bezeichnung(f), new RegExp(`^[A-ZÄÖÜ][^,]+, .*\\b${werteVon(f).magazin}\\b`), f);
});

test('legendäre Waffen sind Designs einer normalen Waffe und tragen deren Bezeichnung', () => {
  const gold = { typ: 'pistole', form: 'goldrausch', stufe: 4, zustand: 1 }; assert.equal(nameVon(gold), 'Revolver'); assert.equal(designName(gold), 'Goldrausch'); assert.equal(bezeichnung('goldrausch'), 'Trommelrevolver, 8-Schuss-Trommel');
  assert.equal(nameVon({ typ: 'schrotflinte', form: 'haifisch', stufe: 4 }), 'Schrotflinte'); assert.equal(nameVon({ typ: 'scharfschuetzengewehr', form: 'zuckerstange', stufe: 4 }), 'Scharfschützengewehr');
  assert.equal(designName({ typ: 'pistole', form: 'revolver', design: 'waldtarn', stufe: 2 }), DESIGNS.waldtarn.name); assert.equal(waffeVon(gold), 'revolver'); assert.equal(waffeVon({ typ: 'pistole', form: 'revolver' }), 'revolver');
  for (const t of TYPEN) for (const f of formenFuer(t, LEGENDAER)) { const b = FORMEN[FORMEN[f].basis]; assert.ok(b && b.typ === t && b.stufen.includes(0), f); }
});

test('legendäre Waffen übernehmen die Werte ihrer normalen Waffe', () => {
  const r = werteVon('revolver'), g = werteVon('goldrausch'); assert.equal(g.streuungZiel, r.streuungZiel); assert.equal(g.nachladen, r.nachladen); assert.ok(g.magazin > r.magazin);
  assert.equal(werteVon('vulkan').granate.tempo, werteVon('handmoerser').granate.tempo); assert.ok(werteVon('vulkan').granate.radius > werteVon('handmoerser').granate.radius);
});

test('Eckdaten rechnen aus denselben Werten, mit denen das Spiel schiesst', () => {
  const d = Object.fromEntries(eckdaten('automatik')); assert.equal(d.Magazin, '30 Schuss'); assert.equal(d.Feuerrate, `${Math.round(60 / WAFFEN.automatik.takt)} pro Minute`); assert.equal(d.Nachladen, '2,0 s');
  assert.equal(Object.fromEntries(eckdaten('schrotflinte')).Kugeln, '10 je Schuss'); assert.equal(Object.fromEntries(eckdaten('granatwerfer')).Explosion, '4,2 m Umkreis');
  assert.equal(d.Kugeln, undefined); assert.equal(d.Explosion, undefined); assert.equal(Object.fromEntries(eckdaten('pistole')).Nachladen, '1,15 s'); // nicht auf 1,1 gerundet
});

test('jede Stufe bis Episch hat eigene Designs, Gewöhnliche gibt es nur ab Werk', () => {
  assert.deepEqual(designsFuer(0), ['werk']); for (const s of [1, 2, 3]) assert.ok(designsFuer(s).length >= 4, STUFEN[s].name); assert.deepEqual(designsFuer(LEGENDAER), []);
});

test('Kisten liefern nur passende Waffen und Designs, innerhalb von Art und Stufe alle gleich oft', () => {
  const r = zufall(7), n = 600000, waffen = {}, designs = {}, gruppe = {}, stufen = {};
  for (let i = 0; i < n; i++) {
    const { waffe: w } = ziehen('jahrmarkt', 9, r), g = `${w.typ} ${w.stufe}`; // Zähler 9: nur Selten und besser, darum genug Legendäre
    assert.ok(formenFuer(w.typ, w.stufe).includes(w.form), `${g}: ${w.form}`); if (w.stufe === LEGENDAER) assert.equal(w.design, undefined); else assert.ok(designsFuer(w.stufe).includes(w.design), `${g}: ${w.design}`);
    waffen[`${g} ${w.form}`] = (waffen[`${g} ${w.form}`] ?? 0) + 1; gruppe[g] = (gruppe[g] ?? 0) + 1; designs[w.design] = (designs[w.design] ?? 0) + 1; stufen[w.stufe] = (stufen[w.stufe] ?? 0) + 1;
  }
  const gleich = (zahl, von, p, was) => assert.ok(Math.abs((zahl ?? 0) / von - p) < 5 * Math.sqrt((p * (1 - p)) / von), was);
  for (const t of TYPEN) for (const s of [2, 3, 4]) { const l = formenFuer(t, s); for (const f of l) gleich(waffen[`${t} ${s} ${f}`], gruppe[`${t} ${s}`], 1 / l.length, `${t} ${s} ${f}`); }
  for (const s of [2, 3]) for (const d of designsFuer(s)) gleich(designs[d], stufen[s], 1 / designsFuer(s).length, d);
});

test('Waffen ohne oder mit fremder Form gelten als Grundform ihrer Art', () => {
  assert.equal(formVon({ typ: 'schrotflinte', stufe: 4, zustand: 1 }), 'schrotflinte');
  assert.equal(formVon({ typ: 'schrotflinte', stufe: 1, zustand: 1, form: 'gibtsnicht' }), 'schrotflinte');
  assert.equal(formVon({ typ: 'schrotflinte', stufe: 1, zustand: 1, form: 'revolver' }), 'schrotflinte');
  assert.equal(formVon({ typ: 'pistole', stufe: 1, zustand: 1, form: 'revolver' }), 'revolver');
});

test('Waffen aus alten Spielständen bekommen das Design, das ihrer Stufe entspricht', () => {
  for (const s of [0, 1, 2, 3, 4]) { const d = designVon({ typ: 'pistole', stufe: s, zustand: 1 }); assert.equal(DESIGNS[d].stufe, s, d); }
  assert.equal(designVon({ typ: 'pistole', stufe: 1, design: 'gibtsnicht' }), designVon({ typ: 'pistole', stufe: 1 }));
  assert.equal(designVon({ typ: 'pistole', stufe: 0, design: 'waben' }), 'werk'); assert.equal(designVon({ typ: 'pistole', stufe: 4, form: 'drachenzahn' }), null);
});

test('eine Waffe ändert nur ihre eigenen Werte, der Rest kommt von der Waffenart', () => {
  const w = werteVon('revolver');
  assert.equal(w.magazin, 6); assert.equal(w.name, 'Revolver');
  assert.equal(w.reichweite, WAFFEN.pistole.reichweite); assert.equal(w.wert, WAFFEN.pistole.wert);
  assert.equal(WAFFEN.pistole.magazin, 12);
});

test('Granatwerfer behalten alle Angaben zur Granate', () => {
  for (const f of Object.keys(FORMEN).filter((x) => FORMEN[x].typ === 'granatwerfer')) {
    const g = werteVon(f).granate; for (const k of Object.keys(WAFFEN.granatwerfer.granate)) assert.ok(g[k] > 0, `${f}.${k}`);
  }
});

test('Automatikwaffen schiessen mit Dauerfeuer, die sieben Modelle aus Batverse sind dabei', () => {
  for (const f of Object.keys(FORMEN).filter((x) => FORMEN[x].typ === 'automatik')) assert.equal(werteVon(f).dauerfeuer, true, f);
  assert.deepEqual(NORMALE.filter((f) => FORMEN[f].typ === 'automatik').map((f) => FORMEN[f].name).sort(), ['AKM', 'G36', 'G36C', 'MG34', 'MP5', 'MP7', 'Maschinengewehr']);
});

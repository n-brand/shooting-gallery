import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../lib/three.module.min.js';
import { FORMEN, STUFEN, DESIGNS } from '../gemeinsam/balance.js';
import { werteVon } from '../gemeinsam/formen.js';
import { waffenModell, effektVon } from '../gemeinsam/modelle.js';

const LEGENDAER = STUFEN.length - 1;
// Jede Ausführung einmal in ihrer tiefsten Stufe, dazu die Leihwaffen (ohne eigene Waffe)
const eine = Object.entries(FORMEN).map(([form, F]) => ({ typ: F.typ, stufe: F.stufen[0], zustand: 1, form }));
const bauen = (w) => { const m = waffenModell(w.typ, w); m.updateMatrixWorld(true); return m; };
const kasten = (m) => new THREE.Box3().setFromObject(m);

test('jede Ausführung hat ein eigenes Modell, keine sieht aus wie eine andere', () => {
  const gesehen = new Map();
  for (const w of eine) {
    const m = bauen(w), b = kasten(m); let ecken = 0; m.traverse((o) => { ecken += o.geometry?.attributes.position.count ?? 0; });
    const s = [ecken, ...b.min.toArray(), ...b.max.toArray()].map((x) => x.toFixed(4)).join(); assert.ok(!gesehen.has(s), `${w.form} sieht aus wie ${gesehen.get(s)}`); gesehen.set(s, w.form);
  }
});

test('Modelle haben eine sinnvolle Grösse und keine kaputten Punkte', () => {
  for (const w of eine) {
    const g = kasten(bauen(w)).getSize(new THREE.Vector3());
    assert.ok(g.z > 0.12 && g.z < 1.6 && g.y > 0.1 && g.y < 0.6 && g.x > 0.02 && g.x < 0.5, `${w.form}: ${g.toArray().map((x) => x.toFixed(2))}`);
  }
});

test('die Mündung sitzt vorne am Lauf', () => {
  for (const w of eine) { const m = bauen(w), vorne = kasten(m).min.z, z = m.userData.muendung.z; assert.ok(z < vorne + 0.05 && z > vorne - 0.03, `${w.form}: Mündung ${z}, vorderstes Teil ${vorne.toFixed(3)}`); }
});

test('Zielen und Hüfte lassen die Bildmitte frei', () => {
  const strahl = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0, 0, -1)), frei = (m) => strahl.intersectObject(m, true).filter((t) => !(t.object.material.opacity < 0.3)).length === 0; // durch klares Glas sieht man hindurch
  for (const w of [...eine, { typ: 'pistole' }, { typ: 'schrotflinte' }, { typ: 'automatik' }, { typ: 'granatwerfer' }]) {
    const m = waffenModell(w.typ, w.form ? w : null), u = m.userData, name = w.form ?? `Leihwaffe ${w.typ}`;
    m.position.set(...u.huefte); m.updateMatrixWorld(true); assert.ok(frei(m), `${name}: aus der Hüfte verdeckt`);
    if (werteVon(w.form ?? w.typ).fernrohr) continue; // mit Fernrohr wird die Waffe beim Zielen ausgeblendet
    m.position.set(...u.ziel); m.updateMatrixWorld(true); assert.ok(frei(m), `${name}: beim Zielen verdeckt`);
  }
});

test('Verschluss oder Trommel bewegt sich und gehört zum Modell', () => {
  for (const w of eine) { const m = bauen(w), u = m.userData; let drin = false; m.traverse((o) => { drin ||= o === u.schieber; }); assert.ok(drin, w.form); assert.ok(u.hub > 0 || u.dreh > 0, `${w.form}: weder hub noch dreh`); }
});

test('jede legendäre Ausführung hat eigene Schusseffekte, die anderen keine', () => {
  const spuren = new Set();
  for (const w of eine) {
    const e = effektVon(w); if (w.stufe !== LEGENDAER) { assert.equal(e, null, w.form); continue; }
    assert.ok(Number.isInteger(e.spur) && Number.isInteger(e.blitz) && e.funken.length >= 2, w.form); assert.ok(!spuren.has(e.spur), `${w.form}: Spurfarbe doppelt`); spuren.add(e.spur);
    for (let n = 0; n < 8; n++) for (const [laut, dauer, f1, f2 = f1] of e.klang(n)) assert.ok(laut > 0 && laut <= 1 && dauer > 0 && dauer < 2 && f1 >= 20 && f2 >= 20, `${w.form}: Klang ${n}`);
  }
  assert.equal(effektVon(null), null);
});

test('jedes Design sitzt sichtbar auf jeder normalen Waffe, ab Werk trägt keines', () => {
  const traegt = (form, design) => { const s = new Set(); bauen({ typ: FORMEN[form].typ, form, design, stufe: DESIGNS[design].stufe, zustand: 1 }).traverse((o) => { if (o.material?.userData.design) s.add(o.material.userData.design); }); return [...s]; }, normale = Object.keys(FORMEN).filter((f) => !FORMEN[f].basis), designs = Object.keys(DESIGNS);
  normale.forEach((form, i) => { assert.deepEqual(traegt(form, 'werk'), [], form); for (const d of new Set([designs[1 + (i % (designs.length - 1))], 'waldtarn'])) assert.deepEqual(traegt(form, d), [d], form); }); for (const d of designs.slice(1)) assert.deepEqual(traegt('automatik', d), [d]);
});

test('gebrauchte Waffen sehen matter aus als neue', () => {
  const rau = (zustand) => { let n = 0, s = 0; waffenModell('automatik', { typ: 'automatik', form: 'akm', design: 'marineblau', stufe: 1, zustand }).traverse((o) => { if (o.material?.isMeshStandardMaterial) { n++; s += o.material.roughness; } }); return s / n; }; assert.ok(rau(0.2) > rau(0.6) && rau(0.6) > rau(1));
});

test('Modelle bestehen aus wenigen Teilen, damit Zeichnen schnell bleibt', () => {
  for (const w of eine) { let n = 0; bauen(w).traverse((o) => { if (o.isMesh) n++; }); assert.ok(n <= 200, `${w.form}: ${n} Teile`); }
});

test('bewegte Teile laufen ohne Fehler und lassen die Waffe an ihrem Platz', () => {
  for (const w of eine) {
    const m = bauen(w), u = m.userData; if (!u.leben) continue; const vorher = kasten(m);
    for (let t = 0; t < 12; t += 0.37) { u.leben(t, t % 1, (t * 0.3) % 1); m.updateMatrixWorld(true); const b = kasten(m); assert.ok(b.min.distanceTo(vorher.min) < 0.06 && b.max.distanceTo(vorher.max) < 0.06, `${w.form} bei ${t.toFixed(2)} s`); }
  }
});

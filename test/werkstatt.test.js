import test from 'node:test';
import assert from 'node:assert/strict';
import { WERKSTATT as Z } from '../gemeinsam/balance.js';
import { AUFTRAEGE, berechnen, passt } from '../spiele/werkstatt/auftraege.js';

test('jeder Auftrag ist lösbar, aber nicht mit jeder Waffe', () => {
  let alle = [{}]; for (const [art, t] of Object.entries(Z.teile)) alle = alle.flatMap((w) => Object.keys(t.wahl).map((id) => ({ ...w, [art]: id })));
  assert.ok(AUFTRAEGE.length >= Z.auftraege);
  for (const a of AUFTRAEGE) { const n = alle.filter((w) => passt(berechnen(w), a)).length; console.log(`${a.kunde}: ${n} von ${alle.length} Kombinationen passen`); assert.ok(n > 0 && n < alle.length / 4, `${a.kunde}: ${n}`); }
});

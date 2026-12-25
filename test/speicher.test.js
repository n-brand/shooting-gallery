import test from 'node:test';
import assert from 'node:assert/strict';

// Ersatz für den Browser-Speicher, muss vor dem Laden von speicher.js stehen
const ablage = {};
globalThis.localStorage = { getItem: (k) => ablage[k] ?? null, setItem: (k, v) => { ablage[k] = String(v); } };
const S = await import('../gemeinsam/speicher.js');
const { direktpreis } = await import('../gemeinsam/kisten.js');
const { GELD_MAX } = await import('../gemeinsam/balance.js');

const laden = (stand) => { ablage['waffen-browsergame'] = JSON.stringify(stand); S.neuLaden(); return S.stand; };

test('Direktkauf liefert die gewählte Ausführung und behält sie nach dem Neuladen', () => {
  laden({ geld: 100000 }); const w = S.direktKaufen('pistole', 4, 'drachenzahn');
  assert.equal(w.form, 'drachenzahn'); assert.equal(S.stand.geld, 100000 - direktpreis('pistole', 4));
  S.neuLaden(); assert.equal(S.eigene('pistole').form, 'drachenzahn');
});

test('eine Ausführung, die es in dieser Stufe nicht gibt, kostet nichts und kommt nicht ins Inventar', () => {
  laden({ geld: 100000 }); const vorher = S.stand.waffen.length;
  assert.equal(S.direktKaufen('pistole', 0, 'drachenzahn'), null); assert.equal(S.direktKaufen('pistole', 4, 'revolver'), null);
  assert.equal(S.stand.geld, 100000); assert.equal(S.stand.waffen.length, vorher);
});

test('alte Spielstände ohne Ausführung bleiben unverändert erhalten', () => {
  const alt = { geld: 5, waffen: [{ id: 3, typ: 'granatwerfer', stufe: 4, zustand: 0.8 }], naechsteId: 4, gewaehlt: { granatwerfer: 3 } };
  assert.deepEqual(laden(alt).waffen, alt.waffen); assert.equal(S.eigene('granatwerfer').id, 3);
});

test('unbekannte Ausführung im Spielstand: Waffe bleibt, nur die Ausführung fällt weg', () => {
  const s = laden({ waffen: [{ id: 1, typ: 'pistole', stufe: 2, zustand: 0.5, form: 'gibtsnicht' }, { id: 2, typ: 'pistole', stufe: 1, zustand: 0.5, form: 'revolver' }], gewaehlt: { pistole: 1 } });
  assert.equal(s.waffen.length, 2); assert.equal(s.waffen[0].form, undefined); assert.equal(s.waffen[1].form, 'revolver');
});

test('Kiste legt eine Waffe mit Ausführung ins Inventar', () => {
  laden({ geld: 1000 }); const w = S.kisteOeffnen(() => 0.5);
  assert.ok(typeof w.form === 'string' && w.form.length > 0); assert.equal(S.stand.waffen.at(-1).form, w.form);
});

test('Cheats geben 1000 dazu oder verzehnfachen den Kontostand, beides wird gespeichert', () => {
  laden({ geld: 250 }); S.cheat('plus'); assert.equal(S.stand.geld, 1250);
  S.cheat('mal'); assert.equal(S.stand.geld, 12500); S.neuLaden(); assert.equal(S.stand.geld, 12500);
});

test('auch nach sehr vielen Cheats bleibt der Kontostand eine gültige Zahl', () => {
  laden({ geld: 5 }); for (let i = 0; i < 400; i++) S.cheat('mal'); S.cheat('plus');
  S.neuLaden(); assert.equal(S.stand.geld, GELD_MAX); assert.ok(S.bezahlen(400)); assert.equal(S.stand.geld, GELD_MAX - 400);
});

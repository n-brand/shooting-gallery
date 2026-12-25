import test from 'node:test';
import assert from 'node:assert/strict';

// Ersatz für den Browser-Speicher, muss vor dem Laden von speicher.js stehen
const ablage = {};
globalThis.localStorage = { getItem: (k) => ablage[k] ?? null, setItem: (k, v) => { ablage[k] = String(v); } };
const S = await import('../gemeinsam/speicher.js');
const { direktpreis } = await import('../gemeinsam/kisten.js');
const { GELD_MAX, PLAETZE, FORMEN, KISTEN } = await import('../gemeinsam/balance.js');
const { tagesangebot, wochenangebot } = await import('../gemeinsam/angebote.js');

const laden = (stand) => { ablage['waffen-browsergame'] = JSON.stringify(stand); S.neuLaden(); return S.stand; }, NORMALE = Object.keys(FORMEN).filter((f) => FORMEN[f].stufen.includes(0));
const waffe = (id, form, mehr = {}) => ({ id, typ: FORMEN[form].typ, form, design: 'werk', stufe: 0, zustand: 1, ...mehr });

test('der Laden verkauft nur gewöhnliche Waffen, fabrikneu und ab Werk', () => {
  laden({ geld: 1000 }); const w = S.kaufen('mg34');
  assert.deepEqual({ ...w, id: 0 }, { id: 0, typ: 'automatik', form: 'mg34', design: 'werk', stufe: 0, zustand: 1 }); assert.equal(S.stand.geld, 1000 - direktpreis('automatik', 0));
  laden({ geld: 1e6 }); assert.equal(S.kaufen('drachenzahn'), null); assert.equal(S.kaufen('gibtsnicht'), null); assert.equal(S.stand.geld, 1e6);
});

test('in eine Runde kommen höchstens fünf eigene Waffen mit', () => {
  assert.equal(PLAETZE, 5); laden({ waffen: NORMALE.slice(0, 7).map((f, i) => waffe(i + 1, f)), runde: [] });
  for (let i = 1; i <= 5; i++) assert.equal(S.mitnehmen(i), true); assert.equal(S.mitnehmen(6), false); assert.deepEqual(S.stand.runde, [1, 2, 3, 4, 5]);
  S.weglegen(2); assert.equal(S.mitnehmen(6), true); S.neuLaden(); assert.deepEqual(S.stand.runde, [1, 3, 4, 5, 6]);
});

test('die gleiche Waffe in einem anderen Design tauscht den Platz, statt doppelt mitzukommen', () => {
  laden({ waffen: [waffe(1, 'revolver'), waffe(2, 'automatik'), waffe(3, 'revolver', { stufe: 2, design: 'zebra' })], runde: [1, 2] });
  assert.equal(S.mitnehmen(3), true); assert.deepEqual(S.stand.runde, [3, 2]);
  S.stand.waffen.push({ id: 4, typ: 'pistole', form: 'goldrausch', stufe: 4, zustand: 1 }); assert.equal(S.mitnehmen(4), true); assert.deepEqual(S.stand.runde, [4, 2]); // Goldrausch ist auch ein Revolver
});

test('freie Plätze füllt der Stand mit Leihwaffen, volle nicht', () => {
  laden({ waffen: [waffe(1, 'revolver')], runde: [1] }); const l = S.rundenWaffen(); assert.equal(l.length, 5); assert.equal(l[0].id, 1); assert.ok(l.slice(1).every((w) => w.id === undefined)); assert.deepEqual(l.map((w) => w.typ).sort(), ['automatik', 'granatwerfer', 'pistole', 'scharfschuetzengewehr', 'schrotflinte']);
  laden({ waffen: NORMALE.slice(0, 5).map((f, i) => waffe(i + 1, f)), runde: [1, 2, 3, 4, 5] }); assert.deepEqual(S.rundenWaffen().map((w) => w.id), [1, 2, 3, 4, 5]);
});

test('Granatwerfer stehen in der Runde hinten, damit die Plätze den Tasten im Spiel entsprechen', () => {
  laden({ waffen: [waffe(1, 'vierling'), waffe(2, 'revolver')], runde: [1, 2] }); const l = S.rundenWaffen(); assert.equal(l[0].id, 2); assert.equal(l.at(-1).id, 1); assert.deepEqual(S.standWaffen(false), l.slice(0, -1)); assert.deepEqual(S.standWaffen(true), l);
});

test('Granatwerfer gibt es erst im Finale, dort aber immer', () => {
  const werfer = NORMALE.filter((f) => FORMEN[f].typ === 'granatwerfer'); laden({ waffen: werfer.map((f, i) => waffe(i + 1, f)), runde: werfer.map((_, i) => i + 1) });
  const normal = S.standWaffen(false), finale = S.standWaffen(true); assert.ok(normal.length >= 1 && normal.every((w) => w.typ !== 'granatwerfer')); assert.ok(werfer.every((_, i) => finale.some((w) => w.id === i + 1)));
  laden({ waffen: NORMALE.slice(0, 5).map((f, i) => waffe(i + 1, f)), runde: [1, 2, 3, 4, 5] }); assert.equal(S.standWaffen(false).length, 5); assert.equal(S.standWaffen(true).filter((w) => w.typ === 'granatwerfer').length, 1);
});

test('eine verkaufte Waffe verlässt Inventar und Runde, bleibt aber im Register', () => {
  laden({ geld: 1000, waffen: [], runde: [], register: [] }); const w = S.kaufen('jagdbuechse'); assert.ok(S.stand.runde.includes(w.id)); S.verkaufen(w.id);
  assert.equal(S.stand.waffen.length, 0); assert.deepEqual(S.stand.runde, []); S.neuLaden(); assert.ok(S.gefunden('jagdbuechse', 'werk')); assert.ok(!S.gefunden('jagdbuechse', 'waben')); assert.ok(!S.gefunden('revolver', 'werk'));
});

test('Tages- und Wochenangebot lassen sich je einmal kaufen, am nächsten Tag gibt es neue', () => {
  const heute = new Date(2026, 11, 25, 10), morgen = new Date(2026, 11, 26, 10), [a] = tagesangebot(heute), l = wochenangebot(heute); laden({ geld: 1e6, waffen: [], runde: [] });
  assert.equal(S.angebotKaufen(a).form, a.waffe.form); assert.equal(S.stand.geld, 1e6 - a.preis); assert.equal(S.angebotKaufen(a), null); assert.equal(S.stand.geld, 1e6 - a.preis); S.neuLaden(); assert.ok(S.angebotWeg(a));
  assert.equal(S.angebotKaufen(l).stufe, 4); assert.equal(S.angebotKaufen(l), null); assert.ok(!S.angebotWeg(tagesangebot(morgen)[0])); assert.equal(S.stand.waffen.length, 2);
});

test('zu wenig Geld: das Angebot bleibt offen', () => { const a = wochenangebot(new Date(2026, 11, 25)); laden({ geld: a.preis - 1 }); assert.equal(S.angebotKaufen(a), null); assert.ok(!S.angebotWeg(a)); assert.equal(S.stand.geld, a.preis - 1); });

test('alte Spielstände: Waffen, Auswahl und Fund gehen in Inventar, Runde und Register über', () => {
  const s = laden({ geld: 5, waffen: [{ id: 3, typ: 'granatwerfer', stufe: 4, zustand: 0.8 }, { id: 4, typ: 'pistole', stufe: 2, zustand: 0.5 }, { id: 5, typ: 'pistole', stufe: 0, zustand: 0.5 }], naechsteId: 6, gewaehlt: { granatwerfer: 3, pistole: 4 } });
  assert.deepEqual(s.waffen.map((w) => [w.id, w.stufe, w.zustand]), [[3, 4, 0.8], [4, 2, 0.5], [5, 0, 0.5]]); assert.deepEqual([...s.runde].sort(), [3, 4]); assert.ok(S.gefunden('granatwerfer', 'gold') && S.gefunden('pistole', 'blaustreif') && S.gefunden('pistole', 'werk'));
});

test('kaputte Angaben im Spielstand: die Waffe bleibt, nur Form und Design fallen weg', () => {
  const s = laden({ waffen: [waffe(1, 'pistole', { form: 'gibtsnicht', design: 'auchnicht' }), waffe(2, 'revolver')], runde: [1, 2, 2, 99, 'x'] });
  assert.equal(s.waffen.length, 2); assert.equal(s.waffen[0].form, undefined); assert.equal(s.waffen[0].design, undefined); assert.equal(s.waffen[1].form, 'revolver'); assert.deepEqual(s.runde, [1, 2]);
});

test('Kiste legt eine Waffe mit Form und Design ins Inventar und ins Register', () => {
  laden({ geld: 1000 }); const [w] = S.kistenOeffnen('jahrmarkt', 1, () => 0.5); assert.ok(w.form && w.design); assert.equal(S.stand.waffen.at(-1), w); assert.ok(S.gefunden(w.form, w.design));
});

test('mehrere Kisten auf einmal kosten das Vielfache, zu wenig Geld öffnet keine einzige', () => {
  const { preis } = KISTEN.gold; laden({ geld: preis * 10 }); assert.equal(S.kistenOeffnen('gold', 10).length, 10); assert.equal(S.stand.geld, 0); assert.equal(new Set(S.stand.waffen.map((w) => w.id)).size, S.stand.waffen.length);
  laden({ geld: preis * 3 - 1 }); const n = S.stand.waffen.length; assert.equal(S.kistenOeffnen('gold', 3), null); assert.equal(S.stand.geld, preis * 3 - 1); assert.equal(S.stand.waffen.length, n); assert.equal(S.kistenOeffnen('gibtsnicht', 1), null);
});

test('jede Kiste zählt für ihre eigene Garantie, der alte Zähler gilt für die Jahrmarktkiste', () => {
  laden({ geld: 1e6, kistenZaehler: 6 }); assert.equal(S.zaehler('jahrmarkt'), 6); assert.equal(S.zaehler('automatik'), 0); S.kistenOeffnen('automatik', 2, () => 0); assert.equal(S.zaehler('automatik'), 2); assert.equal(S.zaehler('jahrmarkt'), 6);
  S.kistenOeffnen('jahrmarkt', 4, () => 0); assert.equal(S.stand.waffen.at(-1).stufe, KISTEN.jahrmarkt.garantie.stufe); assert.equal(S.zaehler('jahrmarkt'), 0); S.neuLaden(); assert.equal(S.zaehler('automatik'), 2);
});

test('Cheats geben 1000 dazu oder verzehnfachen den Kontostand, beides wird gespeichert', () => {
  laden({ geld: 250 }); S.cheat('plus'); assert.equal(S.stand.geld, 1250);
  S.cheat('mal'); assert.equal(S.stand.geld, 12500); S.neuLaden(); assert.equal(S.stand.geld, 12500);
});

test('auch nach sehr vielen Cheats bleibt der Kontostand eine gültige Zahl', () => {
  laden({ geld: 5 }); for (let i = 0; i < 400; i++) S.cheat('mal'); S.cheat('plus');
  S.neuLaden(); assert.equal(S.stand.geld, GELD_MAX); assert.ok(S.bezahlen(400)); assert.equal(S.stand.geld, GELD_MAX - 400);
});

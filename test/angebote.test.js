import test from 'node:test';
import assert from 'node:assert/strict';
import { FORMEN, STUFEN, DESIGNS } from '../gemeinsam/balance.js';
import { tagesangebot, wochenangebot, bisMorgen, bisMontag } from '../gemeinsam/angebote.js';
import { wert } from '../gemeinsam/kisten.js';

const LEGENDAER = STUFEN.length - 1, tag = (n, std = 12) => new Date(2026, 11, 25 + n, std);

test('das Tagesangebot hat zwei verschiedene Waffen, ungewöhnlich bis selten', () => {
  const stufen = new Set();
  for (let i = 0; i < 400; i++) {
    const l = tagesangebot(tag(i)); assert.equal(l.length, 2); assert.notEqual(l[0].waffe.form, l[1].waffe.form); assert.notEqual(l[0].id, l[1].id);
    for (const { waffe: w } of l) { stufen.add(w.stufe); assert.ok(w.stufe === 1 || w.stufe === 2); assert.equal(DESIGNS[w.design].stufe, w.stufe); assert.ok(FORMEN[w.form].typ === w.typ && FORMEN[w.form].stufen.includes(w.stufe)); assert.equal(w.zustand, 1); }
  }
  assert.deepEqual([...stufen].sort(), [1, 2]);
});

test('das Tagesangebot gilt den ganzen Tag und wechselt um Mitternacht', () => {
  assert.deepEqual(tagesangebot(tag(0, 0)), tagesangebot(new Date(2026, 11, 25, 23, 59, 59))); assert.notDeepEqual(tagesangebot(tag(0)), tagesangebot(tag(1)));
  assert.equal(bisMorgen(new Date(2026, 11, 25, 23, 59, 30)), 30000); assert.equal(bisMorgen(new Date(2026, 11, 31, 23, 0, 0)), 3600000);
});

test('das Wochenangebot ist eine legendäre Waffe und wechselt am Montag um Mitternacht', () => {
  const sonntag = new Date(2026, 11, 27, 23, 59, 59), montag = new Date(2026, 11, 28, 0, 0, 0); assert.equal(montag.getDay(), 1);
  assert.equal(wochenangebot(sonntag).waffe.stufe, LEGENDAER); assert.deepEqual(wochenangebot(new Date(2026, 11, 21)), wochenangebot(sonntag)); assert.notDeepEqual(wochenangebot(sonntag), wochenangebot(montag));
  assert.equal(bisMontag(sonntag), 1000); assert.equal(bisMontag(montag), 7 * 86400000);
});

test('jede legendäre Waffe kommt einmal dran, bevor sich eine wiederholt', () => {
  const alle = Object.keys(FORMEN).filter((f) => FORMEN[f].stufen.includes(LEGENDAER)), dran = alle.map((_, i) => wochenangebot(tag(i * 7)).waffe.form);
  assert.deepEqual([...dran].sort(), [...alle].sort());
});

test('Angebote kosten mehr, als der Verkauf bringt', () => {
  for (let i = 0; i < 200; i++) for (const a of [...tagesangebot(tag(i)), wochenangebot(tag(i))]) assert.ok(a.preis > wert(a.waffe), a.id);
});

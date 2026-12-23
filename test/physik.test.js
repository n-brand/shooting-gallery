import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from '../lib/three.module.min.js';
import { Welt } from '../gemeinsam/physik.js';

const boden = (w) => w.dazu({ halb: [50, 1, 50], pos: [0, -1, 0], masse: 0 });
const laufen = (w, s) => { for (let i = 0; i < s * 60; i++) w.schritt(1 / 60); };

test('Turm aus 10 wachen Kisten bleibt stehen und schläft ein', () => {
  const w = new Welt(); boden(w);
  const t = Array.from({ length: 10 }, (_, i) => w.dazu({ halb: [0.5, 0.25, 0.5], pos: [0, 0.25 + i * 0.5, 0], masse: 5, schlaf: false }));
  laufen(w, 6);
  t.forEach((k, i) => { assert.ok(Math.abs(k.pos.y - (0.25 + i * 0.5)) < 0.08, `Kiste ${i}: ${k.pos.y}`); assert.ok(Math.hypot(k.pos.x, k.pos.z) < 0.1); });
  assert.ok(t.every((k) => k.schlaeft));
});

test('Mauer im Verband fällt erst, wenn unten etwas fehlt', () => {
  const w = new Welt(); boden(w); const reihen = [];
  for (let r = 0; r < 6; r++) { const reihe = []; for (let i = 0; i < 6; i++) reihe.push(w.dazu({ halb: [0.5, 0.25, 0.25], pos: [i * 1.0 + (r % 2) * 0.5, 0.25 + r * 0.5, 0], masse: 6 })); reihen.push(reihe); }
  laufen(w, 2); assert.ok(reihen.flat().every((k) => k.pos.distanceTo(k.start) < 0.05));
  for (const i of [1, 2, 3]) w.weg(reihen[0][i]);
  laufen(w, 4); assert.ok(reihen[1][2].pos.y < 0.35, 'der Stein über der Lücke muss fallen'); assert.ok(Math.abs(reihen[1][5].pos.y - 0.75) < 0.05, 'der Rand bleibt stehen');
});

test('schräg fallende Kiste und Kugel kommen auf dem Boden zur Ruhe', () => {
  const w = new Welt(); boden(w);
  const k = w.dazu({ halb: [0.4, 0.3, 0.2], pos: [0, 4, 0], dreh: [0.7, 0.4, 0.9], masse: 3, schlaf: false }), b = w.dazu({ form: 'kugel', radius: 0.3, pos: [3, 3, 0], masse: 2, schlaf: false });
  laufen(w, 6); assert.ok(k.pos.y > 0.15 && k.pos.y < 0.42, String(k.pos.y)); assert.ok(Math.abs(b.pos.y - 0.3) < 0.03);
});

test('Seil hält und lässt nach dem Durchtrennen los', () => {
  const w = new Welt(); boden(w);
  const k = w.dazu({ halb: [0.3, 0.3, 0.3], pos: [0, 3, 0], masse: 10, schlaf: false }), s = w.seil(k, [0, 6, 0], { haken: [0, 0.3, 0] });
  laufen(w, 3); assert.ok(Math.abs(k.pos.y - 3) < 0.05); w.seilWeg(s); laufen(w, 2); assert.ok(k.pos.y < 0.35);
});

test('Strahl trifft gedrehten Quader mit richtiger Normale', () => {
  const w = new Welt(); w.dazu({ halb: [1, 1, 0.1], pos: [0, 0, -5], dreh: [0, Math.PI / 4, 0], masse: 0 });
  const h = w.strahl(new Vector3(0, 0, 0), new Vector3(0, 0, -1)); assert.ok(h && Math.abs(h.normale.z - Math.SQRT1_2) < 1e-6 && Math.abs(h.t - (5 - 0.1 * Math.SQRT2)) < 1e-6);
});

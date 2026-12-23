import test from 'node:test';
import assert from 'node:assert/strict';
import { komponieren, klavierton } from '../gemeinsam/musik.js';

test('Stücke sind ruhig, abwechslungsreich und im spielbaren Bereich', () => {
  const alle = Array.from({ length: 300 }, () => komponieren());
  for (const s of alle) {
    const k = s.toene.filter((n) => n.art === 'klavier'); assert.ok(s.dauer > 80 && s.dauer < 130, `Dauer ${s.dauer}`);
    assert.ok(k.length / s.dauer < 0.7 && k.length > 8, `${k.length} Klaviertöne in ${s.dauer} s`); assert.ok(s.toene.every((n) => n.midi >= 35 && n.midi <= 105 && n.t < s.dauer - 3 && n.vol < 1));
    for (let i = 1; i < s.toene.length; i++) assert.ok(s.toene[i].t >= s.toene[i - 1].t);
  }
  assert.equal(new Set(alle.map((s) => s.toene.map((n) => n.midi).join())).size, 300);
});
test('Klavierton ist sauber: kein Knacken an den Enden, keine Übersteuerung', () => { for (const m of [48, 66, 84, 99]) { const t = klavierton(m, 24000); assert.ok(Math.abs(t[0]) < 1e-6 && Math.abs(t.at(-1)) < 1e-3 && t.every((x) => Number.isFinite(x) && Math.abs(x) < 2.5)); } });

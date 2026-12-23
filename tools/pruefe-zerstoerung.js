// Im Browser auf spiel.html?spiel=zerstoerung&test: misst, wie viel ein Schuss auf bestimmte Stellen anrichtet.
import * as b from './bot.js';
const V = b.r.spieler.pos.constructor;
export async function messen(nr, faelle) {
  const s = b.r.spiel, aus = []; s.nr = nr; const schritt = s.schritt; s.schritt = () => {};
  for (const [name, waffe, x, ...punkte] of faelle) {
    s._aufbau(); b.r.spieler.pos.x = x; b.taste(`Digit${waffe}`); b.maus('mousedown', 2); b.laufen(0.8); const verlauf = [];
    for (const p of punkte) { b.schuss(new V(...p)); b.laufen(waffe === 4 || waffe === 3 ? 3 : 1.5); verlauf.push(+s.anteil().toFixed(2)); }
    b.laufen(3); aus.push(`${s.art}, ${name}: ${verlauf.join(' > ')} > ${s.anteil().toFixed(2)}`);
  }
  s.schritt = schritt; return aus;
}

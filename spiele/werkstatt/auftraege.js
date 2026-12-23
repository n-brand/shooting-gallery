// Wünsche: [Wert, 'min' oder 'max', Zahl]. Jeder Auftrag ist mit dem Budget lösbar (test/werkstatt.test.js rechnet nach).
import { WERKSTATT as Z } from '../../gemeinsam/balance.js';

export const AUFTRAEGE = [
  { kunde: 'Jahrmarkt', text: 'Wir brauchen etwas Leichtes für die Schiessbude. Die Gäste wollen lange schiessen, ohne nachzuladen.', budget: 60, abstand: 9, wuensche: [['gewicht', 'max', 2.0], ['schuss', 'min', 12]] },
  { kunde: 'Sportverein', text: 'Unsere Scheiben stehen weit weg. Genau muss sie sein und ruhig in der Hand liegen.', budget: 125, abstand: 30, wuensche: [['genau', 'min', 9], ['ruhig', 'min', 6]] },
  { kunde: 'Filmstudio', text: 'Wir drehen neben einer Schule. Bitte leise, und nicht zu schwer für lange Drehtage.', budget: 95, abstand: 14, wuensche: [['leise', 'min', 7], ['gewicht', 'max', 2.3], ['schuss', 'min', 12]] },
  { kunde: 'Glasfabrik', text: 'Wir testen Panzerglas im Dauerbetrieb. Viele Schuss, wenig Rückstoss, Gewicht ist egal.', budget: 95, abstand: 12, wuensche: [['schuss', 'min', 25], ['ruhig', 'min', 8]] },
  { kunde: 'Bergwacht', text: 'Wir lösen Lawinen aus der Ferne aus. Genau, aber wir tragen sie den ganzen Tag den Berg hoch.', budget: 130, abstand: 32, wuensche: [['genau', 'min', 8], ['gewicht', 'max', 2.6]] },
  { kunde: 'Museum', text: 'Für die Vorführung im kleinen Saal: leise und ruhig, sonst wackeln die Vitrinen.', budget: 100, abstand: 10, wuensche: [['leise', 'min', 7], ['ruhig', 'min', 6]] },
];

export function berechnen(wahl) {
  const w = { ...Z.grund, kosten: 0 };
  for (const [art, id] of Object.entries(wahl)) for (const [k, v] of Object.entries(Z.teile[art].wahl[id])) if (k !== 'name') w[k] += v;
  w.gewicht = Math.round(w.gewicht * 10) / 10; return w;
}
export const erfuellt = (w, [k, art, zahl]) => (art === 'min' ? w[k] >= zahl : w[k] <= zahl);
export const passt = (w, a) => a.wuensche.every((x) => erfuellt(w, x)) && w.kosten <= a.budget;

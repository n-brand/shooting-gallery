// Ausführungen nachschlagen, ohne Anzeige. Die Zahlen stehen in balance.js.
import { WAFFEN, FORMEN } from './balance.js';

const NACH = {}; for (const [f, { typ, stufen }] of Object.entries(FORMEN)) for (const s of stufen) ((NACH[typ] ??= [])[s] ??= []).push(f);
export const formenFuer = (typ, stufe) => NACH[typ]?.[stufe] ?? [];
// Alte Spielstände kennen keine Ausführung, dann gilt die Grundform. Sie heisst wie ihre Waffenart.
export const formVon = (w) => (FORMEN[w.form]?.typ === w.typ ? w.form : w.typ);
export const nameVon = (w) => FORMEN[formVon(w)].name;
export function werteVon(form) {
  const F = FORMEN[form], W = WAFFEN[F.typ], e = F.werte ?? {};
  return { ...W, ...e, name: F.name, ...(W.granate && { granate: { ...W.granate, ...e.granate } }) };
}

// Worin sich eine Ausführung von der Grundform unterscheidet, in Worten, das Prägende zuerst. Wird gerechnet, damit Text und Zahlen immer zusammenpassen.
export function eigenheiten(form) {
  const a = werteVon(FORMEN[form].typ), b = werteVon(form), l = [], merklich = (x, y) => Math.abs(y - x) > Math.abs(x) * 0.05;
  const wort = (x, y, weniger, mehr) => { if (merklich(x, y)) l.push(y < x ? weniger : mehr); };
  if (b.dauerfeuer) l.push('Dauerfeuer');
  if (b.magazin !== a.magazin) l.push(`${b.magazin} Schuss`);
  if (b.kugeln !== a.kugeln) l.push(`${b.kugeln} Kugeln`);
  if (a.fernrohr && !b.fernrohr) l.push('ohne Fernrohr');
  if (merklich(a.dicke, b.dicke)) l.push('trifft grosszügiger');
  if (a.granate) { wort(a.granate.radius, b.granate.radius, 'kleinere Explosion', 'grössere Explosion'); wort(a.granate.tempo, b.granate.tempo, 'fliegt im Bogen', 'fliegt gerader'); }
  if (a.fernrohr === b.fernrohr) wort(a.zoom, b.zoom, 'weniger Zoom', 'mehr Zoom');
  wort(a.stoss, b.stoss, 'weniger Wucht', 'mehr Wucht');
  wort(a.streuung, b.streuung, 'streut enger', 'streut breiter');
  wort(a.takt, b.takt, 'schiesst schneller', 'schiesst langsamer');
  wort(a.nachladen, b.nachladen, 'lädt schneller', 'lädt langsamer');
  wort(a.rueckstoss, b.rueckstoss, 'weniger Rückstoss', 'mehr Rückstoss');
  return l;
}

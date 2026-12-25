// Waffen und Designs nachschlagen, ohne Anzeige. Die Zahlen stehen in balance.js.
import { WAFFEN, FORMEN, DESIGNS, STUFEN } from './balance.js';

const NACH = {}; for (const [f, { typ, stufen }] of Object.entries(FORMEN)) for (const s of stufen) ((NACH[typ] ??= [])[s] ??= []).push(f);
export const formenFuer = (typ, stufe) => NACH[typ]?.[stufe] ?? [];
// Alte Spielstände kennen keine Form, dann gilt die Grundform. Sie heisst wie ihre Waffenart.
export const formVon = (w) => (FORMEN[w.form]?.typ === w.typ ? w.form : w.typ);
// Legendäre sind Designs: Goldrausch ist die Form, der Revolver die Waffe dahinter
export const waffeVon = (w) => FORMEN[formVon(w)].basis ?? formVon(w);
export const nameVon = (w) => FORMEN[waffeVon(w)].name;

const JE_STUFE = STUFEN.map((_, i) => Object.keys(DESIGNS).filter((d) => DESIGNS[d].stufe === i && !DESIGNS[d].alt)), ALT = ['werk', 'tannengruen', 'blaustreif', 'waben', 'gold']; // Design alter Spielstände je Stufe
export const designsFuer = (stufe) => JE_STUFE[stufe];
export const designVon = (w) => (FORMEN[formVon(w)].basis ? null : DESIGNS[w.design]?.stufe === w.stufe ? w.design : ALT[w.stufe]);
export const designName = (w) => (DESIGNS[designVon(w)] ?? FORMEN[formVon(w)]).name;

// Waffenart, dann die normale Waffe, dann das legendäre Design: Jede Lage überschreibt nur, was sie selbst angibt
export function werteVon(form) {
  const F = FORMEN[form], lagen = [WAFFEN[F.typ], FORMEN[F.basis]?.werte, F.werte].filter(Boolean), w = Object.assign({}, ...lagen, { name: FORMEN[F.basis ?? form].name });
  if (w.granate) w.granate = Object.assign({}, ...lagen.map((l) => l.granate)); return w;
}
export function bezeichnung(form) { const F = FORMEN[form], B = FORMEN[F.basis] ?? F; return `${F.art ?? B.art}, ${werteVon(form).magazin}${F.mag ?? B.mag}`; }
const komma = (n) => n.toFixed(2).replace(/0$/, '').replace('.', ',');
export function eckdaten(form) {
  const w = werteVon(form);
  return [['Magazin', `${w.magazin} Schuss`], ['Feuerrate', `${Math.round(60 / w.takt)} pro Minute`], ['Nachladen', `${komma(w.nachladen)} s`], ['Schaden', String(w.schaden)], w.kugeln > 1 && ['Kugeln', `${w.kugeln} je Schuss`],
    w.granate && ['Explosion', `${komma(w.granate.radius)} m Umkreis`], ['Streuung', `${Math.round(w.streuung * 1000)} cm auf 10 m`], ['Zoom', `${komma(w.zoom)}-fach`]].filter(Boolean);
}

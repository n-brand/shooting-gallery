// Waffenregister: jede Waffe mit genauer Bezeichnung, Eckdaten und allen Designs. Gefundenes bleibt eingetragen, auch nach dem Verkauf.
import { STUFEN, FORMEN, DESIGNS, WAFFEN } from '../gemeinsam/balance.js';
import { formenFuer, designsFuer, bezeichnung, eckdaten } from '../gemeinsam/formen.js';
import { TYPEN } from '../gemeinsam/kisten.js';
import * as S from '../gemeinsam/speicher.js';
import { el } from '../gemeinsam/anzeige.js';
import { waffenBild } from '../gemeinsam/foto.js';
import { ton } from '../gemeinsam/ton.js';
import { reiter } from './karte.js';

const id = (n) => document.getElementById(n), NORMALE = Object.keys(FORMEN).filter((f) => !FORMEN[f].basis), LEGENDEN = Object.keys(FORMEN).filter((f) => FORMEN[f].basis);
const DESIGN = STUFEN.flatMap((_, i) => designsFuer(i)), alle = NORMALE.length * DESIGN.length + LEGENDEN.length;
// Alle Designs einer Waffe: die gemalten und ihre legendären
const designsVon = (form) => [...DESIGN.map((d) => ({ typ: FORMEN[form].typ, form, design: d, stufe: DESIGNS[d].stufe, zustand: 1, name: DESIGNS[d].name })), ...LEGENDEN.filter((f) => FORMEN[f].basis === form).map((f) => ({ typ: FORMEN[f].typ, form: f, stufe: STUFEN.length - 1, zustand: 1, name: FORMEN[f].name }))];
let art = TYPEN[0]; const gewaehlt = {};
const da = (d) => S.gefunden(d.form, d.design), zahl = (l) => l.filter(da).length;

function blatt(form) {
  const l = designsVon(form), d = l[gewaehlt[form] ?? Math.max(0, l.findLastIndex(da))], hier = el('article', { klasse: `eintrag${da(d) ? '' : ' fehlt'}`, stil: `--f:${STUFEN[d.stufe].farbe}` });
  hier.append(el('div', { klasse: 'schau' }, waffenBild(d), el('span', { klasse: 'stufe' }, `Design: ${d.name}, ${STUFEN[d.stufe].name}`), el('small', {}, da(d) ? (FORMEN[d.form].text ?? 'Gefunden') : 'Noch nicht gefunden')),
    el('div', {}, el('h3', {}, FORMEN[form].name), el('p', {}, bezeichnung(d.form)), el('dl', {}, ...eckdaten(d.form).map(([a, b]) => el('div', {}, el('dt', {}, a), el('dd', {}, b)))),
      el('p', { klasse: 'klein' }, `Designs: ${zahl(l)} von ${l.length} gefunden`), el('div', { klasse: 'designs' }, ...l.map((x, i) => el('button', { type: 'button', klasse: da(x) ? 'da' : '', stil: `--f:${STUFEN[x.stufe].farbe}`, 'aria-pressed': String(x === d), title: `${x.name}, ${STUFEN[x.stufe].name}${da(x) ? '' : ', noch nicht gefunden'}`, onclick: () => { gewaehlt[form] = i; ton('klick'); hier.replaceWith(blatt(form)); } }, x.name)))));
  return hier;
}
export function registerMalen() {
  const gesamt = NORMALE.reduce((a, f) => a + zahl(designsVon(f)), 0);
  id('registerstand').textContent = `${gesamt} von ${alle} gefunden. Legendäre stehen bei der Waffe, die dahintersteckt.`;
  id('register-liste').replaceChildren(reiter(TYPEN.map((t) => { const l = formenFuer(t, 0).flatMap(designsVon); return [t, `${WAFFEN[t].mehrzahl} ${zahl(l)}/${l.length}`]; }), art, (t) => { art = t; ton('klick'); registerMalen(); }), el('div', { klasse: 'eintraege' }, ...formenFuer(art, 0).map(blatt)));
}

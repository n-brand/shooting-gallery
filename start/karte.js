// Eine Waffe auf einer Karte. Inventar, Laden, Angebote und Kisten zeigen sie überall gleich.
import { STUFEN, FORMEN } from '../gemeinsam/balance.js';
import { formVon, nameVon, designName, bezeichnung, eckdaten } from '../gemeinsam/formen.js';
import { zustandName } from '../gemeinsam/kisten.js';
import { el } from '../gemeinsam/anzeige.js';
import { waffenBild } from '../gemeinsam/foto.js';

export const zustand = (w) => `Zustand ${Math.round(w.zustand * 100)} % (${zustandName(w.zustand)})`;
export const knopf = (text, onclick, mehr = {}) => el('button', { type: 'button', onclick, ...mehr }, text);
// Name, Design mit Seltenheit, genaue Bezeichnung und Eckdaten. zeilen = zusätzliche Angaben
export function karte(w, { an = false, zeilen = [], knoepfe = [], vorrang = false } = {}) {
  const s = STUFEN[w.stufe], f = formVon(w), d = Object.fromEntries(eckdaten(f)), F = FORMEN[f];
  return el('article', { klasse: `waffe${an ? ' an' : ''}${F.basis ? ' legende' : ''}`, stil: `--f:${s.farbe}` }, waffenBild(w, vorrang), el('b', {}, nameVon(w)), el('span', { klasse: 'stufe' }, `Design: ${designName(w)}, ${s.name}`), el('p', {}, bezeichnung(f)), F.text ? el('p', { klasse: 'text' }, F.text) : null,
    el('small', {}, `Feuerrate ${d.Feuerrate}, lädt in ${d.Nachladen.replace(' ', '\u00a0')}, Schaden\u00a0${d.Schaden}`), ...zeilen.map((z) => el('small', {}, z)), el('small', { klasse: 'bonus' }, `+${Math.round(s.verdienst * 100)} % Geld${s.ruhe ? `, −${Math.round(s.ruhe * 100)} % Rückstoss` : ''}`), knoepfe.length ? el('div', {}, ...knoepfe) : null);
}
// Umschalter wie Karteireiter. gruppen = [[Schlüssel, Text, Farbe], ...]
export const reiter = (gruppen, aktiv, wahl) => el('div', { klasse: 'reiter' }, ...gruppen.map(([k, text, farbe]) => el('button', { type: 'button', stil: `--f:${farbe ?? '#cfd8e0'}`, 'aria-pressed': String(k === aktiv), onclick: () => wahl(k) }, text)));

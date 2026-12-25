// Laden: Tages- und Wochenangebot nach echter Uhr, dazu alle gewöhnlichen Waffen
import { FORMEN, WAFFEN } from '../gemeinsam/balance.js';
import { formenFuer } from '../gemeinsam/formen.js';
import { direktpreis, TYPEN } from '../gemeinsam/kisten.js';
import { tagesangebot, wochenangebot, bisMorgen, bisMontag } from '../gemeinsam/angebote.js';
import * as S from '../gemeinsam/speicher.js';
import { el, geld } from '../gemeinsam/anzeige.js';
import { ton } from '../gemeinsam/ton.js';
import { karte, knopf, reiter } from './karte.js';

const id = (n) => document.getElementById(n), zwei = (n) => String(n).padStart(2, '0');
let art = TYPEN[0], gezeigt = '';
const dauer = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)), t = Math.floor(s / 86400), uhr = `${zwei(Math.floor(s / 3600) % 24)}:${zwei(Math.floor(s / 60) % 60)}:${zwei(s % 60)}`; return t ? `${t} ${t === 1 ? 'Tag' : 'Tagen'} ${uhr}` : uhr; };

export function ladenMalen(neu) {
  const kaufen = (a) => { const weg = S.angebotWeg(a); return karte(a.waffe, { knoepfe: [weg ? el('span', { klasse: 'marke-text' }, 'Gekauft') : knopf(`Kaufen ${geld(a.preis)}`, () => { if (S.angebotKaufen(a)) { ton('kauf'); neu(); } }, { klasse: 'haupt', disabled: S.stand.geld < a.preis })] }); };
  const tag = tagesangebot(), woche = wochenangebot(); gezeigt = `${tag[0].id} ${woche.id}`;
  id('angebote').replaceChildren(el('section', {}, el('h3', {}, 'Tagesangebot'), el('p', {}, 'Neu in ', el('time', { id: 'bistag' })), el('div', { klasse: 'raster' }, ...tag.map(kaufen))), el('section', { klasse: 'woche' }, el('h3', {}, 'Legendäre der Woche'), el('p', {}, 'Neu in ', el('time', { id: 'biswoche' })), el('div', { klasse: 'raster' }, kaufen(woche))));
  const preis = direktpreis(art, 0);
  id('direkt').replaceChildren(reiter(TYPEN.map((t) => [t, WAFFEN[t].mehrzahl]), art, (t) => { art = t; ton('klick'); ladenMalen(neu); }), el('div', { klasse: 'raster' }, ...formenFuer(art, 0).map((form) => karte({ typ: art, form, design: 'werk', stufe: 0, zustand: 1 }, { zeilen: S.stand.waffen.some((w) => (w.form ?? w.typ) === form) ? ['Schon im Inventar'] : [], knoepfe: [knopf(`Kaufen ${geld(preis)}`, () => { if (S.kaufen(form)) { ton('kauf'); neu(); } }, { disabled: S.stand.geld < preis })] }))));
  uhr(neu);
}
function uhr(neu) {
  const jetzt = new Date(), t = id('bistag'), w = id('biswoche'); if (!t) return; if (`${tagesangebot(jetzt)[0].id} ${wochenangebot(jetzt).id}` !== gezeigt) return ladenMalen(neu); // um Mitternacht wechselt das Angebot
  t.textContent = dauer(bisMorgen(jetzt)); w.textContent = dauer(bisMontag(jetzt)); clearTimeout(uhr.t); uhr.t = setTimeout(() => uhr(neu), 1000 - (Date.now() % 1000) + 5);
}

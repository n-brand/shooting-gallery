// Inventar: oben die Plätze für die nächste Runde, darunter alles, was einem gehört
import { PLAETZE, FORMEN, WAFFEN } from '../gemeinsam/balance.js';
import { waffeVon, nameVon, designName, designVon } from '../gemeinsam/formen.js';
import { wert } from '../gemeinsam/kisten.js';
import * as S from '../gemeinsam/speicher.js';
import { el, geld } from '../gemeinsam/anzeige.js';
import { waffenBild } from '../gemeinsam/foto.js';
import { ton } from '../gemeinsam/ton.js';
import { karte, knopf, zustand } from './karte.js';

const id = (n) => document.getElementById(n);
// Wertvolles fragt einmal nach
function sicher(k, fragen, fn) { if (!fragen || k.dataset.sicher) return fn(); k.dataset.sicher = 1; const alt = k.textContent; k.textContent = 'Wirklich verkaufen?'; setTimeout(() => { if (k.isConnected) { delete k.dataset.sicher; k.textContent = alt; } }, 2500); }

export function inventarMalen(neu) {
  const r = S.rundenWaffen(), eigene = S.stand.runde.length, voll = eigene >= PLAETZE;
  id('runde').replaceChildren(el('p', {}, `Für die nächste Runde: ${eigene} von ${PLAETZE} Plätzen mit eigenen Waffen belegt. Freie Plätze füllt der Stand mit Leihwaffen ohne Bonus. Granatwerfer kommen erst im Finale zum Einsatz.`), el('div', { klasse: 'plaetze' }, ...Array.from({ length: PLAETZE }, (_, i) => {
    const w = r[i]; if (!w) return el('div', { klasse: 'platz leer' }, el('span', {}, 'Frei')); const eigen = w.id !== undefined, q = eigen ? w : { ...w, stufe: 0, zustand: 1 };
    return el('div', { klasse: `platz${eigen ? '' : ' leih'}` }, el('kbd', {}, String(i + 1)), waffenBild(q), el('b', {}, nameVon(q)), el('small', {}, eigen ? designName(w) : 'Leihwaffe'), eigen ? knopf('Weglegen', () => { S.weglegen(w.id); ton('klick'); neu(); }) : null);
  })));
  const l = [...S.stand.waffen].sort((a, b) => S.stand.runde.includes(b.id) - S.stand.runde.includes(a.id) || b.stufe - a.stufe || wert(b) - wert(a));
  id('inventar').replaceChildren(...(l.length ? l.map((w) => {
    const an = S.stand.runde.includes(w.id), v = wert(w), tausch = S.stand.runde.some((x) => waffeVon(S.stand.waffen.find((y) => y.id === x)) === waffeVon(w));
    return karte(w, { an, zeilen: [zustand(w)], knoepfe: [an ? el('span', { klasse: 'marke-text' }, 'Kommt mit') : knopf(tausch ? 'Dafür mitnehmen' : 'Mitnehmen', () => { if (S.mitnehmen(w.id)) { ton('schlitten'); neu(); } }, { disabled: voll && !tausch, title: voll && !tausch ? `Alle ${PLAETZE} Plätze sind belegt. Leg zuerst eine Waffe weg.` : tausch ? `Tauscht mit deiner anderen Waffe dieser Bauart (${nameVon(w)})` : null }),
      knopf(`Verkaufen ${geld(v)}`, (e) => sicher(e.currentTarget, w.stufe >= 2, () => { S.verkaufen(w.id); ton('geld'); neu(); }))] });
  }) : [el('p', {}, 'Du hast gerade keine eigene Waffe. Am Schiessstand bekommst du Leihwaffen.')]));
}

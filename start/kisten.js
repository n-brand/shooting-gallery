// Kisten: auswählen, Chancen ansehen, ein bis zehn auf einmal öffnen. Das Band läuft und bleibt auf dem Fund stehen.
import { STUFEN, KISTEN, KISTEN_ANZAHL, BAND } from '../gemeinsam/balance.js';
import { chancen, bisGarantie, erwarteterWert, ziehen, wert } from '../gemeinsam/kisten.js';
import { formVon, designVon, nameVon, designName } from '../gemeinsam/formen.js';
import * as S from '../gemeinsam/speicher.js';
import { el, geld } from '../gemeinsam/anzeige.js';
import { waffenBild } from '../gemeinsam/foto.js';
import { kistenBild } from '../gemeinsam/kistenmodell.js';
import { ton, stufenTon } from '../gemeinsam/ton.js';
import { karte, knopf, zustand } from './karte.js';

const id = (n) => document.getElementById(n), VOR = 42, NACH = 8, wahl = (l) => l[Math.floor(Math.random() * l.length)], prozent = (x) => `${Number.isInteger(x) ? x : x.toFixed(1).replace('.', ',')} %`;
let kiste = 'jahrmarkt', anzahl = 1, laeuft = null, neu = () => {};

// Was im Band vorbeizieht, ist mit den angezeigten Chancen gezogen. Es sind wenige verschiedene, damit die Bilder rechtzeitig da sind.
const vorrat = new Map();
function fuellung() {
  if (!vorrat.has(kiste)) { const l = new Map(); for (let i = 0; i < 60 && l.size < 16; i++) { const w = { ...ziehen(kiste).waffe, zustand: 1 }; l.set(`${formVon(w)} ${designVon(w)}`, w); } vorrat.set(kiste, [...l.values()]); }
  return vorrat.get(kiste);
}
const los = (w, vorrang) => el('div', { klasse: 'los', stil: `--f:${STUFEN[w.stufe].farbe}` }, waffenBild(w, vorrang), el('small', {}, nameVon(w)), el('b', {}, designName(w)));
const band = (fund = null) => el('div', { klasse: 'band' }, el('div', { klasse: 'streifen' }, ...Array.from({ length: VOR + NACH }, (_, i) => (fund && i === VOR ? los(fund, true) : los(wahl(fuellung()))))), el('i', { klasse: 'marke' }));

export function kistenMalen(beiWechsel = neu) {
  neu = beiWechsel; const K = KISTEN[kiste], z = S.zaehler(kiste), c = chancen(kiste, z), preis = K.preis * anzahl, arm = S.stand.geld < preis, zu = !!laeuft;
  id('auswahl').replaceChildren(...Object.entries(KISTEN).map(([k, q]) => el('button', { type: 'button', klasse: 'kistenkarte', 'aria-pressed': String(k === kiste), disabled: zu, onclick: () => { kiste = k; ton('klick'); id('ergebnis').replaceChildren(); ruhe(); kistenMalen(); } }, kistenBild(k), el('b', {}, q.name), el('span', {}, q.text), el('strong', {}, geld(q.preis)))));
  id('kistenname').textContent = K.name;
  id('bedienung').replaceChildren(...[...KISTEN_ANZAHL.map((n) => el('button', { type: 'button', klasse: 'anzahl', 'aria-pressed': String(n === anzahl), 'aria-label': `${n} auf einmal`, disabled: zu, onclick: () => { anzahl = n; ton('klick'); id('ergebnis').replaceChildren(); ruhe(); kistenMalen(); } }, String(n))),
    el('button', { type: 'button', klasse: 'oeffnen', id: 'oeffnen', disabled: arm || zu, onclick: oeffnen }, zu ? 'Öffnet …' : `Öffnen für ${geld(preis)}`), zu ? knopf('Überspringen', () => { laeuft.ende = true; }) : null, arm && !zu ? el('p', { klasse: 'klein' }, `Dir fehlen ${geld(preis - S.stand.geld)}. Geld gibt es am Schiessstand.`) : null].filter(Boolean));
  id('kisteninfo').replaceChildren(el('table', { klasse: 'chancen' }, el('caption', {}, `Wahrscheinlichkeiten: ${K.name}`), ...STUFEN.map((s, i) => el('tr', { stil: `--f:${s.farbe}` }, el('th', { scope: 'row' }, s.name), el('td', { klasse: 'balken' }, el('i', { stil: `width:${c[i]}%` })), el('td', {}, prozent(c[i]))))),
    el('div', {}, K.garantie ? el('p', {}, bisGarantie(kiste, z) === 1 ? `Garantie: Die nächste ist mindestens ${STUFEN[K.garantie.stufe].name}.` : `Spätestens in ${bisGarantie(kiste, z)} Kisten ist mindestens ${STUFEN[K.garantie.stufe].name} garantiert.`) : null, K.garantie ? el('div', { klasse: 'zaehler', role: 'img', 'aria-label': `${z} von ${K.garantie.nach} bis zur Garantie` }, ...Array.from({ length: K.garantie.nach }, (_, i) => el('i', { klasse: i < z ? 'an' : '' }))) : null,
      el('p', { klasse: 'klein' }, `${K.typen ? '' : 'Jede Waffenart ist gleich wahrscheinlich, darin jede Waffe. '}Auch die Designs einer Seltenheit sind gleich wahrscheinlich. Im Schnitt ist der Inhalt ${geld(erwarteterWert(kiste, z))} wert, die Kiste kostet ${geld(K.preis)}.`)));
  if (!id('baender').childElementCount) ruhe();
}
function ruhe() { id('baender').className = ''; id('baender').replaceChildren(band()); ausrichten([...id('baender').children], () => 4); }
// Schiebt jedes Band so, dass die Karte Nummer stelle(i) unter der Marke liegt. 0 ist ihr linker Rand, 1 der rechte.
const mass = (b) => { const [a, c] = b.firstChild.children; return { b, breite: c.offsetLeft - a.offsetLeft, mitte: b.clientWidth / 2 }; }, schieben = (m, stelle) => { m.b.firstChild.style.transform = `translateX(${m.mitte - stelle * m.breite}px)`; };
const ausrichten = (l, stelle) => l.map(mass).forEach((m, i) => schieben(m, stelle(i) + 0.5));

async function oeffnen() {
  if (laeuft) return; const l = S.kistenOeffnen(kiste, anzahl); if (!l) { ton('nein'); return; }
  laeuft = { ende: matchMedia('(prefers-reduced-motion: reduce)').matches }; id('ergebnis').replaceChildren(); neu(false); // das Inventar verrät noch nichts
  const box = id('baender'); box.className = l.length > 5 ? 'viele' : l.length > 1 ? 'mehrere' : ''; box.replaceChildren(...l.map((w) => band(w))); ton('aufgehen');
  const m = [...box.children].map(mass), halt = l.map(() => VOR + 0.16 + Math.random() * 0.68), alt = l.map(() => 4), los0 = performance.now(); let tick = 0;
  await new Promise((fertig) => { const schritt = (n) => {
    let alle = true; m.forEach((b, i) => {
      const p = laeuft.ende ? 1 : Math.min(1, Math.max(0, (n - los0) / 1000 - i * BAND.versatz) / BAND.dauer), stelle = 4.5 + (halt[i] - 4.5) * (1 - (1 - p) ** 4); schieben(b, stelle); if (p < 1) alle = false;
      if (Math.floor(stelle) !== alt[i]) { alt[i] = Math.floor(stelle); if (n - tick > 45) { tick = n; ton('tick'); } } if (p >= 1 && !b.b.classList.contains('steht')) { b.b.classList.add('steht'); b.b.firstChild.children[VOR].classList.add('fund'); if (l.length > 1 && !laeuft.ende) ton('schlitten'); }
    }); if (alle) fertig(); else requestAnimationFrame(schritt); }; requestAnimationFrame(schritt); });
  laeuft = null; stufenTon(Math.max(...l.map((w) => w.stufe))); neu(); zeigen(l);
}
// Behalten heisst nur zumachen, die Waffen liegen schon im Inventar
function zeigen(l) {
  const zu = () => { id('ergebnis').replaceChildren(); }, weg = (w) => { S.verkaufen(w.id); ton('geld'); l = l.filter((x) => x !== w); neu(); l.length ? zeigen(l) : zu(); }, summe = l.reduce((a, w) => a + wert(w), 0);
  id('ergebnis').replaceChildren(l.length > 1 ? el('p', {}, knopf('Alle behalten', () => { ton('klick'); zu(); }, { klasse: 'haupt' }), ' ', knopf(`Alle verkaufen für ${geld(summe)}`, () => { for (const w of l) S.verkaufen(w.id); ton('geld'); neu(); zu(); })) : '',
    el('div', { klasse: 'funde' }, ...l.map((w) => karte(w, { vorrang: true, zeilen: [zustand(w)], knoepfe: [l.length === 1 ? knopf('Behalten', () => { ton('klick'); zu(); }, { klasse: 'haupt' }) : null, knopf(`Verkaufen für ${geld(wert(w))}`, () => weg(w))].filter(Boolean) }))));
}
addEventListener('resize', () => { if (!laeuft && id('baender').childElementCount) ausrichten([...id('baender').children], () => (id('ergebnis').childElementCount ? VOR : 4)); });

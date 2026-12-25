// Spielstand im Browser: Geld, Waffen, Verbesserungen, Bestwerte
import { START_GELD, CHEATS, GELD_MAX, WAFFEN, STUFEN, VERBESSERUNGEN, KISTE } from './balance.js';
import { ziehen, wert, direktpreis } from './kisten.js';
import { formenFuer, formVon } from './formen.js';

// Mit &test in der Adresse ein eigener Speicher, damit Prüfungen den echten Spielstand nicht anfassen
const SCHLUESSEL = 'waffen-browsergame' + (new URLSearchParams(globalThis.location?.search ?? '').has('test') ? '-test' : '');
const neu = () => ({
  geld: START_GELD, waffen: [{ id: 1, typ: 'pistole', stufe: 0, zustand: 0.7 }], naechsteId: 2, gewaehlt: { pistole: 1 },
  verbesserungen: {}, kistenZaehler: 0, kistenGesamt: 0, best: {}, gespielt: {}, staende: { wahl: 'jahrmarkt', offen: ['jahrmarkt'], best: {} }, ton: 0.6, musik: 0.4, stumm: false, maus: 1, mausZielen: 0.8,
});

function laden() {
  const s = neu();
  try {
    const alt = JSON.parse(localStorage.getItem(SCHLUESSEL));
    if (alt && typeof alt === 'object') for (const k in s) if (typeof alt[k] === typeof s[k] && alt[k] !== null) s[k] = alt[k];
  } catch { /* kein Speicher: Spiel läuft trotzdem, merkt sich aber nichts */ }
  if (!Array.isArray(s.waffen)) s.waffen = [];
  s.waffen = s.waffen.filter((w) => w && WAFFEN[w.typ] && STUFEN[w.stufe] && Number.isFinite(w.zustand));
  for (const w of s.waffen) if ('form' in w && formVon(w) !== w.form) delete w.form; // unbekannte Ausführung: Grundform
  if (!Array.isArray(s.staende.offen) || typeof s.staende.best !== 'object') s.staende = neu().staende;
  s.geld = Math.max(0, Math.round(s.geld) || 0);
  s.kistenZaehler = Math.min(KISTE.garantieNach - 1, Math.max(0, Math.floor(s.kistenZaehler) || 0));
  return s;
}

export let stand = laden();
export function sichern() {
  try { localStorage.setItem(SCHLUESSEL, JSON.stringify(stand)); } catch { /* siehe oben */ }
}
export function neuLaden() { stand = laden(); }
// Einstellungen bleiben beim Löschen des Spielstands erhalten
export function zuruecksetzen() { const { ton, musik, stumm, maus, mausZielen } = stand; stand = { ...neu(), ton, musik, stumm, maus, mausZielen }; sichern(); }

export function verdienen(betrag) { stand.geld += Math.max(0, Math.round(betrag)); sichern(); }
// art: 'plus' oder 'mal', Zahlen in CHEATS
export function cheat(art) { stand.geld = Math.min(GELD_MAX, art === 'mal' ? stand.geld * CHEATS.mal : stand.geld + CHEATS.plus); sichern(); }
export function bezahlen(betrag) {
  if (stand.geld < betrag) return false;
  stand.geld -= betrag; sichern(); return true;
}

function aufnehmen(w) {
  const neuW = { id: stand.naechsteId++, ...w };
  stand.waffen.push(neuW);
  const alt = eigene(w.typ);
  if (!alt || alt.stufe < w.stufe) stand.gewaehlt[w.typ] = neuW.id;
  sichern();
  return neuW;
}
export const eigene = (typ) => stand.waffen.find((w) => w.id === stand.gewaehlt[typ]) ?? null;
export function waehlen(id) { const w = stand.waffen.find((x) => x.id === id); if (w) { stand.gewaehlt[w.typ] = id; sichern(); } }

export function verkaufen(id) {
  const i = stand.waffen.findIndex((w) => w.id === id);
  if (i < 0) return 0;
  const [w] = stand.waffen.splice(i, 1), erloes = wert(w);
  if (stand.gewaehlt[w.typ] === id) {
    const rest = stand.waffen.filter((x) => x.typ === w.typ).sort((a, b) => b.stufe - a.stufe)[0];
    if (rest) stand.gewaehlt[w.typ] = rest.id; else delete stand.gewaehlt[w.typ];
  }
  stand.geld += erloes; sichern();
  return erloes;
}

export function direktKaufen(typ, stufe, form) {
  if (!formenFuer(typ, stufe).includes(form)) return null;
  return bezahlen(direktpreis(typ, stufe)) ? aufnehmen({ typ, stufe, zustand: 1, form }) : null;
}

// Ergebnis wird sofort gespeichert, die Animation zeigt es nur noch: Schliessen der Seite kostet nichts.
export function kisteOeffnen(zufall) {
  if (!bezahlen(KISTE.preis)) return null;
  const { waffe, zaehler } = ziehen(stand.kistenZaehler, zufall);
  stand.kistenZaehler = zaehler; stand.kistenGesamt++;
  return aufnehmen(waffe);
}

export const verbesserung = (id) => Math.min(VERBESSERUNGEN[id].preise.length, stand.verbesserungen[id] ?? 0);
export const wirkung = (id) => verbesserung(id) * VERBESSERUNGEN[id].wirkung;
export function verbessern(id) {
  const preis = VERBESSERUNGEN[id].preise[verbesserung(id)];
  if (preis === undefined || !bezahlen(preis)) return false;
  stand.verbesserungen[id] = verbesserung(id) + 1; sichern(); return true;
}

// Zuschlag auf verdientes Geld: Verbesserung plus eigene Waffe
export const verdienstFaktor = (typ) => 1 + wirkung('verdienst') + (eigene(typ) ? STUFEN[eigene(typ).stufe].verdienst : 0);

// besser: 'hoch' oder 'tief'. Gibt true zurück, wenn es ein neuer Bestwert ist.
export function bestwert(spiel, zahl, besser = 'hoch') {
  const alt = stand.best[spiel], neuer = alt === undefined || (besser === 'hoch' ? zahl > alt : zahl < alt);
  if (neuer) stand.best[spiel] = zahl;
  stand.gespielt[spiel] = (stand.gespielt[spiel] ?? 0) + 1;
  sichern(); return neuer;
}
export function standOeffnen(id, preis) { if (stand.staende.offen.includes(id) || !bezahlen(preis)) return false; stand.staende.offen.push(id); sichern(); return true; }
export function standWaehlen(id) { if (stand.staende.offen.includes(id)) { stand.staende.wahl = id; sichern(); } }
export function standBest(id, punkte) { const neuer = punkte > (stand.staende.best[id] ?? -1); if (neuer) stand.staende.best[id] = punkte; sichern(); return neuer; }
export function einstellen(name, zahl) { stand[name] = zahl; sichern(); }

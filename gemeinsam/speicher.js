// Spielstand im Browser: Geld, Inventar, Auswahl für die Runde, Register, gekaufte Angebote, Verbesserungen, Bestwerte
import { START_GELD, CHEATS, GELD_MAX, PLAETZE, WAFFEN, STUFEN, FORMEN, VERBESSERUNGEN, KISTEN } from './balance.js';
import { ziehen, wert, direktpreis, TYPEN } from './kisten.js';
import { formVon, waffeVon, designVon } from './formen.js';

// Mit &test in der Adresse ein eigener Speicher, damit Prüfungen den echten Spielstand nicht anfassen
const SCHLUESSEL = 'waffen-browsergame' + (new URLSearchParams(globalThis.location?.search ?? '').has('test') ? '-test' : '');
const neu = () => ({
  geld: START_GELD, waffen: [{ id: 1, typ: 'pistole', form: 'pistole', design: 'werk', stufe: 0, zustand: 0.7 }], naechsteId: 2, runde: [1], register: ['pistole werk'], angebote: [],
  verbesserungen: {}, kisten: {}, kistenGesamt: 0, best: {}, gespielt: {}, staende: { wahl: 'jahrmarkt', offen: ['jahrmarkt'], best: {} }, ton: 0.6, musik: 0.4, stumm: false, maus: 1, mausZielen: 0.8,
});

const eintrag = (form, design) => (FORMEN[form].basis ? form : `${form} ${design}`); // so steht ein Fund im Register
function laden() {
  const s = neu(); let alt = null;
  try {
    alt = JSON.parse(localStorage.getItem(SCHLUESSEL));
    if (alt && typeof alt === 'object') for (const k in s) if (typeof alt[k] === typeof s[k] && alt[k] !== null) s[k] = alt[k];
  } catch { /* kein Speicher: Spiel läuft trotzdem, merkt sich aber nichts */ }
  for (const k of ['waffen', 'runde', 'register', 'angebote']) if (!Array.isArray(s[k])) s[k] = [];
  s.waffen = s.waffen.filter((w) => w && WAFFEN[w.typ] && STUFEN[w.stufe] && Number.isFinite(w.zustand));
  for (const w of s.waffen) { if ('form' in w && formVon(w) !== w.form) delete w.form; if ('design' in w && designVon(w) !== w.design) delete w.design; } // Unbekanntes fällt weg, die Waffe bleibt
  // Ältere Spielstände: Die Auswahl je Waffenart wird zur Runde, und was schon da ist, kommt ins Register
  if (alt?.gewaehlt && !Array.isArray(alt.runde)) s.runde = Object.values(alt.gewaehlt);
  if (!Array.isArray(alt?.register)) s.register = [...new Set(s.waffen.map((w) => eintrag(formVon(w), designVon(w))))];
  s.runde = [...new Set(s.runde)].filter((id) => s.waffen.some((w) => w.id === id)).slice(0, PLAETZE);
  if (!Array.isArray(s.staende.offen) || typeof s.staende.best !== 'object') s.staende = neu().staende;
  s.geld = Math.max(0, Math.round(s.geld) || 0);
  if (alt?.kistenZaehler && !alt.kisten) s.kisten = { jahrmarkt: alt.kistenZaehler }; // früher gab es nur diese Kiste
  s.kisten = Object.fromEntries(Object.entries(KISTEN).filter(([, k]) => k.garantie).map(([id, k]) => [id, Math.min(k.garantie.nach - 1, Math.max(0, Math.floor(s.kisten[id]) || 0))]));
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

const finden = (id) => stand.waffen.find((w) => w.id === id), gleicheDabei = (w) => stand.runde.findIndex((id) => waffeVon(finden(id)) === waffeVon(w));
function aufnehmen(w) {
  const neuW = { id: stand.naechsteId++, ...w }, e = eintrag(formVon(neuW), designVon(neuW)), i = gleicheDabei(neuW);
  stand.waffen.push(neuW); if (!stand.register.includes(e)) stand.register.push(e);
  if (i < 0 || finden(stand.runde[i]).stufe < neuW.stufe) mitnehmen(neuW.id); // kommt gleich mit, wenn Platz ist oder sie die gleiche Waffe übertrifft
  sichern(); return neuW;
}
export const gefunden = (form, design) => stand.register.includes(eintrag(form, design));

// ---- Runde: höchstens PLAETZE verschiedene eigene Waffen ----
export function mitnehmen(id) {
  const w = finden(id); if (!w || stand.runde.includes(id)) return false;
  const i = gleicheDabei(w); if (i >= 0) stand.runde[i] = id; else if (stand.runde.length < PLAETZE) stand.runde.push(id); else return false; // gleiche Waffe in anderem Design: tauschen
  sichern(); return true;
}
export function weglegen(id) { stand.runde = stand.runde.filter((x) => x !== id); sichern(); }
const werfer = (w) => w.typ === 'granatwerfer';
// Freie Plätze füllt der Stand mit Leihwaffen { typ } der fehlenden Arten. Granatwerfer stehen hinten, so entspricht der Platz der Taste im Spiel.
export function rundenWaffen() { const l = stand.runde.map(finden); for (const typ of TYPEN) if (l.length < PLAETZE && !l.some((w) => w.typ === typ)) l.push({ typ }); return l.sort((a, b) => werfer(a) - werfer(b)); }
// Granatwerfer liegen erst im Finale bereit, dort notfalls einer zum Leihen. Etwas zum Schiessen ist immer da.
export function standWaffen(finale) {
  const l = rundenWaffen(), n = l.filter((w) => !werfer(w)), g = l.filter(werfer); if (!n.length) n.push({ typ: 'pistole' });
  return finale ? [...n, ...(g.length ? g : [{ typ: 'granatwerfer' }])] : n;
}

export function verkaufen(id) {
  const i = stand.waffen.findIndex((w) => w.id === id);
  if (i < 0) return 0;
  const [w] = stand.waffen.splice(i, 1), erloes = wert(w);
  stand.runde = stand.runde.filter((x) => x !== id); stand.geld += erloes; sichern();
  return erloes;
}

// Der Laden führt nur gewöhnliche Waffen, alles andere kommt aus Kisten und Angeboten
export function kaufen(form) {
  const F = FORMEN[form]; if (!F?.stufen?.includes(0)) return null;
  return bezahlen(direktpreis(F.typ, 0)) ? aufnehmen({ typ: F.typ, form, design: 'werk', stufe: 0, zustand: 1 }) : null;
}
export const angebotWeg = (a) => stand.angebote.includes(a.id);
export function angebotKaufen(a) {
  if (angebotWeg(a) || !bezahlen(a.preis)) return null;
  stand.angebote = [...stand.angebote, a.id].slice(-20); return aufnehmen({ ...a.waffe }); // ältere Angebote sind längst abgelaufen
}

// Kisten seit dem letzten garantierten Fund
export const zaehler = (id) => stand.kisten[id] ?? 0;
// Ergebnis wird sofort gespeichert, das Band zeigt es nur noch: Schliessen der Seite kostet nichts.
export function kistenOeffnen(id, anzahl = 1, zufall) {
  if (!KISTEN[id] || !bezahlen(KISTEN[id].preis * anzahl)) return null;
  return Array.from({ length: anzahl }, () => { const e = ziehen(id, zaehler(id), zufall); if (KISTEN[id].garantie) stand.kisten[id] = e.zaehler; stand.kistenGesamt++; return aufnehmen(e.waffe); });
}

export const verbesserung = (id) => Math.min(VERBESSERUNGEN[id].preise.length, stand.verbesserungen[id] ?? 0);
export const wirkung = (id) => verbesserung(id) * VERBESSERUNGEN[id].wirkung;
export function verbessern(id) {
  const preis = VERBESSERUNGEN[id].preise[verbesserung(id)];
  if (preis === undefined || !bezahlen(preis)) return false;
  stand.verbesserungen[id] = verbesserung(id) + 1; sichern(); return true;
}

// Zuschlag auf verdientes Geld: Verbesserung plus eigene Waffe
export const verdienstFaktor = (w) => 1 + wirkung('verdienst') + (w ? STUFEN[w.stufe].verdienst : 0);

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

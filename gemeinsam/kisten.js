// Kisten-Rechnung ohne Anzeige. Anzeige und Ziehung benutzen dieselbe Funktion chancen(), darum stimmt die Anzeige immer.
import { WAFFEN, STUFEN, KISTEN, ZUSTAND_MIN, ZUSTAND_SOCKEL, ZUSTAENDE, DIREKTKAUF_FAKTOR } from './balance.js';
import { formenFuer, designsFuer } from './formen.js';

export const TYPEN = Object.keys(WAFFEN);
export const kistenTypen = (id) => KISTEN[id].typen ?? TYPEN;

// zaehler = Kisten seit dem letzten garantierten Fund (0 bis nach - 1). Ergebnis in Prozent je Stufe.
export function chancen(id, zaehler = 0) {
  const { chancen: c, garantie: g } = KISTEN[id]; if (!g || zaehler < g.nach - 1) return c;
  const summe = c.slice(g.stufe).reduce((a, x) => a + x, 0); return c.map((x, i) => (i < g.stufe ? 0 : (x / summe) * 100));
}
export const bisGarantie = (id, zaehler) => KISTEN[id].garantie.nach - zaehler;

export function ziehen(id, zaehler = 0, zufall = Math.random) {
  const c = chancen(id, zaehler), g = KISTEN[id].garantie, aus = (l) => l[Math.min(l.length - 1, Math.floor(zufall() * l.length))];
  let wurf = zufall() * 100, stufe = c.findLastIndex((x) => x > 0);
  for (let i = 0; i < c.length; i++) { if (wurf < c[i]) { stufe = i; break; } wurf -= c[i]; }
  const typ = aus(kistenTypen(id)), zustand = Math.round((ZUSTAND_MIN + (1 - ZUSTAND_MIN) * zufall()) * 100) / 100;
  const waffe = { typ, stufe, zustand, form: aus(formenFuer(typ, stufe)) }, designs = designsFuer(stufe); if (designs.length) waffe.design = aus(designs); // Legendäre sind selbst das Design
  return { waffe, zaehler: g && stufe < g.stufe ? zaehler + 1 : 0 };
}

export const wert = ({ typ, stufe, zustand }) =>
  Math.round(WAFFEN[typ].wert * STUFEN[stufe].wert * (ZUSTAND_SOCKEL + (1 - ZUSTAND_SOCKEL) * zustand));

export const direktpreis = (typ, stufe) => Math.round(wert({ typ, stufe, zustand: 1 }) * DIREKTKAUF_FAKTOR);
export const zustandName = (z) => ZUSTAENDE.find((s) => z >= s.ab).name;

// Mittlerer Wert einer Kiste beim aktuellen Zählerstand
export function erwarteterWert(id, zaehler = 0) {
  const typen = kistenTypen(id), grund = typen.reduce((a, t) => a + WAFFEN[t].wert, 0) / typen.length, zustand = ZUSTAND_SOCKEL + (1 - ZUSTAND_SOCKEL) * (1 + ZUSTAND_MIN) / 2;
  return chancen(id, zaehler).reduce((a, c, i) => a + (c / 100) * STUFEN[i].wert, 0) * grund * zustand;
}

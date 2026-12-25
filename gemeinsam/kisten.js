// Kisten-Rechnung ohne Anzeige. Anzeige und Ziehung benutzen dieselbe Funktion chancen(), darum stimmt die Anzeige immer.
import { WAFFEN, STUFEN, KISTE, ZUSTAND_SOCKEL, ZUSTAENDE, DIREKTKAUF_FAKTOR } from './balance.js';
import { formenFuer } from './formen.js';

export const TYPEN = Object.keys(WAFFEN);

// zaehler = Kisten seit der letzten garantierten Stufe (0 bis garantieNach - 1). Ergebnis in Prozent je Stufe.
export function chancen(zaehler) {
  if (zaehler < KISTE.garantieNach - 1) return STUFEN.map((s) => s.chance);
  const summe = STUFEN.slice(KISTE.garantieStufe).reduce((a, s) => a + s.chance, 0);
  return STUFEN.map((s, i) => (i < KISTE.garantieStufe ? 0 : (s.chance / summe) * 100));
}

export const bisGarantie = (zaehler) => KISTE.garantieNach - zaehler;

export function ziehen(zaehler, zufall = Math.random) {
  const c = chancen(zaehler);
  let wurf = zufall() * 100, stufe = c.findLastIndex((x) => x > 0);
  for (let i = 0; i < c.length; i++) { if (wurf < c[i]) { stufe = i; break; } wurf -= c[i]; }
  const aus = (l) => l[Math.min(l.length - 1, Math.floor(zufall() * l.length))], typ = aus(TYPEN);
  const zustand = Math.round((KISTE.zustandMin + (1 - KISTE.zustandMin) * zufall()) * 100) / 100;
  return { waffe: { typ, stufe, zustand, form: aus(formenFuer(typ, stufe)) }, zaehler: stufe >= KISTE.garantieStufe ? 0 : zaehler + 1 };
}

export const wert = ({ typ, stufe, zustand }) =>
  Math.round(WAFFEN[typ].wert * STUFEN[stufe].wert * (ZUSTAND_SOCKEL + (1 - ZUSTAND_SOCKEL) * zustand));

export const direktpreis = (typ, stufe) => Math.round(wert({ typ, stufe, zustand: 1 }) * DIREKTKAUF_FAKTOR);
export const zustandName = (z) => ZUSTAENDE.find((s) => z >= s.ab).name;

// Mittlerer Wert einer Kiste beim aktuellen Zählerstand
export function erwarteterWert(zaehler) {
  const grund = TYPEN.reduce((a, t) => a + WAFFEN[t].wert, 0) / TYPEN.length;
  const zustand = ZUSTAND_SOCKEL + (1 - ZUSTAND_SOCKEL) * (1 + KISTE.zustandMin) / 2;
  return chancen(zaehler).reduce((a, c, i) => a + (c / 100) * STUFEN[i].wert, 0) * grund * zustand;
}

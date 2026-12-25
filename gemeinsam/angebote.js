// Tages- und Wochenangebot nach der Uhr des Geräts. Gewürfelt wird mit dem Datum: gleicher Tag, gleiches Angebot, ganz ohne Server.
import { FORMEN, STUFEN, ANGEBOT } from './balance.js';
import { designsFuer } from './formen.js';
import { wert } from './kisten.js';

const wuerfel = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const tagNr = (d) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5), seitMontag = (d) => (d.getDay() + 6) % 7;
const NORMALE = Object.keys(FORMEN).filter((f) => !FORMEN[f].basis), LEGENDAER = STUFEN.length - 1;
// Fest gemischte Reihenfolge: Jede Legendäre kommt einmal dran, bevor sich eine wiederholt
const REIHE = Object.keys(FORMEN).filter((f) => FORMEN[f].basis), z0 = wuerfel(2026); for (let i = REIHE.length - 1; i > 0; i--) { const j = Math.floor(z0() * (i + 1)); [REIHE[i], REIHE[j]] = [REIHE[j], REIHE[i]]; }
const angebot = (id, form, stufe, mehr = {}) => { const waffe = { typ: FORMEN[form].typ, form, stufe, zustand: 1, ...mehr }; return { id, waffe, preis: Math.round(wert(waffe) * ANGEBOT.faktor) }; };

export function tagesangebot(jetzt = new Date()) {
  const n = tagNr(jetzt), z = wuerfel(n * 7919), aus = (l) => l[Math.floor(z() * l.length)], l = [], stufen = Object.entries(ANGEBOT.stufen).flatMap(([s, n]) => Array(n).fill(+s));
  while (l.length < ANGEBOT.proTag) {
    const form = aus(NORMALE); if (l.some((a) => a.waffe.form === form)) continue;
    const stufe = aus(stufen); l.push(angebot(`tag ${n} ${l.length}`, form, stufe, { design: aus(designsFuer(stufe)) }));
  }
  return l;
}
export function wochenangebot(jetzt = new Date()) { const n = (tagNr(jetzt) - seitMontag(jetzt) - 4) / 7; return angebot(`woche ${n}`, REIHE[n % REIHE.length], LEGENDAER); } // Tag 4 war der erste Montag
// Millisekunden bis zum Wechsel, auch über die Zeitumstellung richtig
export const bisMorgen = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1) - d;
export const bisMontag = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7 - seitMontag(d)) - d;

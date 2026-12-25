// Kleine Helfer für die Bedienoberfläche
import { CHEATS, VERBESSERUNGEN, WAFFEN } from './balance.js';
import { stand, verbesserung, verbessern, einstellen, cheat } from './speicher.js';
import { ton, tonUmschalten, lauscher } from './ton.js';

export const el = (tag, attr = {}, ...kinder) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attr)) { if (v === undefined || v === null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'klasse') e.className = v; else if (k === 'stil') e.style.cssText = v; else e.setAttribute(k, v === true ? '' : v); }
  e.append(...kinder.flat().filter((k) => k !== null && k !== undefined && k !== false)); return e;
};
export const geld = (n) => `${Math.round(n).toLocaleString('de-CH')} $`;
export const zeit = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(2).padStart(5, '0')}`;
export const sterne = (n, von = 3) => '★'.repeat(n) + '☆'.repeat(Math.max(0, von - n));
export const WAFFEN_NAMEN = Object.fromEntries(Object.entries(WAFFEN).map(([k, v]) => [k, v.name]));

// Kaufliste der Verbesserungen; ids = welche angeboten werden
export function verbesserungen(beiKauf, ids = Object.keys(VERBESSERUNGEN)) {
  const g = el('div', { klasse: 'verbesserungen' });
  const malen = () => g.replaceChildren(...ids.map((id) => {
    const v = VERBESSERUNGEN[id], s = verbesserung(id), preis = v.preise[s], voll = preis === undefined;
    return el('button', { type: 'button', klasse: 'ware', disabled: voll || stand.geld < preis, onclick: () => { if (verbessern(id)) { ton('kauf'); malen(); beiKauf?.(id); } } },
      el('b', {}, v.name), el('small', {}, v.text), el('span', { klasse: 'punkte' }, '●'.repeat(s) + '○'.repeat(v.preise.length - s)), el('span', { klasse: 'preis' }, voll ? 'fertig' : geld(preis)));
  }));
  malen(); g.neu = malen; return g;
}

// Geld zum Ausprobieren. Wer Geld anzeigt, hört auf 'geldwechsel'
function cheats() {
  const knopf = (art, text) => el('button', { type: 'button', onclick: () => { cheat(art); ton('geld'); document.dispatchEvent(new Event('geldwechsel')); } }, text);
  return el('details', { klasse: 'cheats' }, el('summary', {}, 'Cheat-Menü'), el('div', {}, knopf('plus', `+${geld(CHEATS.plus)}`), knopf('mal', `Kontostand x ${CHEATS.mal}`)));
}

// Regler für Ton und Maus, dazu das Cheat-Menü: Startseite, Startkarte und Pause. Wird sofort im Browser gespeichert.
export function einstellungen() {
  const regler = (name, text, min, max) => {
    const w = el('output', {}, `${Math.round(stand[name] * 100)} %`);
    return el('label', { klasse: 'regler' }, el('span', {}, text), el('input', { type: 'range', min, max, step: 0.05, value: stand[name],
      oninput: (e) => { einstellen(name, +e.target.value); if (name === 'musik') lauscher.wechsel?.(); w.textContent = `${Math.round(stand[name] * 100)} %`; }, onchange: () => { if (name === 'ton' || name === 'musik') { if (stand.stumm) tonUmschalten(); if (name === 'ton') ton('pistole'); } } }), w);
  };
  const stumm = el('button', { type: 'button', onclick: () => tonUmschalten() }), malen = () => { stumm.textContent = stand.stumm ? 'Stumm: Ton einschalten' : 'Alles stumm schalten'; stumm.setAttribute('aria-pressed', String(stand.stumm)); }; malen(); document.addEventListener('tonwechsel', malen);
  return el('div', { klasse: 'einstellungen' }, el('div', {}, stumm), regler('ton', 'Effekte', 0, 1), regler('musik', 'Musik', 0, 1), regler('maus', 'Mausgeschwindigkeit', 0.1, 3), regler('mausZielen', 'Maus beim Zielen', 0.1, 2), cheats());
}

// Steht unten auf jeder Karte (Start, Pause, Menü, Ergebnis), nie während einer laufenden Runde
export const urheber = () => el('p', { klasse: 'urheber' }, 'Erstellt von ', el('a', { href: 'https://n-brand.github.io/portfolio/', target: '_blank', rel: 'noopener' }, 'Nicolas Brand'));

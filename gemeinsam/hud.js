import { el, geld } from './anzeige.js';
import { stand } from './speicher.js';
import { STUFEN } from './balance.js';
import { designName } from './formen.js';

const id = (n) => document.getElementById(n);
export class Hud {
  constructor(r) { this.r = r; this.t = null; }
  geld() { const e = id('geld'), n = geld(stand.geld); if (e.textContent !== n) { e.textContent = n; e.classList.remove('puls'); void e.offsetWidth; e.classList.add('puls'); } }
  // zeilen = [[Text, Wert], ...]
  info(zeilen) { const s = JSON.stringify(zeilen); if (s === this.alt) return; this.alt = s; id('info').replaceChildren(...zeilen.map(([a, b, k]) => el('div', { klasse: k ?? '' }, el('span', {}, a), el('b', {}, String(b))))); }
  waffen(w) {
    const a = w.akt; if (!a) return;
    id('munition').replaceChildren(el('b', { klasse: a.mag === 0 ? 'leer' : '' }, w.laden > 0 ? 'lädt …' : String(a.mag)), w.laden > 0 ? '' : ` / ${a.voll}`);
    id('waffen').replaceChildren(...(w.liste.length > 1 || a.eigen !== undefined ? w.liste.map((x, i) => el('div', { klasse: x === a ? 'an' : '', stil: x.eigen ? `--f:${STUFEN[x.eigen.stufe].farbe}` : '' }, w.liste.length > 1 ? el('kbd', {}, String(i + 1)) : null, x.name, el('small', {}, x.eigen ? designName(x.eigen) : 'Leihwaffe'))) : []));
  }
  treffer(stark) { const e = id('treffer'); e.className = ''; void e.offsetWidth; e.className = stark ? 'an stark' : 'an'; }
  meldung(text, art = '', dauer = 1.6) { const e = id('meldung'); e.textContent = text; e.className = ''; void e.offsetWidth; e.className = `an ${art}`; clearTimeout(this.t); this.t = setTimeout(() => { e.className = ''; }, dauer * 1000); }
  hinweis(text) { id('hinweis').textContent = text ?? ''; }
  schritt() {
    const w = this.r.waffen, S = w.akt?.werte, z = w.zielGrad, f = id('fernrohr'), k = id('kreuz'), scope = !!S?.fernrohr && z > 0.75; f.hidden = !scope; k.hidden = scope || !S || !!this.r.ohneKreuz;
    if (S) k.style.setProperty('--s', `${Math.round(5 + (z > 0.6 ? S.streuungZiel : S.streuung) * (1 + w.aufweiten * 0.6) * 720 * (S.zoom ** z) + w.kick * 9)}px`);
  }
}

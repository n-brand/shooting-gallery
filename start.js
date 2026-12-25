// Startseite: Schiessstand, Kisten, Inventar, Laden, Register, Einstellungen. Die einzelnen Teile stehen in start/
import { SCHIESSSTAND } from './gemeinsam/balance.js';
import * as S from './gemeinsam/speicher.js';
import { el, geld, sterne, verbesserungen, einstellungen } from './gemeinsam/anzeige.js';
import { tonUmschalten } from './gemeinsam/ton.js';
import './gemeinsam/musik.js';
import { AUSSEHEN } from './spiele/schiessstand/staende.js';
import { kistenMalen } from './start/kisten.js';
import { inventarMalen } from './start/inventar.js';
import { ladenMalen } from './start/laden.js';
import { registerMalen } from './start/register.js';

const id = (n) => document.getElementById(n);
id('handy').hidden = matchMedia('(any-pointer: fine)').matches;

function haupt() {
  const st = S.stand.staende;
  id('haupt').replaceChildren(...Object.entries(SCHIESSSTAND.staende).map(([k, s]) => { const offen = st.offen.includes(k), b = st.best[k];
    return el('article', { klasse: 'standinfo', stil: `--f:${AUSSEHEN[k].karte}` }, el('b', {}, s.name), el('span', {}, s.text), el('small', {}, offen ? (b === undefined ? 'Noch nicht gespielt' : `${sterne(s.sterne.filter((x) => b >= x).length)}  ${b} Punkte`) : `Im Spiel freischalten: ${geld(s.preis)}`)); }),
    el('a', { klasse: 'knopf haupt gross', href: 'spiel.html?spiel=schiessstand' }, 'Schiessstand spielen'));
}
const ausbau = verbesserungen(() => alles(false)); id('ausbau').append(ausbau);
// mitFunden = false lässt Inventar und Register stehen, solange das Kistenband läuft
function alles(mitFunden = true) { id('geld').textContent = geld(S.stand.geld); id('ton').textContent = S.stand.stumm ? 'Ton aus' : 'Ton an'; kistenMalen(alles); if (mitFunden) { inventarMalen(alles); registerMalen(); } ladenMalen(alles); ausbau.neu(); }
id('einstellungen').append(einstellungen()); for (const n of ['tonwechsel', 'geldwechsel']) document.addEventListener(n, () => alles(false));
id('ton').addEventListener('click', () => tonUmschalten());
id('reset').addEventListener('click', (e) => { const k = e.currentTarget; if (!k.dataset.sicher) { k.dataset.sicher = 1; k.textContent = 'Wirklich alles löschen?'; setTimeout(() => { delete k.dataset.sicher; k.textContent = 'Spielstand löschen'; }, 3000); return; } S.zuruecksetzen(); haupt(); alles(); });
addEventListener('pageshow', (e) => { if (e.persisted) { S.neuLaden(); haupt(); alles(); } });
haupt(); alles();

// Startseite: Testspiele, Waffenkiste, Inventar, Laden
import * as THREE from './lib/three.module.min.js';
import { WAFFEN, STUFEN, KISTE, SCHIESSSTAND } from './gemeinsam/balance.js';
import { chancen, bisGarantie, erwarteterWert, wert, direktpreis, zustandName, TYPEN } from './gemeinsam/kisten.js';
import * as S from './gemeinsam/speicher.js';
import { el, geld, sterne, bewertung, verbesserungen, einstellungen } from './gemeinsam/anzeige.js';
import { waffenModell } from './gemeinsam/modelle.js';
import { ton, tonUmschalten, stufenTon } from './gemeinsam/ton.js';
import './gemeinsam/musik.js';
import { AUSSEHEN } from './spiele/schiessstand/staende.js';
import { SPIELE, ladeInfo } from './spiele/liste.js';

const id = (n) => document.getElementById(n);
const infos = await Promise.all(SPIELE.map(ladeInfo));
id('handy').hidden = matchMedia('(any-pointer: fine)').matches;

// ---- Kleine Waffenbilder: ein gemeinsamer Zeichner, Ergebnis als Bilddatei im Speicher ----
const bilder = new Map(); let foto = null;
function waffenBild(w) {
  const s = `${w.typ}${w.stufe}${Math.round(w.zustand * 10)}`; if (bilder.has(s)) return bilder.get(s);
  try {
    foto ??= (() => { const z = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); z.setSize(320, 150, false); z.toneMapping = THREE.ACESFilmicToneMapping; const sz = new THREE.Scene(), k = new THREE.OrthographicCamera(-1, 1, 0.47, -0.47, 0.01, 10); lichter(sz); return { z, sz, k }; })();
    const m = waffenModell(w.typ, w), b = new THREE.Box3().setFromObject(m), g = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), h = Math.max(g.z / 1.9, g.y / 0.85);
    foto.sz.add(m); foto.k.position.set(c.x + 2, c.y + 0.35, c.z - 0.25); foto.k.lookAt(c); foto.k.zoom = 1 / h; foto.k.updateProjectionMatrix(); foto.z.render(foto.sz, foto.k); foto.sz.remove(m); const u = foto.z.domElement.toDataURL(); bilder.set(s, u); return u;
  } catch { return ''; }
}
function lichter(s) { s.add(new THREE.HemisphereLight(0xe8f0ff, 0x6b5b45, 2.6)); const l = new THREE.DirectionalLight(0xfff0dc, 4); l.position.set(2, 3, 1.5); s.add(l); const f = new THREE.DirectionalLight(0x9fc4ff, 1.6); f.position.set(-1, 0.5, -2); s.add(f); }

// ---- Testspiele ----
const HAUPT = 'schiessstand';
function haupt() {
  const i = infos.find((x) => x.id === HAUPT), st = S.stand.staende;
  id('haupt').replaceChildren(...Object.entries(SCHIESSSTAND.staende).map(([k, s]) => { const offen = st.offen.includes(k), b = st.best[k];
    return el('article', { klasse: 'standinfo', stil: `--f:${AUSSEHEN[k].karte}` }, el('b', {}, s.name), el('span', {}, s.text), el('small', {}, offen ? (b === undefined ? 'Noch nicht gespielt' : `${sterne(s.sterne.filter((x) => b >= x).length)}  ${b} Punkte`) : `Im Spiel freischalten: ${geld(s.preis)}`)); }),
    el('a', { klasse: 'knopf haupt gross', href: `spiel.html?spiel=${i.id}` }, 'Schiessstand spielen'));
}
function spiele() {
  haupt();
  id('spielliste').replaceChildren(...infos.filter((i) => i.id !== HAUPT).map((i, n) => {
    const b = S.stand.best[i.id];
    return el('article', { klasse: 'spielkarte', stil: `--f:${i.farbe}` }, el('a', { klasse: 'titelbild', href: `spiel.html?spiel=${i.id}`, 'aria-label': `${i.name} spielen` }, el('span', {}, String(n + 1)), el('b', {}, i.name)), el('p', {}, i.kurz),
      el('dl', {}, el('dt', {}, 'Bestwert'), el('dd', {}, b === undefined ? 'noch nicht gespielt' : i.best(b)), el('dt', {}, 'Dein Spass'), el('dd', {}, bewertung(S.stand.spass[i.id], (p) => { S.bewerten(i.id, p); }))), el('a', { klasse: 'knopf haupt', href: `spiel.html?spiel=${i.id}` }, 'Spielen'));
  }));
}

// ---- Kiste ----
let oeffnet = false;
function kistenInfo() {
  const z = S.stand.kistenZaehler, c = chancen(z), rest = bisGarantie(z), arm = S.stand.geld < KISTE.preis, prozent = (x) => (x === 0 ? '0 %' : `${x.toFixed(Number.isInteger(x) ? 0 : 1).replace('.', ',')} %`);
  id('kisteninfo').replaceChildren(el('table', { klasse: 'chancen' }, el('caption', {}, 'Chancen deiner nächsten Kiste'), ...STUFEN.map((s, i) => el('tr', { stil: `--f:${s.farbe}` }, el('th', { scope: 'row' }, s.name), el('td', { klasse: 'balken' }, el('i', { stil: `width:${c[i]}%` })), el('td', {}, prozent(c[i]))))),
    el('p', {}, rest === 1 ? 'Garantie: Diese Kiste enthält mindestens Selten.' : `Spätestens in ${rest} Kisten ist mindestens Selten garantiert.`), el('div', { klasse: 'zaehler', role: 'img', 'aria-label': `${z} von ${KISTE.garantieNach} Kisten bis zur Garantie` }, ...Array.from({ length: KISTE.garantieNach }, (_, i) => el('i', { klasse: i < z ? 'an' : '' }))),
    el('p', { klasse: 'klein' }, `Jede Waffenart ist gleich wahrscheinlich. Im Schnitt ist der Inhalt dieser Kiste ${geld(erwarteterWert(z))} wert, sie kostet ${geld(KISTE.preis)}.`),
    el('button', { type: 'button', klasse: 'haupt', id: 'oeffnen', disabled: arm || oeffnet, onclick: oeffnen }, `Kiste öffnen für ${geld(KISTE.preis)}`), arm ? el('p', { klasse: 'klein' }, `Dir fehlen ${geld(KISTE.preis - S.stand.geld)}. Geld gibt es in den Testspielen.`) : '');
}
const B = (() => {
  try {
    const c = id('kistenbild'), z = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true }); z.setPixelRatio(Math.min(2, devicePixelRatio)); z.toneMapping = THREE.ACESFilmicToneMapping;
    const s = new THREE.Scene(), k = new THREE.PerspectiveCamera(32, 1, 0.1, 50); k.position.set(0, 1.9, 5.2); k.lookAt(0, 0.55, 0); lichter(s);
    const holz = new THREE.MeshStandardMaterial({ color: 0x4d5a3a, roughness: 0.7 }), rand = new THREE.MeshStandardMaterial({ color: 0x2b2f33, metalness: 0.6, roughness: 0.4 }), innen = new THREE.MeshStandardMaterial({ color: 0x15130f });
    const kiste = new THREE.Group(), box = (m, w, h, d, x, y, zz, g) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, zz); g.add(o); return o; };
    box(holz, 2, 0.06, 1, 0, 0.03, 0, kiste); box(holz, 2, 0.6, 0.07, 0, 0.3, 0.47, kiste); box(holz, 2, 0.6, 0.07, 0, 0.3, -0.47, kiste); box(holz, 0.07, 0.6, 1, -0.97, 0.3, 0, kiste); box(holz, 0.07, 0.6, 1, 0.97, 0.3, 0, kiste); box(innen, 1.86, 0.02, 0.88, 0, 0.07, 0, kiste);
    for (const x of [-0.6, 0.6]) box(rand, 0.12, 0.62, 1.04, x, 0.3, 0, kiste).scale.set(1, 1, 1.0); for (const x of [-0.6, 0.6]) box(innen, 0.13, 0.5, 0.86, x, 0.34, 0, kiste);
    const deckel = new THREE.Group(); deckel.position.set(0, 0.61, -0.5); kiste.add(deckel); box(holz, 2.04, 0.16, 1.04, 0, 0.08, 0.5, deckel); for (const x of [-0.6, 0.6]) box(rand, 0.13, 0.18, 1.07, x, 0.085, 0.5, deckel); box(rand, 0.22, 0.2, 0.05, 0, 0.02, 1.04, deckel); s.add(kiste);
    const licht = new THREE.PointLight(0xffffff, 0, 6); licht.position.set(0, 0.5, 0); s.add(licht);
    const waffe = new THREE.Group(); s.add(waffe); const b = { z, s, k, kiste, deckel, licht, waffe, t: -1, w: null };
    const gr = () => { const w = c.clientWidth, h = c.clientHeight; if (!w) return; z.setSize(w, h, false); k.aspect = w / h; k.fov = w / h < 1.2 ? 46 : 32; k.updateProjectionMatrix(); }; new ResizeObserver(gr).observe(c); gr();
    let alt = performance.now(); z.setAnimationLoop((n) => { const dt = Math.min(0.05, (n - alt) / 1000); alt = n; kistenBild(b, dt); z.render(s, k); }); return b;
  } catch { return null; }
})();
// Die Kiste verrät vor dem Aufgehen nichts: jede Öffnung sieht bis zum Aufdecken genau gleich aus.
function kistenBild(b, dt) {
  const auf = KISTE.dauer * 0.72; b.uhr = (b.uhr ?? 0) + dt;
  if (b.t < 0) { b.kiste.rotation.set(0, Math.sin(b.uhr * 0.6) * 0.25, 0); b.kiste.position.y = 0; b.deckel.rotation.x += (0 - b.deckel.rotation.x) * Math.min(1, dt * 6); b.licht.intensity *= 0.9; return; }
  const v = b.t; b.t += dt; b.kiste.rotation.y *= 1 - Math.min(1, dt * 6);
  if (b.t < auf) { const p = (b.t % 0.62) / 0.62, st = p < 0.45 ? Math.sin(p * 45) * 0.05 * (1 - p) : 0; b.kiste.rotation.z = st; b.kiste.position.y = Math.abs(st) * 1.2; if (Math.floor(b.t / 0.62) !== Math.floor(v / 0.62) || v === 0) ton('ruetteln'); return; }
  if (v < auf) { ton('aufgehen'); b.kiste.rotation.z = b.kiste.position.y = 0; b.licht.color.set(STUFEN[b.w.stufe].farbe); b.waffe.clear(); b.waffe.add(waffenModell(b.w.typ, b.w)); const m = b.waffe.children[0], bx = new THREE.Box3().setFromObject(m), g = 1.7 / Math.max(bx.getSize(new THREE.Vector3()).z, 0.55), c = bx.getCenter(new THREE.Vector3()); m.scale.setScalar(g); m.position.copy(c).multiplyScalar(-g); }
  const p = Math.min(1, (b.t - auf) / (KISTE.dauer - auf)), w = 1 - (1 - p) ** 3; b.deckel.rotation.x = -1.95 * w; b.licht.intensity = 26 * w; b.waffe.position.set(0, 0.35 + 1.0 * w, 0.2 * w); b.waffe.scale.setScalar(0.25 + 0.75 * w); b.waffe.rotation.y = Math.PI / 2 + (1 - w) * 2 + Math.sin((b.t - auf) * 0.7) * 0.45;
  if (p >= 1 && !b.fertig) { b.fertig = true; b.aufdecken(); }
}
function oeffnen() {
  if (oeffnet) return; const w = S.kisteOeffnen(); if (!w) { ton('nein'); return; }
  oeffnet = true; alles(false); id('ergebnis').replaceChildren(el('button', { type: 'button', onclick: () => { if (B && B.t < KISTE.dauer * 0.71) B.t = KISTE.dauer * 0.71; } }, 'Überspringen'));
  if (B) { B.waffe.clear(); B.w = w; B.t = 0; B.fertig = false; B.aufdecken = () => zeigen(w); } else zeigen(w);
}
function zeigen(w) {
  oeffnet = false; stufenTon(w.stufe); const s = STUFEN[w.stufe], v = wert(w);
  const schluss = () => { if (B) { B.t = -1; B.waffe.clear(); } id('ergebnis').replaceChildren(); alles(); };
  id('ergebnis').replaceChildren(el('div', { klasse: 'fund', stil: `--f:${s.farbe}` }, el('b', {}, WAFFEN[w.typ].name), el('span', { klasse: 'stufe' }, s.name), el('span', {}, `Zustand ${Math.round(w.zustand * 100)} % (${zustandName(w.zustand)}), Wert ${geld(v)}`),
    el('div', {}, el('button', { type: 'button', klasse: 'haupt', onclick: () => { ton('klick'); schluss(); } }, 'Behalten'), el('button', { type: 'button', onclick: () => { S.verkaufen(w.id); ton('geld'); schluss(); } }, `Verkaufen für ${geld(v)}`))));
  alles();
}

// ---- Inventar und Laden ----
function inventar() {
  const l = [...S.stand.waffen].sort((a, b) => b.stufe - a.stufe || wert(b) - wert(a));
  id('inventar').replaceChildren(...(l.length ? l.map((w) => { const s = STUFEN[w.stufe], an = S.stand.gewaehlt[w.typ] === w.id, v = wert(w);
    return el('article', { klasse: `waffe${an ? ' an' : ''}`, stil: `--f:${s.farbe}` }, el('img', { src: waffenBild(w), alt: '' }), el('b', {}, WAFFEN[w.typ].name), el('span', { klasse: 'stufe' }, s.name), el('small', {}, `Zustand ${Math.round(w.zustand * 100)} % (${zustandName(w.zustand)})`), el('small', {}, `+${Math.round(s.verdienst * 100)} % Geld${s.ruhe ? `, −${Math.round(s.ruhe * 100)} % Rückstoss` : ''}`),
      el('div', {}, an ? el('span', { klasse: 'marke' }, 'Ausgerüstet') : el('button', { type: 'button', onclick: () => { S.waehlen(w.id); ton('schlitten'); alles(); } }, 'Ausrüsten'), el('button', { type: 'button', onclick: (e) => sicher(e.currentTarget, w.stufe >= 2, () => { S.verkaufen(w.id); ton('geld'); alles(); }) }, `Verkaufen ${geld(v)}`))); }) : [el('p', {}, 'Du hast gerade keine eigene Waffe. In den Testspielen bekommst du Leihwaffen.')]));
}
// Wertvolles fragt einmal nach
function sicher(knopf, fragen, fn) { if (!fragen || knopf.dataset.sicher) return fn(); knopf.dataset.sicher = 1; const alt = knopf.textContent; knopf.textContent = 'Wirklich verkaufen?'; setTimeout(() => { if (knopf.isConnected) { delete knopf.dataset.sicher; knopf.textContent = alt; } }, 2500); }
let ladenStufe = 0;
function laden() {
  id('direkt').replaceChildren(el('div', { klasse: 'reiter' }, ...STUFEN.map((s, i) => el('button', { type: 'button', stil: `--f:${s.farbe}`, 'aria-pressed': String(i === ladenStufe), onclick: () => { ladenStufe = i; ton('klick'); laden(); } }, s.name))),
    el('div', { klasse: 'raster' }, ...TYPEN.map((t) => { const p = direktpreis(t, ladenStufe), s = STUFEN[ladenStufe]; return el('article', { klasse: 'waffe', stil: `--f:${s.farbe}` }, el('img', { src: waffenBild({ typ: t, stufe: ladenStufe, zustand: 1 }), alt: '' }), el('b', {}, WAFFEN[t].name), el('span', { klasse: 'stufe' }, s.name), el('small', {}, `+${Math.round(s.verdienst * 100)} % Geld${s.ruhe ? `, −${Math.round(s.ruhe * 100)} % Rückstoss` : ''}`), el('div', {}, el('button', { type: 'button', disabled: S.stand.geld < p, onclick: () => { if (S.direktKaufen(t, ladenStufe)) { ton('kauf'); alles(); } } }, `Kaufen ${geld(p)}`))); })));
}
const ausbau = verbesserungen(() => alles()); id('ausbau').append(ausbau);
function alles(mitInventar = true) { id('geld').textContent = geld(S.stand.geld); id('ton').textContent = S.stand.stumm ? 'Ton aus' : 'Ton an'; kistenInfo(); if (mitInventar) inventar(); laden(); ausbau.neu(); }
id('einstellungen').append(einstellungen()); document.addEventListener('tonwechsel', () => alles(false));
id('ton').addEventListener('click', () => tonUmschalten());
id('reset').addEventListener('click', (e) => { const k = e.currentTarget; if (!k.dataset.sicher) { k.dataset.sicher = 1; k.textContent = 'Wirklich alles löschen?'; setTimeout(() => { delete k.dataset.sicher; k.textContent = 'Spielstand löschen'; }, 3000); return; } S.zuruecksetzen(); spiele(); alles(); });
addEventListener('pageshow', (e) => { if (e.persisted) { S.neuLaden(); spiele(); alles(); } });
spiele(); alles();

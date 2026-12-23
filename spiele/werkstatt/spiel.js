import * as THREE from '../../lib/three.module.min.js';
import { WERKSTATT as Z } from '../../gemeinsam/balance.js';
import { material, farbe } from '../../gemeinsam/bau.js';
import { ton, serienTon } from '../../gemeinsam/ton.js';
import { el, geld } from '../../gemeinsam/anzeige.js';
import { AUFTRAEGE, berechnen, erfuellt } from './auftraege.js';
import { bauModell } from './modell.js';

const WERTE = { genau: ['Genauigkeit', '', 10], ruhig: ['Ruhig', '', 10], leise: ['Leise', '', 10], gewicht: ['Gewicht', ' kg', 5], schuss: ['Schuss', '', 28] };
const mischen = (l) => l.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);

export class Spiel {
  constructor(r) {
    this.r = r; this.auftraege = mischen(AUFTRAEGE).slice(0, Z.auftraege); this.nr = 0; this.lohn = 0; this.zeilen = []; this.amTisch = true; this.testRest = 0; this.treffer = 0; this.getestet = false; this.scheiben = []; r.handAus = true;
    this.wahl = this._anfang(); const b = r.bau, holz = material('holz');
    b.himmel({ schatten: 26, mitte: [0, 0, -14], sonne: [12, 28, 18] }); b.boden('beton', 0xe3ddd0); b.huegel(14, 150);
    // Werkbank links neben dem Stand, dort steht beim Bauen die Kamera
    b.block({ pos: [30, 0.45, -1.4], groesse: [5, 0.9, 1.6], mat: material('holz', 0xffffff, [3, 1]), material: 'holz' }); b.block({ pos: [30, 1.6, -2.5], groesse: [9, 3.2, 0.2], mat: material('holz', 0xd8c4a4, [5, 2]), material: 'holz' });
    for (let i = 0; i < 6; i++) { b.deko(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.5 + (i % 3) * 0.12, 0.05), farbe(0x3b444d, { metalness: 0.4 })), [27.6 + i * 0.32, 2.2, -2.35], [0, 0, 0]); b.deko(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.06), farbe([0xc8452f, 0x3b7fb5, 0xd9a52e][i % 3])), [27.6 + i * 0.32, 2.45 + (i % 3) * 0.06, -2.33]); }
    this.drehteller = new THREE.Group(); this.drehteller.position.set(30, 1.32, -0.9); r.szene.add(this.drehteller); const lampe = new THREE.PointLight(0xfff0d0, 9, 8); lampe.position.set(29.4, 2.6, 0.4); r.szene.add(lampe);
    // Teststand
    b.block({ pos: [0, 0.5, -0.95], groesse: [5, 1, 0.5], mat: material('holz', 0xffffff, [3, 1]), material: 'holz' }); b.block({ pos: [0, 2, -40], groesse: [24, 4, 0.5], mat: material('stein', 0xffffff, [12, 2]), material: 'stein' });
    for (const x of [-9, 9]) b.block({ pos: [x, 1.2, -20], groesse: [0.4, 2.4, 40], mat: material('stein', 0xffffff, [20, 1]), material: 'stein' }); b.schild('TESTSTAND', { pos: [0, 3.2, -39.7], breite: 6, hoehe: 0.9, grund: '#2c5168' });
    r.spieler.stellen(0, 0, 0.2); r.spieler.grenzen = { x: [-2, 2], z: [0, 1] }; this._modell();
  }
  _anfang() { return { lauf: 'kurz', magazin: 'klein', schaft: 'ohne', visier: 'offen', muendung: 'ohne' }; }
  get auftrag() { return this.auftraege[this.nr]; }
  start() { this._werkbank(); }
  _modell() { this.drehteller.clear(); const m = bauModell(this.wahl), b = new THREE.Box3().setFromObject(m).getCenter(new THREE.Vector3()); m.position.sub(b); m.traverse((o) => { o.castShadow = true; }); this.drehteller.add(m); }

  _werkbank() {
    this.amTisch = true; this.r.handAus = true; this.r.hud.hinweis(''); const a = this.auftrag, w = berechnen(this.wahl), alles = a.wuensche.every((x) => erfuellt(w, x)), geldOk = w.kosten <= a.budget;
    const wunsch = ([k, art, z]) => el('li', { klasse: erfuellt(w, [k, art, z]) ? 'ok' : 'fehlt' }, `${WERTE[k][0]} ${art === 'min' ? 'mindestens' : 'höchstens'} ${String(z).replace('.', ',')}${WERTE[k][1]}`, el('b', {}, `${String(w[k]).replace('.', ',')}${WERTE[k][1]}`));
    const teile = Object.entries(Z.teile).map(([art, t]) => el('div', { klasse: 'teil' }, el('span', {}, t.name), el('div', {}, ...Object.entries(t.wahl).map(([id, x]) => el('button', { type: 'button', 'aria-pressed': String(this.wahl[art] === id), onclick: () => { this.wahl[art] = id; this.getestet = false; this.treffer = 0; ton('magRein'); this._modell(); this._werkbank(); } }, x.name, el('small', {}, `${x.kosten} $`))))));
    const t = this.r.menue(el('p', { klasse: 'klein' }, `Auftrag ${this.nr + 1} von ${Z.auftraege}`), el('h1', {}, a.kunde), el('p', {}, a.text), el('ul', { klasse: 'wuensche' }, ...a.wuensche.map(wunsch), el('li', { klasse: geldOk ? 'ok' : 'fehlt' }, `Budget höchstens ${a.budget} $`, el('b', {}, `${w.kosten} $`))), ...teile,
      el('button', { type: 'button', klasse: this.getestet ? '' : 'haupt', onclick: () => this._test() }, this.getestet ? 'Nochmal testen' : 'Am Stand testen'),
      el('button', { type: 'button', klasse: this.getestet ? 'haupt' : '', disabled: !this.getestet, onclick: () => this._abgeben() }, this.getestet ? `Abgeben${alles && geldOk ? '' : ' (Wünsche offen)'}` : 'Erst testen, dann abgeben'),
      this.getestet ? el('p', { klasse: 'klein' }, `Letzter Test: ${this.treffer} von ${Z.scheiben} Scheiben getroffen.`) : null);
    t.classList.add('seitlich'); t.querySelector('.karte').scrollTop = this.rollen ?? 0; t.querySelector('.karte').onscroll = (e) => { this.rollen = e.target.scrollTop; };
  }
  // Aus den Teilen werden echte Schiesswerte: man spürt jede Wahl
  _werte() {
    const w = berechnen(this.wahl), fern = this.wahl.visier === 'fernrohr';
    return { name: 'Kundenwaffe', schaden: 20, stoss: 5, magazin: w.schuss, takt: 0.13 + w.gewicht * 0.03, dauerfeuer: true, kugeln: 1, reichweite: 120, streuung: 0.034 - w.genau * 0.0025, streuungZiel: Math.max(0.0004, 0.02 - w.genau * 0.0021), zoom: fern ? 4 : this.wahl.visier === 'punkt' ? 1.9 : 1.4, fernrohr: fern, rueckstoss: Math.max(0.008, 0.06 - w.ruhig * 0.006), nachladen: 0.9 + w.gewicht * 0.3, dicke: 0.02, leise: w.leise >= 7, ton: w.leise >= 7 ? 'gedaempft' : 'pistole' };
  }
  _test() {
    const r = this.r; this.amTisch = false; r.handAus = false; this.treffer = 0; this.getestet = true; for (const k of this.scheiben) if (!k.weg) r.entfernen(k); this.scheiben = [];
    r.waffen.ausruesten([{ typ: 'kundenwaffe', werte: this._werte(), modell: bauModell(this.wahl) }]); r.spieler.stellen(0, 0, 0.2);
    for (let i = 0; i < Z.scheiben; i++) this.scheiben.push(r.bau.zielscheibe({ pos: [-4.5 + i * 1.8, i % 2 ? 1.2 : 2.1, -this.auftrag.abstand - (i % 3) * 1.6], radius: 0.36, beiZiel: () => { this.treffer++; serienTon(this.treffer); if (this.treffer === Z.scheiben) { r.hud.meldung('Alle getroffen!', 'gold'); r.spaeter(1, () => this._zurueck()); } } }));
    this.testRest = Z.testZeit; r.weiter(); r.hud.meldung('Testen!', 'gut', 0.9); r.hud.hinweis('Triff die Scheiben. F geht zurück zur Werkbank.');
  }
  _zurueck() { if (this.amTisch || this.r.zustand !== 'laeuft') return; this._werkbank(); }
  taste(c) { if (c === 'KeyF') this._zurueck(); }
  _abgeben() {
    const a = this.auftrag, w = berechnen(this.wahl), n = a.wuensche.filter((x) => erfuellt(w, x)).length, voll = n === a.wuensche.length && w.kosten <= a.budget, ueber = Math.max(0, w.kosten - a.budget);
    const lohn = Math.max(10, n * Z.jeWunsch + this.treffer * Z.jeScheibe + (voll ? Z.allesErfuellt : 0) - ueber); this.lohn += lohn; const echt = this.r.geldGeben(lohn); ton(voll ? 'fertig' : 'geld');
    this.zeilen.push([a.kunde, `${voll ? 'zufrieden' : n ? 'halb zufrieden' : 'unzufrieden'}, ${lohn} $`]); const letzter = this.nr + 1 >= Z.auftraege;
    const t = this.r.menue(el('h1', {}, voll ? 'Kunde zufrieden' : n ? 'Geht so' : 'Nicht bestellt'), el('table', {}, el('tr', {}, el('td', {}, 'Erfüllte Wünsche'), el('td', {}, `${n} von ${a.wuensche.length}`)), el('tr', {}, el('td', {}, 'Testscheiben'), el('td', {}, `${this.treffer} von ${Z.scheiben}`)), voll ? el('tr', {}, el('td', {}, 'Alles passt'), el('td', {}, `+${Z.allesErfuellt} $`)) : null, ueber ? el('tr', {}, el('td', {}, 'Über dem Budget'), el('td', {}, `−${ueber} $`)) : null, el('tr', { klasse: 'summe' }, el('td', {}, 'Lohn mit Zuschlägen'), el('td', {}, geld(echt)))),
      el('button', { type: 'button', klasse: 'haupt', onclick: () => { if (letzter) { this._ende(); return; } this.nr++; this.getestet = false; this.treffer = 0; this.wahl = this._anfang(); this._modell(); this.rollen = 0; this._werkbank(); } }, letzter ? 'Feierabend' : 'Nächster Auftrag')); t.classList.add('seitlich');
  }
  _ende() { this.r.beenden({ titel: 'Feierabend', best: this.lohn, zeilen: [...this.zeilen, ['Lohn ohne Zuschläge', geld(this.lohn)]] }); }
  kamera(k) { if (this.amTisch) { const breit = innerWidth > 800; k.position.set(30 + (breit ? 0.33 : 0), 1.55, 0.35); k.rotation.set(-0.18, 0, 0, 'YXZ'); if (k.fov !== 55) { k.fov = 55; k.updateProjectionMatrix(); } } }
  schritt(dt) {
    if (this.amTisch) { this.drehteller.rotation.y += dt * 0.45; this.r.hud.info([]); return; }
    if (this.r.zustand !== 'laeuft') return; this.testRest -= dt; this.r.hud.info([['Zeit', Math.ceil(Math.max(0, this.testRest)), 'gross'], ['Scheiben', `${this.treffer} von ${Z.scheiben}`]]); if (this.testRest <= 0) this._zurueck();
  }
}

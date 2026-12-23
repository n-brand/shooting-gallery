import * as THREE from '../../lib/three.module.min.js';
import { SCHIESSSTAND as Z, ZERSTOERUNG } from '../../gemeinsam/balance.js';
import { material, farbe } from '../../gemeinsam/bau.js';
import { ton, serienTon } from '../../gemeinsam/ton.js';
import { el, verbesserungen, geld, sterne } from '../../gemeinsam/anzeige.js';
import { stand, standOeffnen, standWaehlen, standBest } from '../../gemeinsam/speicher.js';
import { Bauwerk } from '../../gemeinsam/bauwerke.js';
import { AUSSEHEN } from './staende.js';

const zuf = (a, b) => a + Math.random() * (b - a), wahl = (l) => l[Math.floor(Math.random() * l.length)];
const DOSEN = [0xd8452f, 0x2f7fc4, 0xe0a52a, 0x3f9a5a], FLASCHEN = [0x3f8f52, 0x9a5a24, 0x4a7fb5];

const FINALE_Z = -14;
let gewaehlt = false; // vor der ersten Runde wird der Stand gewählt, "Nochmal" bleibt beim gleichen

export class Spiel {
  constructor(r) {
    this.r = r; this.id = Z.staende[stand.staende.wahl] ? stand.staende.wahl : 'jahrmarkt'; this.S = Z.staende[this.id]; this.A = AUSSEHEN[this.id]; this.finale = null; this.serie = 0; this.besteSerie = 0; this.treffer = 0; this.schuss = 0; this.punkte = 0; this.durchgang = -1; this.laeuft = false; this.rest = 0; this.plaetze = []; this.scheiben = []; this.ziele = [];
    this._halle(); r.spieler.stellen(0, 0, 0.3); r.spieler.grenzen = { x: [-3.2, 3.2], z: [0, 1.2] };
    r.waffen.ausruesten(['pistole', 'schrotflinte', 'scharfschuetzengewehr']); this._aufbau(0); this._info();
  }
  _halle() {
    const b = this.r.bau, holz = material('holz'), dunkel = material('holz', 0xc79f78, [4, 1]);
    const A = this.A, brett = (f, w) => material(A.brett, f ?? A.brettFarbe, w); this.abbau = [];
    b.himmel({ schatten: 22, mitte: [0, 0, -10], sonne: A.sonne, oben: A.himmel[0], unten: A.himmel[1] }); b.boden(A.boden, A.bodenFarbe); b.huegel(18, 140, A.huegel);
    b.block({ pos: [0, 0.5, -0.95], groesse: [8, 1, 0.5], mat: material('holz', 0xffffff, [4, 1]), material: 'holz' }); b.block({ pos: [0, 1.02, -0.95], groesse: [8.2, 0.06, 0.62], mat: dunkel, material: 'holz' });
    for (const y of [1, 1.95]) { this._weg({ pos: [0, y - 0.04, -6.6 - (y > 1.5 ? 0.6 : 0)], groesse: [8, 0.08, 0.5], mat: brett(null, [6, 1]), material: A.klang }); for (const x of [-3.9, 0, 3.9]) this._weg({ pos: [x, y / 2 - 0.04, -6.6 - (y > 1.5 ? 0.6 : 0)], groesse: [0.12, y - 0.08, 0.3], mat: brett(null, [1, 1]), material: A.klang }); }
    for (const [y, z] of [[2.8, -14], [4.1, -17]]) this._weg({ pos: [0, y - 0.75, z + 0.12], groesse: [15, 0.35, 0.1], mat: material('holz', A.schiene, [8, 1]), material: 'holz' });
    b.block({ pos: [0, 2.6, -24], groesse: [26, 5.2, 0.4], mat: material(A.wand, A.wandFarbe, [10, 3]), material: A.klang }); for (const x of [-13, 13]) b.block({ pos: [x, 1.8, -13], groesse: [0.4, 3.6, 22], mat: material(A.wand, A.wandFarbe, [8, 2]), material: A.klang });
    for (const x of [-4.2, 4.2]) b.block({ pos: [x, 1.6, -0.95], groesse: [0.18, 3.2, 0.18], mat: dunkel, material: 'holz' }); b.schild(this.S.name.toUpperCase(), { pos: [0, 4.6, -23.75], breite: 9, hoehe: 1.1, grund: '#8a2f24', schrift: '#ffe9c2' });
    for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.71, 0.05, 2), farbe(i % 2 ? 0xf3ead8 : A.markise)); b.deko(m, [-3.9 + i * 0.71, 3.25, -0.4], [0.3, 0, 0]); }
    A.deko(b); if (A.baeume) for (const [x, z] of [[-18, -20], [19, -24], [-21, -8], [22, -12], [-10, -32], [6, -34], [15, -36]]) b.baum(x, z, zuf(1, 1.7));
    this._weg({ pos: [1.4, 1.6, -20], groesse: [0.5, 0.12, 0.5], mat: farbe(0xd4a62a, { metalness: 0.5, roughness: 0.4 }), material: 'holz' }); this._weg({ pos: [1.4, 0.77, -20], groesse: [0.14, 1.54, 0.14], mat: holz, material: 'holz' });
  }
  _weg(def) { const k = this.r.bau.block(def); this.abbau.push(k); return k; }
  start() { if (gewaehlt) this._naechster(); else this._standwahl(); }
  _standwahl() {
    const karten = Object.entries(Z.staende).map(([id, s]) => {
      const offen = stand.staende.offen.includes(id), best = stand.staende.best[id];
      return el('button', { type: 'button', klasse: 'standkarte', stil: `--f:${AUSSEHEN[id].karte}`, disabled: !offen && stand.geld < s.preis, onclick: () => {
        if (!offen) { if (standOeffnen(id, s.preis)) { ton('kauf'); this.r.hud.geld(); this._standwahl(); } return; }
        standWaehlen(id); gewaehlt = true; this.r.neuStart();
      } }, el('b', {}, s.name), el('span', {}, s.text), el('small', {}, offen ? (best === undefined ? 'Noch nicht gespielt' : `${sterne(this._sterne(best, s))}  ${best} Punkte`) : `Freischalten für ${geld(s.preis)}`), s.geld > 1 ? el('small', {}, `+${Math.round((s.geld - 1) * 100)} % Geld`) : null);
    });
    this.r.menue(el('h1', {}, 'Wähle deinen Stand'), el('p', {}, `Du hast ${geld(stand.geld)}. Freigeschaltete Stände bleiben offen.`), el('div', { klasse: 'staende' }, ...karten), el('a', { klasse: 'knopf', href: './' }, 'Zur Startseite'));
  }
  _sterne(punkte, s = this.S) { return s.sterne.filter((x) => punkte >= x).length; }
  _aufbau(art) {
    for (const z of this.ziele) this.r.entfernen(z); for (const s of this.scheiben) this.r.entfernen(s.k); this.ziele = []; this.plaetze = []; this.scheiben = [];
    if (art !== 1) for (const [y, z] of [[1, -6.6], [1.95, -7.2]]) for (let i = 0; i < 8; i++) { const p = { x: -3.4 + i * 0.97, y, z, k: null }; this.plaetze.push(p); this._bestuecken(p); }
    if (art !== 0) for (const [i, [y, z, n, v]] of [[2.8, -14, art === 1 ? 4 : 3, 2.2], [4.1, -17,art === 1 ? 3 : 2, -3.2]].entries()) for (let k = 0; k < n; k++) this._scheibe(y, z, v * this.S.tempo, (k / n) * 14 + i * 2);
    this.naechsterTeller = 2; this.naechstesGold = Z.goldAlle * 0.6;
  }
  _naechster() {
    this.durchgang++; if (this.durchgang >= Z.durchgaenge.length) { this._finale(); return; }
    const d = Z.durchgaenge[this.durchgang]; if (this.durchgang > 0) this._aufbau(this.durchgang); this.rest = d.dauer; this.r.hud.meldung(d.name, '', 1.4);
    for (let i = 3; i > 0; i--) this.r.spaeter(4.4 - i, () => { this.r.hud.meldung(String(i), '', 0.6); ton('zaehlen'); }); this.r.spaeter(4.4, () => { this.laeuft = true; this.r.hud.meldung('Los!', 'gut', 0.7); ton('los'); });
  }
  _bestuecken(p) {
    if (Math.random() < this.S.knall) return this._knalldose(p);
    const flasche = Math.random() < 0.35, def = { pos: [p.x, p.y + (flasche ? 0.185 : 0.122), p.z] }, b = this.r.bau, k = flasche ? b.flasche({ ...def, f: wahl(FLASCHEN) }) : b.dose({ ...def, f: wahl(DOSEN) });
    k.platz = p; k.wertArt = flasche ? 'flasche' : 'dose'; k.beiTreffer = (h) => this._punkt(k, h.art === 'explosion' ? 0.5 : 1); p.k = k; this.ziele.push(k); return k;
  }
  // Knalldose: räumt beim Treffer ihre Nachbarn mit ab
  _knalldose(p) {
    const k = this.r.bau.dose({ pos: [p.x, p.y + 0.122, p.z], f: 0x23201f, wertArt: 'knalldose' }); k.platz = p; const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.085, 20), farbe(0xff4a1c, { emissive: 0x7a1c00 })); k.netz.add(ring);
    k.beiTreffer = (h) => { if (k.gezaehlt || !this.laeuft) return false; const e = this._punkt(k, h.art === 'explosion' ? 0.5 : 1); this.r.spaeter(0.07, () => { const o = k.pos.clone(); this.r.entfernen(k); this.r.explosion(o, 1.75, 10, 5); }); return e; }; p.k = k; this.ziele.push(k); return k;
  }
  _scheibe(y, z, v, versatz) {
    const g = new THREE.Group(); [[0.46, 0xf4efe2, 0], [0.34, 0xd8402c, 0.012], [0.2, 0xf4efe2, 0.024], [0.09, 0xd8402c, 0.036]].forEach(([ra, f, d]) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(ra, ra, 0.05, 28), farbe(f, { roughness: 0.6 })); m.rotation.x = Math.PI / 2; m.position.z = d; g.add(m); });
    const k = this.r.bau.anmelden(g, { halb: [0.42, 0.42, 0.05], pos: [0, y, z], masse: 0, material: 'metall', keinLoch: true, wertArt: 'scheibe' }), s = { k, y, z, v, t: versatz, um: 0, weg: 0 };
    k.beiTreffer = (h) => { if (s.weg > 0) return false; s.weg = 1.7; k.durchschuss = true; const mitte = h.punkt.clone().setZ(0).distanceTo(k.pos.clone().setZ(0)) < 0.13; ton('metall'); this._punkt(k, mitte ? 2 : 1, h.punkt, mitte ? 'gold' : ''); if (mitte) this.r.hud.meldung('Mitte! Doppelt', 'gold', 0.7); return 'weg'; };
    this.scheiben.push(s);
  }
  _teller() {
    const li = Math.random() < 0.5, g = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.09, 24), farbe(0xff7a2c, { emissive: 0x401400 }));
    const k = this.r.bau.anmelden(g, { halb: [0.31, 0.12, 0.31], pos: [li ? -9 : 9, 1.2, zuf(-15, -12)], masse: 0.4, material: 'scheibe', leben: 1, wertArt: 'teller', schlaf: false, gruppe: 7, schwere: 0.62 }); k.v.set((li ? 1 : -1) * zuf(6, 8.5), zuf(8.5, 10), zuf(-0.6, 0.6)); k.w.set(0, 9, 0);
    k.beiTreffer = (h) => { ton('glas'); return this._punkt(k, 1, h.punkt); }; k.frei = true; this.ziele.push(k); ton('wurf'); this.r.spaeter(2.6, () => { if (!k.weg) this.r.entfernen(k); });
  }
  _gold() {
    const k = this.r.bau.dose({ pos: [1.4, 1.83, -20], f: 0xffc21f, wertArt: 'gold', frei: true }); k.netz.scale.setScalar(1.35); k.halb = k.halb.map((x) => x * 1.35); k.erneuern(); k.beiTreffer = (h) => { ton('gold'); this.r.hud.meldung('Goldene Dose!', 'gold', 0.9); return this._punkt(k, 1, h.punkt, 'gold'); };
    this.ziele.push(k); this.r.hud.meldung('Goldene Dose ganz hinten!', 'gold', 1); this.r.spaeter(4.5, () => { if (!k.gezaehlt) this.r.entfernen(k); });
  }
  faktor() { return Math.min(Z.serieMax, 1 + Math.floor(this.serie / Z.serieSchritt) * Z.serieFaktor); }
  _punkt(k, mal = 1, ort = k.pos, art = '') {
    if (k.gezaehlt && k.wertArt !== 'scheibe') return false; if (!this.laeuft) return false; k.gezaehlt = true;
    const vor = this.faktor(); if (mal >= 1) this.serie++; // Weggesprengtes zählt halb und nicht für die Serie
    this.treffer++; this.besteSerie = Math.max(this.besteSerie, this.serie); const f = this.faktor(), n = Z.geld[k.wertArt] * mal * f; this.punkte += Math.round(n * 10); this.r.geldGeben(n * this.S.geld, ort, art); serienTon(this.serie % 11);
    if (f > vor) this.r.hud.meldung(`${this.serie} Treffer: Geld x${String(f).replace('.', ',')}`, 'gut', 0.9); return 'weg';
  }
  vorSchuss() { if (this.finale && !this.finale.fertig) this.finale.schuesse++; }
  taste(c) { if (c === 'KeyT' && this.finale && !this.finale.fertig) this._finaleBauen(); }
  nachSchuss({ treffer }) { if (!this.laeuft) return; this.schuss++; if (!treffer) { if (this.serie >= Z.serieSchritt) { this.r.hud.meldung('Serie vorbei', '', 0.7); ton('nein'); } this.serie = 0; } else this.gut = (this.gut ?? 0) + 1; }
  _info() { if (this.finale) return this._finaleInfo(); const f = this.faktor(); this.r.hud.info([['Zeit', Math.ceil(Math.max(0, this.rest)), this.rest < 6 && this.laeuft ? 'gross heiss' : 'gross'], ['Serie', this.serie], ['Geld', `x${String(f).replace('.', ',')}`, f > 1 ? 'gut' : ''], ['Durchgang', this.durchgang < 0 ? this.S.name : `${this.durchgang + 1} von ${Z.durchgaenge.length}`]]); }
  schritt(dt) {
    for (const s of this.scheiben) {
      s.t += s.v * dt; if (s.weg > 0) { s.weg -= dt; if (s.weg <= 0) s.k.durchschuss = false; } s.um += ((s.weg > 0 ? 1.5 : 0) - s.um) * Math.min(1, dt * 13);
      const x = ((((s.t + 7) % 14) + 14) % 14) - 7; s.k.pos.set(x, s.y - 0.45 * Math.sin(s.um * 1.04), s.z); s.k.erneuern(); s.k.netz.position.copy(s.k.pos); s.k.netz.rotation.x = -s.um;
    }
    for (const p of this.plaetze) {
      const k = p.k; if (!k) continue; if (!k.weg && !k.gezaehlt && k.pos.distanceTo(k.start) > 0.45) this._punkt(k, 0.5);
      if (k.gezaehlt || k.weg || k.pos.y < p.y - 0.3) { p.k = null; this.r.spaeter(zuf(0.9, 1.8), () => { if (this.plaetze.includes(p)) this._bestuecken(p); }); if (!k.weg) this.r.spaeter(3, () => this.r.schrumpfen(k)); }
    }
    this.ziele = this.ziele.filter((k) => !k.weg);
    if (this.laeuft) {
      this.rest -= dt; if (this.durchgang >= this.S.tellerAb && (this.naechsterTeller -= dt) <= 0) { this._teller(); this.naechsterTeller = zuf(1.6, 2.8); } if ((this.naechstesGold -= dt) <= 0) { this._gold(); this.naechstesGold = Z.goldAlle * zuf(1, 1.5); }
      if (this.rest <= 0) { this.laeuft = false; ton('fertig'); this.r.hud.meldung('Zeit um!', '', 1); this.r.spaeter(1.1, () => this._laden()); }
    }
    if (this.finale) this._finaleSchritt();
    this._info();
  }
  _laden() {
    const letzter = this.durchgang === Z.durchgaenge.length - 1, g = el('b', {}, geld(stand.geld)), liste = verbesserungen(() => { g.textContent = geld(stand.geld); this.r.waffen.auffrischen(); });
    this.r.menue(el('h1', {}, 'Kurze Pause'), el('p', {}, `Bisher ${this.treffer} Treffer, längste Serie ${this.besteSerie}. Du hast `, g, '.'), liste, el('button', { type: 'button', klasse: 'haupt', onclick: () => { this.r.weiter(); this._naechster(); } }, letzter ? `Zum Finale: ${ZERSTOERUNG[this.S.finale].name} zerlegen` : `Weiter: ${Z.durchgaenge[this.durchgang + 1].name}`));
  }

  // ---- Finale: ein Bauwerk mit möglichst wenig Schuss zerlegen ----
  _finale() {
    this._aufbau(0); for (const z of this.ziele) this.r.entfernen(z); this.ziele = []; this.plaetze = []; for (const k of this.abbau) this.r.entfernen(k); this.abbau = [];
    this.fest = new Set(this.r.welt.koerper.filter((k) => !k.weg)); this.r.waffen.ausruesten(['pistole', 'schrotflinte', 'scharfschuetzengewehr', 'granatwerfer'], this.r.waffen.akt?.typ); this._finaleBauen();
  }
  _finaleBauen() {
    for (const k of [...this.r.welt.koerper]) if (!this.fest.has(k)) this.r.entfernen(k); const F = ZERSTOERUNG[this.S.finale];
    this.finale = { schuesse: 0, fertig: false, F, bau: new Bauwerk(this.r, this.S.finale, FINALE_Z) }; this.r.hud.meldung(`Finale: ${F.name}`, 'gold', 1.8); this.r.hud.hinweis(`Mit wenig Schuss zerlegen: 3 Sterne mit ${F.sterne[0]}, 2 Sterne bis ${F.sterne[1]} Schuss. T baut neu auf.`);
  }
  _finaleSterne() { const { schuesse, F } = this.finale; return schuesse <= F.sterne[0] ? 3 : schuesse <= F.sterne[1] ? 2 : 1; }
  _finaleInfo() { const { bau, F, schuesse } = this.finale; this.r.hud.info([['Finale', F.name], ['Schuss', schuesse, 'gross'], ['Zerstört', `${Math.round(bau.anteil() * 100)} % von ${Math.round(F.anteil * 100)} %`], ['Möglich', sterne(this._finaleSterne()), 'heiss']]); }
  _finaleSchritt() {
    const f = this.finale; if (f.fertig || !f.schuesse || f.bau.anteil() < f.F.anteil) return; f.fertig = true; f.sterne = this._finaleSterne(); this.punkte += f.sterne * Z.finale.punkteJeStern;
    this.r.spaeter(1.2, () => { this.r.hud.meldung(sterne(f.sterne), 'gold', 2); ton('gold'); this.r.geldGeben(f.sterne * Z.finale.geldJeStern * this.S.geld); }); this.r.spaeter(3.4, () => this._ende());
  }
  _ende() {
    const s = this._sterne(this.punkte), neu = standBest(this.id, this.punkte), naechste = this.S.sterne[s];
    this.r.beenden({ titel: `${this.S.name} geschafft`, sterne: s, best: this.punkte, zusatz: el('p', {}, `${neu ? 'Neuer Bestwert an diesem Stand! ' : ''}${naechste ? `Noch ${naechste - this.punkte} Punkte bis zum nächsten Stern.` : 'Mehr Sterne gibt es hier nicht.'}  `, el('button', { type: 'button', onclick: () => { gewaehlt = false; this.r.neuStart(); } }, 'Anderer Stand')),
      zeilen: [['Punkte', this.punkte], ['Finale', `${sterne(this.finale.sterne)}  (${this.finale.schuesse} Schuss)`], ['Treffer', this.treffer], ['Genauigkeit', `${this.schuss ? Math.round(((this.gut ?? 0) / this.schuss) * 100) : 0} %`], ['Längste Serie', this.besteSerie]] });
  }
}

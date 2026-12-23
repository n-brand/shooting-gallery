import * as THREE from '../../lib/three.module.min.js';
import { SCHIESSSTAND as Z } from '../../gemeinsam/balance.js';
import { material, farbe } from '../../gemeinsam/bau.js';
import { ton, serienTon } from '../../gemeinsam/ton.js';
import { el, verbesserungen, geld } from '../../gemeinsam/anzeige.js';
import { stand } from '../../gemeinsam/speicher.js';

const zuf = (a, b) => a + Math.random() * (b - a), wahl = (l) => l[Math.floor(Math.random() * l.length)];
const DOSEN = [0xd8452f, 0x2f7fc4, 0xe0a52a, 0x3f9a5a], FLASCHEN = [0x3f8f52, 0x9a5a24, 0x4a7fb5];

export class Spiel {
  constructor(r) {
    this.r = r; this.serie = 0; this.besteSerie = 0; this.treffer = 0; this.schuss = 0; this.punkte = 0; this.durchgang = -1; this.laeuft = false; this.rest = 0; this.plaetze = []; this.scheiben = []; this.ziele = [];
    this._halle(); r.spieler.stellen(0, 0, 0.3); r.spieler.grenzen = { x: [-3.2, 3.2], z: [0, 1.2] };
    r.waffen.ausruesten(['pistole', 'schrotflinte', 'scharfschuetzengewehr']); this._aufbau(0); this._info();
  }
  _halle() {
    const b = this.r.bau, holz = material('holz'), dunkel = material('holz', 0xc79f78, [4, 1]);
    b.himmel({ schatten: 22, mitte: [0, 0, -10], sonne: [14, 26, 16] }); b.boden('sand', 0xe6d5b0); b.huegel(18, 140);
    b.block({ pos: [0, 0.5, -0.95], groesse: [8, 1, 0.5], mat: material('holz', 0xffffff, [4, 1]), material: 'holz' }); b.block({ pos: [0, 1.02, -0.95], groesse: [8.2, 0.06, 0.62], mat: dunkel, material: 'holz' });
    for (const y of [1, 1.95]) { b.block({ pos: [0, y - 0.04, -6.6 - (y > 1.5 ? 0.6 : 0)], groesse: [8, 0.08, 0.5], mat: material('holz', 0xd9b48c, [6, 1]), material: 'holz' }); for (const x of [-3.9, 0, 3.9]) b.block({ pos: [x, y / 2 - 0.04, -6.6 - (y > 1.5 ? 0.6 : 0)], groesse: [0.12, y - 0.08, 0.3], mat: holz, material: 'holz' }); }
    for (const [y, z] of [[2.8, -14], [4.1, -17]]) b.block({ pos: [0, y - 0.75, z + 0.12], groesse: [15, 0.35, 0.1], mat: material('holz', 0xb84a3a, [8, 1]), material: 'holz' });
    b.block({ pos: [0, 2.6, -24], groesse: [26, 5.2, 0.4], mat: material('holz', 0xc3d3b0, [10, 4]), material: 'holz' }); for (const x of [-13, 13]) b.block({ pos: [x, 1.8, -13], groesse: [0.4, 3.6, 22], mat: material('holz', 0xc3d3b0, [8, 3]), material: 'holz' });
    for (const x of [-4.2, 4.2]) b.block({ pos: [x, 1.6, -0.95], groesse: [0.18, 3.2, 0.18], mat: dunkel, material: 'holz' }); b.schild('SCHIESSSTAND', { pos: [0, 4.6, -23.75], breite: 9, hoehe: 1.1, grund: '#8a2f24', schrift: '#ffe9c2' });
    for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.71, 0.05, 2), farbe(i % 2 ? 0xf3ead8 : 0xc43d2e)); b.deko(m, [-3.9 + i * 0.71, 3.25, -0.4], [0.3, 0, 0]); }
    for (const [x, z] of [[-18, -20], [19, -24], [-21, -8], [22, -12], [-10, -32], [6, -34], [15, -36]]) b.baum(x, z, zuf(1, 1.7));
    this.sockel = b.block({ pos: [1.4, 1.6, -20], groesse: [0.5, 0.12, 0.5], mat: farbe(0xd4a62a, { metalness: 0.5, roughness: 0.4 }), material: 'holz' }); b.block({ pos: [1.4, 0.77, -20], groesse: [0.14, 1.54, 0.14], mat: holz, material: 'holz' });
  }
  start() { this._naechster(); }
  _aufbau(art) {
    for (const z of this.ziele) this.r.entfernen(z); for (const s of this.scheiben) this.r.entfernen(s.k); this.ziele = []; this.plaetze = []; this.scheiben = [];
    if (art !== 1) for (const [y, z] of [[1, -6.6], [1.95, -7.2]]) for (let i = 0; i < 8; i++) { const p = { x: -3.4 + i * 0.97, y, z, k: null }; this.plaetze.push(p); this._bestuecken(p); }
    if (art !== 0) for (const [i, [y, z, n, v]] of [[2.8, -14, art === 1 ? 4 : 3, 2.2], [4.1, -17,art === 1 ? 3 : 2, -3.2]].entries()) for (let k = 0; k < n; k++) this._scheibe(y, z, v, (k / n) * 14 + i * 2);
    this.naechsterTeller = 2; this.naechstesGold = Z.goldAlle * 0.6;
  }
  _naechster() {
    this.durchgang++; if (this.durchgang >= Z.durchgaenge.length) { this._ende(); return; }
    const d = Z.durchgaenge[this.durchgang]; if (this.durchgang > 0) this._aufbau(this.durchgang); this.rest = d.dauer; this.r.hud.meldung(d.name, '', 1.4);
    for (let i = 3; i > 0; i--) this.r.spaeter(4.4 - i, () => { this.r.hud.meldung(String(i), '', 0.6); ton('zaehlen'); }); this.r.spaeter(4.4, () => { this.laeuft = true; this.r.hud.meldung('Los!', 'gut', 0.7); ton('los'); });
  }
  _bestuecken(p) {
    const flasche = Math.random() < 0.35, def = { pos: [p.x, p.y + (flasche ? 0.185 : 0.122), p.z] }, b = this.r.bau, k = flasche ? b.flasche({ ...def, f: wahl(FLASCHEN) }) : b.dose({ ...def, f: wahl(DOSEN) });
    k.platz = p; k.wertArt = flasche ? 'flasche' : 'dose'; k.beiTreffer = () => this._punkt(k); p.k = k; this.ziele.push(k); return k;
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
    const vor = this.faktor(); this.serie++; this.treffer++; this.besteSerie = Math.max(this.besteSerie, this.serie); const f = this.faktor(), n = Z.geld[k.wertArt] * mal * f; this.punkte += Math.round(n * 10); this.r.geldGeben(n, ort, art); serienTon(this.serie % 11);
    if (f > vor) this.r.hud.meldung(`${this.serie} Treffer: Geld x${String(f).replace('.', ',')}`, 'gut', 0.9); return 'weg';
  }
  nachSchuss({ treffer }) { if (!this.laeuft) return; this.schuss++; if (!treffer) { if (this.serie >= Z.serieSchritt) { this.r.hud.meldung('Serie vorbei', '', 0.7); ton('nein'); } this.serie = 0; } else this.gut = (this.gut ?? 0) + 1; }
  _info() { const f = this.faktor(); this.r.hud.info([['Zeit', Math.ceil(Math.max(0, this.rest)), this.rest < 6 && this.laeuft ? 'gross heiss' : 'gross'], ['Serie', this.serie], ['Geld', `x${String(f).replace('.', ',')}`, f > 1 ? 'gut' : ''], ['Durchgang', `${Math.min(3, Math.max(1, this.durchgang + 1))} von ${Z.durchgaenge.length}`]]); }
  schritt(dt) {
    for (const s of this.scheiben) {
      s.t += s.v * dt; if (s.weg > 0) { s.weg -= dt; if (s.weg <= 0) s.k.durchschuss = false; } s.um += ((s.weg > 0 ? 1.5 : 0) - s.um) * Math.min(1, dt * 13);
      const x = ((((s.t + 7) % 14) + 14) % 14) - 7; s.k.pos.set(x, s.y - 0.45 * Math.sin(s.um * 1.04), s.z); s.k.erneuern(); s.k.netz.position.copy(s.k.pos); s.k.netz.rotation.x = -s.um;
    }
    for (const p of this.plaetze) {
      const k = p.k; if (!k) continue; if (!k.weg && !k.gezaehlt && k.pos.distanceTo(k.start) > 0.45) this._punkt(k);
      if (k.gezaehlt || k.weg || k.pos.y < p.y - 0.3) { p.k = null; this.r.spaeter(zuf(0.9, 1.8), () => { if (this.plaetze.includes(p)) this._bestuecken(p); }); if (!k.weg) this.r.spaeter(3, () => this.r.schrumpfen(k)); }
    }
    this.ziele = this.ziele.filter((k) => !k.weg);
    if (this.laeuft) {
      this.rest -= dt; if (this.durchgang === 2 && (this.naechsterTeller -= dt) <= 0) { this._teller(); this.naechsterTeller = zuf(1.6, 2.8); } if ((this.naechstesGold -= dt) <= 0) { this._gold(); this.naechstesGold = Z.goldAlle * zuf(1, 1.5); }
      if (this.rest <= 0) { this.laeuft = false; ton('fertig'); this.r.hud.meldung('Zeit um!', '', 1); this.r.spaeter(1.1, () => (this.durchgang < Z.durchgaenge.length - 1 ? this._laden() : this._ende())); }
    }
    this._info();
  }
  _laden() {
    const g = el('b', {}, geld(stand.geld)), liste = verbesserungen(() => { g.textContent = geld(stand.geld); this.r.waffen.auffrischen(); });
    this.r.menue(el('h1', {}, 'Kurze Pause'), el('p', {}, `Bisher ${this.treffer} Treffer, längste Serie ${this.besteSerie}. Du hast `, g, '.'), liste, el('button', { type: 'button', klasse: 'haupt', onclick: () => { this.r.weiter(); this._naechster(); } }, `Weiter: ${Z.durchgaenge[this.durchgang + 1].name}`));
  }
  _ende() { this.r.beenden({ titel: 'Schiessstand geschafft', best: this.punkte, zeilen: [['Punkte', this.punkte], ['Treffer', this.treffer], ['Genauigkeit', `${this.schuss ? Math.round(((this.gut ?? 0) / this.schuss) * 100) : 0} %`], ['Längste Serie', this.besteSerie]] }); }
}

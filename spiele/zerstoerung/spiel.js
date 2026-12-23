import * as THREE from '../../lib/three.module.min.js';
import { ZERSTOERUNG as Z } from '../../gemeinsam/balance.js';
import { material, farbe } from '../../gemeinsam/bau.js';
import { ton } from '../../gemeinsam/ton.js';
import { sterne } from '../../gemeinsam/anzeige.js';

const REIHE = ['auto', 'mauer', 'turm'], ORT = -15;

export class Spiel {
  constructor(r) {
    this.r = r; this.nr = 0; this.teile = []; this.alles = []; this.ergebnis = []; this.schuesse = 0; this.fertig = false; this.ruhig = 0; this.gesamt = 0;
    const b = r.bau; b.himmel({ oben: 0x4b86c0, unten: 0xf2e2c6, sonne: [-18, 30, 18], mitte: [0, 0, -13], schatten: 22 }); b.boden('sand', 0xdac7a4); b.huegel(16, 150, 0xa89468);
    b.block({ pos: [0, 0.05, ORT], groesse: [15, 0.1, 9], mat: material('beton', 0xffffff, [6, 4]), material: 'stein', wand: false });
    for (let i = 0; i < 9; i++) b.block({ pos: [-6 + i * 1.5, 0.35, -2.2], groesse: [1.42, 0.7, 0.4], mat: material('stein', i % 2 ? 0xffffff : 0xf0c890), material: 'stein' });
    for (const [x, z] of [[-14, -20], [15, -18], [-17, -9], [18, -28], [-9, -34], [8, -36]]) b.baum(x, z, 1.3);
    r.spieler.stellen(0, 0, 0); r.spieler.grenzen = { x: [-6, 6], z: [-1.2, 4] }; r.waffen.ausruesten(['pistole', 'schrotflinte', 'scharfschuetzengewehr', 'granatwerfer']); this._aufbau();
  }
  get art() { return REIHE[this.nr]; }
  start() { this._ansage(); }
  _ansage() { const [a, b] = Z[this.art].sterne; this.r.hud.meldung(Z[this.art].name, '', 1.6); this.r.hud.hinweis(`3 Sterne bis ${a} Schuss, 2 Sterne bis ${b} Schuss. T baut das Ziel neu auf.`); }
  _aufbau() {
    const w = this.r.welt; for (const k of [...w.koerper]) if (!this.fest?.has(k)) { if (this.fest) this.r.entfernen(k); } this.fest ??= new Set(w.koerper);
    this.teile = []; this.schuesse = 0; this.fertig = false; this.ruhig = 0; this[`_${this.art}`](); this._info();
  }
  // Teil zählt für den Anteil
  _teil(k) { this.teile.push(k); return k; }
  _kaputt(k) { return k.weg || k.ab || k.pos.distanceTo(k.start) > 0.6; }
  anteil() { return this.teile.filter((k) => this._kaputt(k)).length / this.teile.length; }

  _auto() {
    const b = this.r.bau, z = ORT, lack = farbe(0x2f74b5, { roughness: 0.3, metalness: 0.4 }), dunkel = farbe(0x24282d, { roughness: 0.8 }), chrom = farbe(0xcdd5db, { metalness: 0.8, roughness: 0.25 }), glas = farbe(0xa9dcf2, { transparent: true, opacity: 0.55, roughness: 0.05 }), g = 5;
    const fest = (pos, groesse, mat) => { const k = b.block({ pos: [pos[0], pos[1] + 0.1, z + pos[2]], groesse, mat, material: 'metall', gruppe: g, wand: false }); k.beiTreffer = () => true; return k; };
    this.rumpf = [fest([0, 0.55, 0], [4.1, 0.28, 1.5], dunkel), fest([1.35, 0.8, 0], [0.9, 0.35, 0.9], farbe(0x555c63, { metalness: 0.6 })), fest([-0.25, 0.8, 0], [1.6, 0.2, 1.2], farbe(0x6b4a33))];
    const teil = (pos, groesse, mat, haltbar, masse, mehr = {}) => {
      const k = b.block({ pos: [pos[0], pos[1] + 0.1, z + pos[2]], groesse, mat, material: 'metall', gruppe: g, wand: false, masse: 0, ...mehr }); k.haltbar = haltbar * 2;
      k.beiTreffer = (h) => { if (!k.ab) { k.haltbar -= h.schaden; if (k.haltbar <= 0) this._abreissen(k, masse, h); } return true; }; return this._teil(k);
    };
    teil([1.45, 1.08, 0], [1.15, 0.08, 1.55], lack, 34, 12); teil([-1.65, 1.08, 0], [0.8, 0.08, 1.55], lack, 34, 10); teil([-0.25, 1.72, 0], [1.75, 0.08, 1.45], lack, 40, 14);
    for (const s of [-1, 1]) {
      teil([0.3, 0.86, s * 0.82], [0.95, 0.6, 0.08], lack, 30, 9); teil([-0.68, 0.86, s * 0.82], [0.95, 0.6, 0.08], lack, 30, 9); teil([1.5, 0.8, s * 0.82], [1.15, 0.42, 0.08], lack, 30, 7); teil([-1.7, 0.8, s * 0.82], [1.0, 0.42, 0.08], lack, 30, 7);
      for (const x of [0.3, -0.68]) teil([x, 1.42, s * 0.76], [0.86, 0.5, 0.04], glas, 1, 1, { material: 'glas', leben: 1 });
      for (const x of [1.35, -1.35]) { const rad = new THREE.Group(), a = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.24, 22), dunkel), n = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.26, 12), chrom); rad.add(a, n); rad.children.forEach((m) => { m.rotation.x = Math.PI / 2; }); teil([x, 0.38, s * 0.86], [0.7, 0.7, 0.24], dunkel, 38, 11, { netz: rad, material: 'gummi' }); }
    }
    teil([0.86, 1.4, 0], [0.05, 0.58, 1.4], glas, 1, 1, { material: 'glas', leben: 1 }); teil([-1.18, 1.4, 0], [0.05, 0.58, 1.4], glas, 1, 1, { material: 'glas', leben: 1 });
    teil([2.12, 0.62, 0], [0.14, 0.24, 1.7], chrom, 26, 6); teil([-2.18, 0.62, 0], [0.14, 0.24, 1.7], chrom, 26, 6);
    // Schwache Stelle: der Tank hinten, als rote Klappe sichtbar
    const tank = b.block({ pos: [-1.72, 1.0, z + 0.885], groesse: [0.17, 0.17, 0.05], mat: farbe(0xb3261c), material: 'metall', gruppe: g, wand: false, leben: 10, schutz: 85 });
    tank.beiBruch = () => { const p = tank.pos.clone(); p.z -= 0.6; p.x += 0.9; this.r.explosion(p, 5.5, 190, 11); this.rumpf[0].netz.material = farbe(0x14110f); }; tank.beiTreffer = () => true;
  }
  _abreissen(k, masse, h) {
    k.ab = true; k.setzeMasse(masse); k.erneuern(); k.wecken(); k.gruppe = 5; ton('bruch_metall'); this.r.effekte.splitter(k.pos, 'metall', 12, 5, null, 0.05);
    k.stoss(k.pos.clone().add(new THREE.Vector3(Math.random() * 0.3 - 0.15, 0.1, Math.random() * 0.3 - 0.15)), new THREE.Vector3((Math.random() - 0.5) * 3, 3.5, h.art === 'explosion' ? 0 : 2.5).multiplyScalar(masse));
  }

  _mauer() {
    const b = this.r.bau, m = [material('ziegel'), material('ziegel', 0xf3d5c4), material('ziegel', 0xe0b8a4)];
    for (let y = 0; y < 7; y++) for (let i = 0; i < 8; i++) {
      const v = y % 2 ? 0.5 : 0; let x = -4 + i + v, g = 1; if (y === 1 && i === 5) continue; // Lücke: dahinter steht das Fass
      if (y % 2 && i === 7) { g = 0.5; x -= 0.25; }
      this._teil(b.block({ pos: [x, 0.35 + y * 0.5, ORT], groesse: [g - 0.01, 0.5, 0.5], mat: m[(i * 3 + y) % 3], masse: 50 * g, material: 'stein', reibung: 0.75, leben: 60, bruch: [2, 1, 1] }));
      if (y % 2 && i === 0) this._teil(b.block({ pos: [-4.25, 0.35 + y * 0.5, ORT], groesse: [0.49, 0.5, 0.5], mat: m[y % 3], masse: 25, material: 'stein', reibung: 0.75, leben: 60, bruch: [1, 1, 2] }));
    }
    b.fass({ pos: [1.5, 0.55, ORT - 0.62], radius: 6, wucht: 11, schaden: 100, kraft: 60, schutz: 45 });
  }
  _turm() {
    const b = this.r.bau, holz = material('holz', 0xffe6c4), stein = material('stein'), H = 1.25;
    for (let e = 0; e < 5; e++) {
      const y = 0.1 + e * (H + 0.2); for (const x of [-0.95, 0.95]) for (const z of [-0.95, 0.95]) this._teil(b.block({ pos: [x, y + H / 2, ORT + z], groesse: [0.36, H, 0.36], mat: stein, masse: 45, material: 'stein', reibung: 0.8, leben: 100, bruch: [1, 3, 1] }));
      this._teil(b.block({ pos: [0, y + H + 0.1, ORT], groesse: [2.6, 0.2, 2.6], mat: holz, masse: 40, material: 'holz', reibung: 0.8 }));
    }
    const y = 0.1 + 5 * (H + 0.2); this._teil(b.block({ pos: [0, y + 0.45, ORT], groesse: [1.1, 0.9, 1.1], mat: farbe(0x3d7fb0), masse: 40, material: 'metall', reibung: 0.8 }));
    b.fass({ pos: [0, 0.55, ORT], radius: 4.6, wucht: 10, schaden: 190, kraft: 50, schutz: 80 });
    b.block({ pos: [0, 0.65, ORT + 2.2], groesse: [1.3, 1.1, 0.3], mat: material('beton'), material: 'stein', wand: false }); // Deckung: das Fass ist nur schräg zu sehen
  }

  vorSchuss() { if (!this.fertig) this.schuesse++; }
  taste(c) { if (c === 'KeyT' && !this.fertig) { this._aufbau(); this._ansage(); } }
  _info() { const s = this._sterne(); this.r.hud.info([[Z[this.art].name, `${this.nr + 1} von 3`], ['Schuss', this.schuesse, 'gross'], ['Zerstört', `${Math.round(this.anteil() * 100)} % von ${Math.round(Z[this.art].anteil * 100)} %`], ['Möglich', sterne(s), 'heiss']]); }
  _sterne() { const [a, b] = Z[this.art].sterne; return this.schuesse <= a ? 3 : this.schuesse <= b ? 2 : 1; }
  schritt() {
    if (!this.fertig && this.anteil() >= Z[this.art].anteil && this.schuesse) {
      this.fertig = true; const s = this._sterne(); this.gesamt += s; this.ergebnis.push([Z[this.art].name, `${sterne(s)}  (${this.schuesse} Schuss)`]);
      this.r.spaeter(1.2, () => { this.r.hud.meldung(sterne(s), 'gold', 2); ton('gold'); this.r.geldGeben(s * Z.geldJeStern); });
      this.r.spaeter(3.6, () => { if (++this.nr >= REIHE.length) { this.nr = REIHE.length - 1; this._ende(); } else { this._aufbau(); this._ansage(); } });
    }
    this._info();
  }
  _ende() { this.r.beenden({ titel: 'Alles zerlegt', sterne: Math.floor(this.gesamt / 3), best: this.gesamt, zeilen: [...this.ergebnis, ['Sterne', `${this.gesamt} von 9`]] }); }
}

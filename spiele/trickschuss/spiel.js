import * as THREE from '../../lib/three.module.min.js';
import { TRICKSCHUSS as Z, WAFFEN } from '../../gemeinsam/balance.js';
import { material, farbe } from '../../gemeinsam/bau.js';
import { waffenModell } from '../../gemeinsam/modelle.js';
import { eigene } from '../../gemeinsam/speicher.js';
import { ton } from '../../gemeinsam/ton.js';
import { sterne } from '../../gemeinsam/anzeige.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const RAETSEL = [
  ['Um die Ecke', 'Das Ziel steht hinter Panzerglas. Die blaue Platte rechts lenkt die Kugel um.'],
  ['Am seidenen Faden', 'Das Ziel steckt im Kasten, nur oben ist er offen. Und oben hängt etwas Schweres.'],
  ['Kettenreaktion', 'An das Ziel kommt keine Kugel. Aber Fässer zünden Fässer.'],
  ['Alles zusammen', 'Abpraller, Seil, Kugel, Fass. Finde den Anfang der Kette.'],
];

export class Spiel {
  constructor(r) {
    this.r = r; this.nr = 0; this.schuesse = 0; this.gesamt = 0; this.ergebnis = []; this.geloest = false; this.seile = []; const b = r.bau;
    b.himmel({ oben: 0x5a6fb0, unten: 0xe6e2ef, schatten: 20, mitte: [0, 0, -7], sonne: [10, 26, 16] }); b.boden('beton', 0xdcd8e6); b.huegel(14, 140, 0x8a90a8);
    b.block({ pos: [0, 0.45, -1], groesse: [5, 0.9, 0.3], mat: material('holz', 0xffffff, [3, 1]), material: 'holz' }); b.block({ pos: [0, 3, -15], groesse: [24, 6, 0.5], mat: material('stein', 0xe8e4f0, [10, 3]), material: 'stein' });
    this.fest = new Set(r.welt.koerper); r.spieler.stellen(0, 0, 0); r.spieler.grenzen = { x: [-2, 2], z: [-0.3, 1] };
    const e = eigene('pistole'); r.waffen.ausruesten([{ typ: 'pistole', eigen: e, werte: { ...WAFFEN.pistole, name: 'Pistole mit Prallkugeln', streuung: 0, streuungZiel: 0, rueckstoss: 0.02, abpraller: Z.abpraller, stoss: 8, dicke: 0.035 }, modell: waffenModell('pistole', e) }]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); this.bahn = new THREE.Line(g, new THREE.LineDashedMaterial({ color: 0x8fe8ff, dashSize: 0.22, gapSize: 0.13, transparent: true, opacity: 0.85 })); this.bahn.frustumCulled = false; r.szene.add(this.bahn); this._aufbau();
  }
  start() { this._ansage(); }
  _ansage() { this.r.hud.meldung(RAETSEL[this.nr][0], '', 1.6); this.r.hud.hinweis(`${RAETSEL[this.nr][1]} T baut neu auf.`); }
  _aufbau() { for (const k of [...this.r.welt.koerper]) if (!this.fest.has(k)) this.r.entfernen(k); this.seile.forEach((s) => this.r.szene.remove(s.netz)); this.seile = []; this.schuesse = 0; this.geloest = false; this[`_r${this.nr}`](); this._info(); }

  // ---- Bausteine ----
  _glas(pos, groesse) { return this.r.bau.block({ pos, groesse, mat: farbe(0x9fd0e8, { transparent: true, opacity: 0.28, roughness: 0.05 }), material: 'metall', schatten: false }); }
  _platte(pos, groesse, dreh) { const k = this.r.bau.block({ pos, groesse, dreh, mat: farbe(0x5b9df0, { metalness: 0.35, roughness: 0.25, emissive: 0x0a2450 }), material: 'metall', spiegel: true, genau: true }); return k; }
  _mauer(pos, groesse) { return this.r.bau.block({ pos, groesse, mat: material('stein', 0xd9d2e6, [Math.max(1, groesse[0] / 1.5), Math.max(1, groesse[1] / 1.5)]), material: 'stein' }); }
  _ziel(pos, mehr = {}) {
    const n = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 18), farbe(0xffc62e, { emissive: 0x5a3a00, roughness: 0.3, metalness: 0.3 })); const k = this.r.bau.anmelden(n, { halb: [0.32, 0.32, 0.32], pos, masse: 0, material: 'metall', keinLoch: true, ...mehr });
    k.beiTreffer = () => { this._geschafft(k); return 'weg'; }; k.beiAufprall = (s) => { if (s > 1.5) this._geschafft(k); }; this.ziel = k; return k;
  }
  _seil(koerper, anker, haken) { const s = this.r.welt.seil(koerper, anker, { haken }), l = s.laenge; const k = this.r.bau.block({ pos: [anker[0], anker[1] - l / 2, anker[2]], groesse: [0.07, l, 0.07], mat: farbe(0xd9b26a), material: 'seil', wand: false, gruppe: 9, keinLoch: true }); koerper.gruppe = 9; k.beiTreffer = () => { if (k.weg) return false; ton('seil'); this.r.effekte.splitter(k.pos, 'seil', 14, 2.5); this.r.entfernen(k); this.r.welt.seilWeg(s); return 'weg'; }; return k; }
  _fass(pos) { const k = this.r.bau.fass({ pos, radius: 3, wucht: 8, schaden: 90, masse: 20 }); k.beiAufprall = (s) => { if (s > 1.8) this.r.spaeter(0, () => this.r.zerbrechen(k)); }; return k; }

  // ---- Rätsel ----
  _r0() { this._glas([0, 1.8, -7], [4.4, 3.6, 0.15]); this._ziel([0, 1.4, -9.5]); this._sockel(0, -9.5, 1.06); this._platte([5, 1.8, -5], [0.12, 3, 4.4]); this._mauer([5.25, 1.8, -5], [0.3, 3.6, 4.8]); }
  _r1() {
    for (const [p, g] of [[[0, 1.1, -8.2], [2.4, 2.2, 0.15]], [[0, 1.1, -10.4], [2.4, 2.2, 0.15]], [[-1.2, 1.1, -9.3], [0.15, 2.2, 2.2]], [[1.2, 1.1, -9.3], [0.15, 2.2, 2.2]]]) this._glas(p, g); this._ziel([0, 0.75, -9.3]); this._sockel(0, -9.3, 0.42);
    this._galgen(-2.2, 2.2, 6, -9.3); const k = this.r.bau.block({ pos: [0, 3.5, -9.3], groesse: [0.9, 0.9, 0.9], mat: farbe(0x59636e, { metalness: 0.6, roughness: 0.4 }), masse: 60, material: 'metall' }); this._seil(k, [0, 6, -9.3], [0, 0.45, 0]);
  }
  _r2() {
    this._mauer([2.4, 1.6, -7.2], [6.4, 3.2, 0.4]); this._mauer([5.6, 1.6, -9.6], [0.4, 3.2, 4.8]); this._mauer([2.4, 3.3, -9.6], [6.8, 0.2, 5.2]); this._ziel([4.3, 0.8, -9.2]); this._sockel(4.3, -9.2, 0.46);
    this._fass([-3.4, 0.45, -8.6]); this._fass([-0.9, 0.45, -9.6]); this._fass([1.6, 0.45, -9.3]); this._mauer([-2.5, 1, -7.2], [3.4, 2, 0.3]); this._platte([-6.4, 1.6, -7], [0.12, 2.6, 4.4]); this._mauer([-6.65, 1.6, -7], [0.3, 3, 4.8]);
  }
  _r3() {
    this._mauer([-6.75, 2.6, -7], [5.5, 5.2, 0.3]); this._glas([-1.5, 3, -7], [5, 6, 0.15]); this._platte([4.5, 2.8, -5], [0.12, 3.6, 4.6]); this._mauer([4.75, 2.8, -5], [0.3, 5.6, 5]);
    this._galgen(-2.4, 0.6, 6.6, -9); const k = this.r.bau.kugel({ pos: [-1, 3.0, -9], radius: 0.42, mat: farbe(0x4b545e, { metalness: 0.8, roughness: 0.25 }), masse: 40, material: 'metall', reibung: 0.5 }); this._seil(k, [-1, 6.6, -9], [0, 0.42, 0]);
    this.r.bau.block({ pos: [-2.6, 1.5, -9], groesse: [4.6, 0.12, 1.1], dreh: [0, 0, 0.26], mat: material('holz', 0xffffff, [3, 1]), material: 'holz' }); for (const z of [-9.62, -8.38]) this.r.bau.block({ pos: [-2.6, 1.68, z], groesse: [4.6, 0.3, 0.08], dreh: [0, 0, 0.26], mat: material('holz', 0xe0b080, [3, 1]), material: 'holz' });
    this._sockelBreit(-5.75, -9, 0.5); this._fass([-5.75, 0.95, -9]); this._ziel([-7.6, 1.1, -9]); this._sockel(-7.6, -9, 0.76);
  }
  _sockelBreit(x, z, h) { this.r.bau.block({ pos: [x, h / 2, z], groesse: [0.8, h, 0.9], mat: material('stein', 0xd9d2e6), material: 'stein' }); }
  _sockel(x, z, h) { this.r.bau.block({ pos: [x, h / 2, z], groesse: [0.4, h, 0.4], mat: farbe(0x5a5470), material: 'stein' }); }
  _galgen(a, b, y, z) { for (const x of [a, b]) this.r.bau.block({ pos: [x, y / 2, z - 0.9], groesse: [0.16, y, 0.16], mat: material('holz', 0xc8a070), material: 'holz', wand: false }); this.r.bau.block({ pos: [(a + b) / 2, y + 0.08, z - 0.9], groesse: [b - a + 0.3, 0.16, 0.16], mat: material('holz', 0xc8a070), material: 'holz', wand: false }); this.r.bau.block({ pos: [(a + b) / 2, y + 0.08, z - 0.4], groesse: [0.16, 0.16, 1.1], mat: material('holz', 0xc8a070), material: 'holz', wand: false }); }

  // ---- Ablauf ----
  vorSchuss() { if (!this.geloest) this.schuesse++; }
  taste(c) { if (c === 'KeyT' && !this.geloest) { this._aufbau(); this._ansage(); } }
  _sterne() { const [a, b] = Z.sterne; return this.schuesse <= a ? 3 : this.schuesse <= b ? 2 : 1; }
  _geschafft(k) {
    if (this.geloest) return; this.geloest = true; const s = this._sterne(); this.gesamt += s; this.ergebnis.push([RAETSEL[this.nr][0], `${sterne(s)}  (${this.schuesse} Schuss)`]);
    this.r.spaeter(0, () => { this.r.effekte.splitter(k.pos, 'gold', 40, 7, null, 0.06); this.r.entfernen(k); }); ton('gold'); this.r.zeitlupe = 0.35; this.r.spaeter(0.35, () => { this.r.zeitlupe = 1; this.r.hud.meldung(`Geschafft  ${sterne(s)}`, 'gold', 2); this.r.geldGeben(s * Z.geldJeStern); });
    this.r.spaeter(2.8, () => { if (this.nr + 1 >= RAETSEL.length) this._ende(); else { this.nr++; this._aufbau(); this._ansage(); } });
  }
  _info() { this.r.hud.info([['Rätsel', `${this.nr + 1} von ${RAETSEL.length}`], ['Schuss', this.schuesse, 'gross'], ['Möglich', sterne(this._sterne()), 'heiss']]); }
  schritt() {
    const r = this.r, an = r.waffen.zielGrad > 0.5 && r.zustand === 'laeuft' && r.waffen.laden <= 0; this.bahn.visible = an;
    if (an) {
      const p = this.bahn.geometry.attributes.position, d = V(0, 0, -1).applyQuaternion(r.kamera.quaternion), o = r.kamera.position.clone(), f = (k) => !k.durchschuss, h = r.welt.strahl(o, d, 60, { filter: f, dicke: 0.035 }), e = h ? h.punkt : o.clone().addScaledVector(d, 60); let q = e;
      if (h?.koerper.spiegel) { const n = d.clone().addScaledVector(h.normale, -2 * d.dot(h.normale)).normalize(), s = e.clone().addScaledVector(h.normale, 0.02), h2 = r.welt.strahl(s, n, 60, { filter: f, dicke: 0.035 }); q = s.clone().addScaledVector(n, Math.min(2.6, h2 ? h2.t : 2.6)); }
      const von = o.clone().addScaledVector(d, 0.7); von.y -= 0.1; p.setXYZ(0, von.x, von.y, von.z); p.setXYZ(1, e.x, e.y, e.z); p.setXYZ(2, q.x, q.y, q.z); p.needsUpdate = true; this.bahn.computeLineDistances();
    }
    this._info();
  }
  _ende() { this.r.beenden({ titel: 'Alle Rätsel gelöst', sterne: Math.floor(this.gesamt / 4), best: this.gesamt, zeilen: [...this.ergebnis, ['Sterne', `${this.gesamt} von 12`]] }); }
}

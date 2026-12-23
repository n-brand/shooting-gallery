import { ZERSTOERUNG as Z } from '../../gemeinsam/balance.js';
import { material } from '../../gemeinsam/bau.js';
import { Bauwerk } from '../../gemeinsam/bauwerke.js';
import { ton } from '../../gemeinsam/ton.js';
import { sterne } from '../../gemeinsam/anzeige.js';

const REIHE = ['auto', 'mauer', 'turm'], ORT = -15;

export class Spiel {
  constructor(r) {
    this.r = r; this.nr = 0; this.ergebnis = []; this.schuesse = 0; this.fertig = false; this.gesamt = 0;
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
    this.schuesse = 0; this.fertig = false; this.bauwerk = new Bauwerk(this.r, this.art, ORT); this._info();
  }
  anteil() { return this.bauwerk.anteil(); }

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

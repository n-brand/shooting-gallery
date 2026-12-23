import * as THREE from '../../lib/three.module.min.js';
import { PARCOURS as Z } from '../../gemeinsam/balance.js';
import { material, farbe } from '../../gemeinsam/bau.js';
import { ton, serienTon } from '../../gemeinsam/ton.js';
import { el, zeit } from '../../gemeinsam/anzeige.js';
import { stand } from '../../gemeinsam/speicher.js';

const TORE = [-24, -52, -82], ZIEL = -104, B = 5; // halbe Breite der Strecke

export class Spiel {
  constructor(r) {
    this.r = r; this.t = 0; this.laeuft = false; this.abschnitt = 0; this.treffer = 0; this.stuerze = 0; this.ziele = [[], [], [], []]; this.tore = []; this.pfeile = []; const b = r.bau;
    b.himmel({ oben: 0x3f86c8, unten: 0xe4f1ee, schatten: 26, mitte: [0, 0, -14], sonne: [14, 34, 16], nebel: [70, 260] }); this.licht = r.szene.children.find((o) => o.isDirectionalLight);
    const tief = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), farbe(0x5d9bb5, { roughness: 0.3 })); tief.rotation.x = -Math.PI / 2; tief.position.y = -6; r.szene.add(tief); b.huegel(18, 170, 0x6f9b72);
    this._strecke(); r.spieler.stellen(0, 0, 3); r.spieler.grenzen = { x: [-B + 0.3, B - 0.3], z: [ZIEL - 6, 5] }; r.waffen.ausruesten(['pistole', 'schrotflinte', 'scharfschuetzengewehr']); r.darfSchiessen = () => this.laeuft;
    this.zahl = this.ziele.flat().length; this._info();
  }
  start() {
    this.r.spieler.fest = true; for (let i = 3; i > 0; i--) this.r.spaeter(3.1 - i * 0.8, () => { this.r.hud.meldung(String(i), '', 0.5); ton('zaehlen'); });
    this.r.spaeter(3.1, () => { this.laeuft = true; this.r.spieler.fest = false; this.r.hud.meldung('Los!', 'gut', 0.7); ton('los'); });
  }
  _boden(z1, z2, y = 0, x1 = -B, x2 = B) { return this.r.bau.block({ pos: [(x1 + x2) / 2, y - 0.5, (z1 + z2) / 2], groesse: [x2 - x1, 1, z1 - z2], mat: material('beton', y > 0 ? 0xf0dcb4 : 0xffffff, [(x2 - x1) / 3, (z1 - z2) / 3]), material: 'stein' }); }
  _kiste(x, y, z, b = 1.4, h = 1.4, t = b) { return this.r.bau.block({ pos: [x, y + h / 2, z], groesse: [b, h, t], mat: material('holz'), material: 'holz' }); }
  _ziel(n, x, y, z, gier = 0, r = 0.42) {
    const k = this.r.bau.zielscheibe({ pos: [x, y, z], radius: r, gier, beiZiel: (h) => { this.treffer++; serienTon(this.treffer % 11); this.r.effekte.zahl(h.punkt, `${this.treffer} von ${this.zahl}`); this._pruefen(); } }); k.abschnitt = n; this.ziele[n].push(k); return k;
  }
  _tor(z, i) {
    const b = this.r.bau; for (const s of [-1, 1]) b.block({ pos: [s * (B - 0.2), 2.1, z], groesse: [0.6, 4.2, 0.7], mat: farbe(0x39444e, { metalness: 0.3 }), material: 'metall' }); b.block({ pos: [0, 4.35, z], groesse: [B * 2 + 0.4, 0.5, 0.8], mat: farbe(0x39444e, { metalness: 0.3 }), material: 'metall' });
    const y = this.hoehen[i], k = b.block({ pos: [0, 2.05, z], groesse: [B * 2 - 0.9, 4.1, 0.25], mat: farbe(0xd9553a, { metalness: 0.2, roughness: 0.5 }), material: 'metall' }); k.auf = 0; b.schild(`TOR ${i + 1}`, { pos: [0, 4.35, z + 0.42], breite: 2.4, hoehe: 0.44, grund: '#39444e' }); this.tore.push({ k, z, y });
  }
  _strecke() {
    const b = this.r.bau, wand = (z1, z2, y = 0) => { for (const s of [-1, 1]) b.block({ pos: [s * (B + 0.2), y + 1.4, (z1 + z2) / 2], groesse: [0.4, 2.8, z1 - z2], mat: material('stein', 0xd4e0d2, [(z1 - z2) / 3, 1]), material: 'stein' }); };
    this.hoehen = [0, 0, 0]; TORE.forEach((z, i) => this._tor(z, i));
    // Abschnitt 1: Kisten als Deckung
    this._boden(6, -28); wand(6, -28); this._kiste(-2.2, 0, -5); this._kiste(2.6, 0, -9, 1.6, 2); this._kiste(-1, 0, -13.5, 3, 1.1, 1); this._kiste(3.2, 0, -17.5, 1.4, 1.4); this._kiste(-3.4, 0, -18.5, 1.8, 2.2);
    this._ziel(0, 3.4, 1.5, -6.5, -0.4); this._ziel(0, -3.6, 1.6, -10, 0.4); this._ziel(0, 2.6, 2.7, -9.4, -0.1); this._ziel(0, -1.6, 0.65, -15.2, 0.1); this._ziel(0, 0.6, 2.6, -22, 0);
    // Abschnitt 2: Lücken und bewegte Ziele. Unten ist Wasser.
    this._boden(-32.5, -36.5, 0, -3.2, 0.6); this._boden(-40, -44, 0.4, -0.6, 3.4); this._boden(-47.5, -56);
    for (const [x, z] of [[-4, -34], [4, -38], [-4, -43]]) { b.block({ pos: [x, -2, z], groesse: [0.3, 5, 0.3], mat: farbe(0x5b6771), material: 'metall' }); }
    this._ziel(1, -4, 1.1, -34, 0.35); this.bewegt = [this._ziel(1, 0, 2.2, -45.5), this._ziel(1, 0, 1.4, -39, 0, 0.46)]; this._ziel(1, 4, 1.1, -38, -0.3); this._ziel(1, -3.2, 1.3, -50, 0.3);
    // Abschnitt 3: Treppe, hohe Planke, Ziele oben und unten
    wand(-52, -58); this._boden(-56, -60); for (let i = 0; i < 6; i++) b.block({ pos: [-2.4, 0.2 + i * 0.2, -57 - i * 0.7], groesse: [3, 0.4 + i * 0.4, 0.7], mat: material('holz', 0xe8c8a0, [2, 1]), material: 'holz' });
    b.block({ pos: [-2.4, 2.25, -63], groesse: [3, 0.3, 4], mat: material('holz', 0xe8c8a0, [2, 2]), material: 'holz' }); b.block({ pos: [-1.4, 2.25, -69], groesse: [1, 0.3, 8], mat: material('holz', 0xe8c8a0, [1, 5]), material: 'holz' }); this._boden(-73, -86); wand(-73, -86); this._boden(-60, -73, -1.6, 1, B);
    this._ziel(2, 3.4, 0.2, -64, -0.5); this._ziel(2, 3.4, 0.2, -70, -0.5); this._ziel(2, -4, 3.6, -67.5, 0.4); this._ziel(2, 2.4, 1.6, -78, -0.2); this._kiste(2.4, 0, -78.8, 1.6, 0.9); this._ziel(2, -3, 1.4, -79.5, 0.2);
    // Schluss: drei Ziele und Endspurt
    this._boden(-86, -110); wand(-86, -110); this._kiste(-2, 0, -88, 1.4, 1); this._kiste(2.4, 0, -91, 1.4, 1); this._kiste(-0.6, 0, -95, 2.4, 0.9, 1); this._ziel(3, -3.4, 1.5, -92, 0.3); this._ziel(3, 3.4, 2.3, -96, -0.3); this._ziel(3, 0, 2.6, -107);
    for (let i = 0; i < 10; i++) for (let j = 0; j < 2; j++) b.deko(new THREE.Mesh(new THREE.BoxGeometry(1, 0.02, 0.6), farbe((i + j) % 2 ? 0x15181b : 0xf5f5f0)), [-4.5 + i, 0.012, ZIEL + j * 0.6]);
    for (const s of [-1, 1]) b.block({ pos: [s * 4.6, 2, ZIEL], groesse: [0.3, 4, 0.3], mat: farbe(0x2f7d55), material: 'metall' }); b.schild('ZIEL', { pos: [0, 4.1, ZIEL], breite: 9.4, hoehe: 0.9, grund: '#2f7d55' });
    // Pfeile zeigen auf offene Ziele des Abschnitts
    const g = new THREE.ConeGeometry(0.13, 0.28, 4); g.rotateX(Math.PI); for (const k of this.ziele.flat()) { const p = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffd23c })); p.ziel = k; p.visible = false; this.r.szene.add(p); this.pfeile.push(p); }
  }
  _offen() { return this.ziele[this.abschnitt].filter((k) => !k.getroffen).length; }
  _pruefen() { const t = this.tore[this.abschnitt]; if (this._offen() || !t) return; if (t) { t.k.wand = false; t.k.durchschuss = true; t.offen = true; ton('aufgehen'); this.r.hud.meldung('Tor offen!', 'gut', 0.8); this.abschnitt++; this._pruefen(); } }
  _info() { const o = this._offen(), m = Z.medaillen.find((x) => this.t <= x.zeit); this.r.hud.info([['Zeit', this.t.toFixed(1), 'gross'], ['Ziele hier', o ? `noch ${o}` : 'alle', o ? '' : 'gut'], ['Medaille', m ? `${m.name} bis ${m.zeit} s` : 'keine mehr'], ['Bestzeit', stand.best.parcours === undefined ? '-' : zeit(stand.best.parcours)]]); }
  schritt(dt) {
    const p = this.r.spieler.pos; if (this.laeuft) this.t += dt;
    this.bewegt.forEach((k, i) => { if (k.getroffen) return; k.pos.x = Math.sin(this.r.zeit * (i ? 1.5 : -1.2)) * 3.2; k.erneuern(); k.netz.position.copy(k.pos); });
    for (const t of this.tore) if (t.offen && t.k.auf < 1) { t.k.auf = Math.min(1, t.k.auf + dt * 2.8); t.k.netz.position.y = 2.05 + t.k.auf * 4.2; t.k.netz.scale.y = 4.1 * (1 - t.k.auf * 0.9); }
    for (const x of this.pfeile) { x.visible = !x.ziel.getroffen && x.ziel.abschnitt === this.abschnitt; if (x.visible) { x.position.copy(x.ziel.pos); x.position.y += x.ziel.halb[1] + 0.35 + Math.sin(this.r.zeit * 5) * 0.06; x.rotation.y += dt * 3; } }
    if (p.y < -4) { const t = this.tore[this.abschnitt - 1], z = t ? t.z - 1.6 : 3; this.stuerze++; this.r.spieler.stellen(0, 0.05, z, 0); this.r.hud.meldung('Weiter ab dem letzten Tor', '', 0.9); ton('landen'); }
    if (this.licht) { this.licht.target.position.z = p.z - 12; this.licht.position.z = p.z + 4; }
    if (this.laeuft && p.z < ZIEL + 0.6) { if (this._offen()) { if (this.r.zeit - (this.mahn ?? -9) > 1.5) { this.mahn = this.r.zeit; this.r.hud.meldung('Es fehlt noch ein Ziel', '', 1); } } else this._ende(); }
    if (this.r.zustand === 'laeuft') this._info();
  }
  _ende() {
    this.laeuft = false; const t = Math.round(this.t * 100) / 100, m = Z.medaillen.find((x) => t <= x.zeit); this.r.geldGeben(m?.geld ?? Z.geldOhne);
    this.r.beenden({ titel: m ? `${m.name}!` : 'Im Ziel', best: t, zusatz: el('div', { stil: `width:64px;height:64px;border-radius:50%;margin:4px 0 12px;background:${m?.farbe ?? '#4b5661'};box-shadow:inset 0 0 0 7px rgba(0,0,0,.18)` }), zeilen: [['Deine Zeit', zeit(t)], ['Ziele', `${this.treffer} von ${this.zahl}`], ['Schüsse', this.r.waffen.schuesse], ['Stürze', this.stuerze], ...Z.medaillen.map((x) => [x.name, `bis ${zeit(x.zeit)}`])] });
  }
}

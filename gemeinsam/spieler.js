// Umsehen, laufen, springen. Der Spieler hat keine Lebenspunkte: wer fällt, kommt an die letzte Rückkehrstelle.
import * as THREE from '../lib/three.module.min.js';
import { LAUFEN as L } from './balance.js';
import { ton } from './ton.js';

export class Spieler {
  constructor(r) { this.r = r; this.pos = new THREE.Vector3(); this.v = new THREE.Vector3(); this.gier = 0; this.neigung = 0; this.gang = 0; this.wippen = 0; this.boden = true; this.grenzen = null; this.fest = false; this.ruecken = null; this.hoeheWeich = 0; this.landung = 0; }
  stellen(x, y, z, gier = 0, neigung = 0) { this.pos.set(x, y, z); this.v.set(0, 0, 0); this.gier = gier; this.neigung = neigung; this.hoeheWeich = y; }
  _stoesst(p) {
    for (const k of this.r.welt.koerper) {
      if (!k.wand || k.weg) continue; const b = k.kasten;
      if (p.x + L.radius > b[0] && p.x - L.radius < b[3] && p.z + L.radius > b[2] && p.z - L.radius < b[5] && p.y + L.hoehe > b[1] && p.y < b[4] - 1e-4) return k;
    }
    return null;
  }
  schritt(dt) {
    const t = this.r.taste, p = this.pos, v = this.v, aktiv = this.r.zustand === 'laeuft' && !this.fest;
    let x = aktiv ? t.rechts - t.links : 0, z = aktiv ? t.zurueck - t.vor : 0; const l = Math.hypot(x, z) || 1; x /= l; z /= l;
    const tempo = t.rennen && z < 0 ? L.rennen : L.tempo, s = Math.sin(this.gier), c = Math.cos(this.gier), zx = (x * c + z * s) * tempo, zz = (z * c - x * s) * tempo, k = 1 - Math.exp(-(this.boden ? 13 : 4) * dt);
    v.x += (zx - v.x) * k; v.z += (zz - v.z) * k;
    this.luft = this.boden ? 0 : (this.luft ?? 0) + dt; this.sprungWunsch = Math.max(0, (this.sprungWunsch ?? 0) - dt); if (t.sprungNeu) { this.sprungWunsch = 0.14; t.sprungNeu = false; }
    if (aktiv && this.sprungWunsch > 0 && this.luft < 0.12 && v.y <= 0.01) { v.y = L.sprung; this.boden = false; this.luft = 1; this.sprungWunsch = 0; ton('sprung'); }
    v.y -= L.schwerkraft * dt;
    for (const a of ['x', 'z']) {
      const alt = p[a]; p[a] += v[a] * dt; const w = this._stoesst(p);
      if (w) { const auf = w.kasten[4] - p.y; if (auf <= L.stufe && (this.boden || v.y <= 0)) { const y = p.y; p.y = w.kasten[4]; if (!this._stoesst(p)) continue; p.y = y; } p[a] = alt; v[a] = 0; }
    }
    const fall = v.y; p.y += v.y * dt; const w = this._stoesst(p); this.boden = false;
    if (w) { if (v.y <= 0) { p.y = w.kasten[4]; this.boden = true; if (fall < -5) { ton('landen'); this.landung = Math.min(0.16, -fall * 0.012); } } else p.y = w.kasten[1] - L.hoehe - 1e-3; v.y = 0; }
    if (this.grenzen) for (const a of ['x', 'z']) { const [u, o] = this.grenzen[a]; if (p[a] < u) { p[a] = u; v[a] = 0; } if (p[a] > o) { p[a] = o; v[a] = 0; } }
    const lauf = Math.hypot(v.x, v.z); this.wippen += ((this.boden ? lauf / L.tempo : 0) - this.wippen) * Math.min(1, 10 * dt);
    const vorher = Math.floor(this.gang / Math.PI); if (this.boden) this.gang += lauf * dt * 1.9; if (Math.floor(this.gang / Math.PI) !== vorher && lauf > 1) ton('schritt');
    this.landung *= Math.exp(-9 * dt); this.hoeheWeich += (p.y - this.hoeheWeich) * (p.y > this.hoeheWeich && this.boden ? Math.min(1, 16 * dt) : 1);
  }
  augen(ziel) { return ziel.set(this.pos.x, this.hoeheWeich + L.augen - this.landung + Math.abs(Math.sin(this.gang)) * 0.03 * this.wippen, this.pos.z); }
}

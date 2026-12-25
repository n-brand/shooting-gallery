// Waffe in der Hand: schiessen, Rückstoss, nachladen, zielen, wechseln.
import * as THREE from '../lib/three.module.min.js';
import { STUFEN } from './balance.js';
import { formVon, werteVon } from './formen.js';
import { eigene, wirkung } from './speicher.js';
import { waffenModell, effektVon } from './modelle.js';
import { bild } from './effekte.js';
import { ton, toene } from './ton.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), sanft = (von, zu, k, dt) => von + (zu - von) * (1 - Math.exp(-k * dt));

const tonName = (teil, typ, sonst) => (toene.includes(`${teil}_${typ}`) ? `${teil}_${typ}` : sonst);

export class Waffen {
  constructor(r) {
    this.r = r; this.szene = new THREE.Scene(); this.kamera = new THREE.PerspectiveCamera(55, 1, 0.01, 10);
    this.szene.add(new THREE.HemisphereLight(0xe8efff, 0x5a4f40, 2.2)); const s = new THREE.DirectionalLight(0xfff2dd, 3.2); s.position.set(0.8, 1, 0.5); this.szene.add(s);
    const f = new THREE.DirectionalLight(0xbcd4ff, 1.2); f.position.set(-1, 0.3, 0.6); this.szene.add(f);
    this.blitz = new THREE.Sprite(new THREE.SpriteMaterial({ map: bild('blitz'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); this.blitz.visible = false; this.szene.add(this.blitz);
    this.liste = []; this.akt = null; this.sperre = 0; this.laden = 0; this.zielt = false; this.zielGrad = 0; this.kick = 0; this.schieber = 0; this.ziehen = 0;
    this.rueck = 0; this.rueckZiel = 0; this.schwung = { x: 0, y: 0 }; this.granaten = []; this.huelsen = []; this.schuesse = 0; this.aufweiten = 0; this.abpraller = 0;
    this.huelsenGeo = new THREE.CylinderGeometry(0.004, 0.004, 0.018, 8); this.huelsenMat = new THREE.MeshStandardMaterial({ color: 0xd9ad4c, metalness: 0.6, roughness: 0.3 });
    this.granatGeo = new THREE.SphereGeometry(0.07, 12, 10); this.granatMat = new THREE.MeshStandardMaterial({ color: 0x5a6a35, emissive: 0x332200 });
  }
  // typen = Liste aus Waffen-Namen. eigen: { typ, werte, modell } für eine Waffe mit eigenen Werten
  ausruesten(typen, start = typen[0]) {
    this.liste.forEach((w) => { this.szene.remove(w.modell); w.modell.traverse((o) => o.geometry?.dispose()); });
    this.liste = typen.map((t) => (typeof t === 'string' ? this._bauen(t) : { ...t, name: t.werte.name, voll: t.werte.magazin, mag: t.werte.magazin, ruhe: 1, tempo: 1 }));
    this.liste.forEach((w) => { w.modell.visible = false; this.szene.add(w.modell); }); this.akt = null; this.r.renderer.compile(this.szene, this.kamera); // sonst stockt der erste Waffenwechsel
    this.nehmen(this.liste.findIndex((w) => w.typ === (start?.typ ?? start)));
  }
  _bauen(typ) {
    const e = eigene(typ), werte = werteVon(e ? formVon(e) : typ), voll = Math.round(werte.magazin * (1 + wirkung('magazin')));
    return { typ, werte, eigen: e, effekt: effektVon(e), dreh: 0, name: werte.name, voll, mag: voll, modell: waffenModell(typ, e), ruhe: (1 - wirkung('ruhe')) * (1 - (e ? STUFEN[e.stufe].ruhe : 0)), tempo: 1 - wirkung('nachladen') };
  }
  // Nach dem Kauf von Verbesserungen: Werte neu rechnen, Magazine voll
  auffrischen() { const t = this.akt?.typ; this.ausruesten(this.liste.map((w) => w.typ), t); }
  nehmen(i) {
    const w = this.liste[i]; if (!w || w === this.akt) return;
    if (this.akt) this.akt.modell.visible = false; this.akt = w; w.modell.visible = true; this.laden = 0; this.ziehen = 1; this.sperre = 0.25; this.kick = this.schieber = 0; ton('schlitten'); if (w.mag <= 0) this.nachladen(); this.r.hud.waffen(this);
  }
  wechseln(d) { const n = this.liste.length; if (n > 1) this.nehmen((this.liste.indexOf(this.akt) + d + n) % n); }
  nachladen() {
    const w = this.akt; if (!w || this.laden > 0 || w.mag >= w.voll) return;
    this.laden = this.ladeDauer = w.werte.nachladen * w.tempo; this.phase = 0; this.r.hud.waffen(this);
  }
  abziehen() {
    const w = this.akt; if (!w || this.sperre > 0 || this.laden > 0) return;
    if (this.r.darfSchiessen && !this.r.darfSchiessen()) return;
    if (w.mag <= 0) { ton('leer'); this.sperre = 0.2; this.nachladen(); return; }
    this._schuss(w);
  }
  _schuss(w) {
    const r = this.r, S = w.werte, E = w.effekt, kam = r.kamera; w.mag--; this.sperre = S.takt; this.blitzZeit = 0.045; ton(S.ton ?? w.typ, S); if (E) ton('legende', E.klang(this.schuesse)); this.schuesse++;
    this.blitz.material.map = bild(E ? 'hell' : 'blitz'); this.blitz.material.color.set(E ? E.blitz : 0xffffff);
    r.blickSetzen(); kam.updateMatrixWorld(true);
    const o = kam.position.clone(), vor = V(0, 0, -1).applyQuaternion(kam.quaternion), re = V(1, 0, 0).applyQuaternion(kam.quaternion), ob = V(0, 1, 0).applyQuaternion(kam.quaternion);
    const streu = (this.zielGrad > 0.6 ? S.streuungZiel : S.streuung) * (1 + this.aufweiten * 0.6), m = this.muendungWelt(kam), treffer = [];
    r.spiel.vorSchuss?.({ typ: w.typ });
    if (S.granate) { const d = vor.clone().addScaledVector(re, (Math.random() - 0.5) * streu).normalize(), g = new THREE.Mesh(this.granatGeo, E ? (w.granatMat ??= new THREE.MeshStandardMaterial({ color: E.spur, emissive: E.spur, emissiveIntensity: 0.6 })) : this.granatMat); g.position.copy(o).addScaledVector(d, 0.6).lerp(m, 0.6); r.szene.add(g); this.granaten.push({ g, p: o.clone().addScaledVector(d, 0.4), v: d.multiplyScalar(S.granate.tempo).addScaledVector(ob, 1.2), S, E, t: 0, typ: w.typ, sicht: 0 }); }
    else {
      for (let k = 0; k < S.kugeln; k++) { const a = Math.random() * Math.PI * 2, q = Math.sqrt(Math.random()) * streu; this._kugel(o, vor.clone().addScaledVector(re, Math.cos(a) * q).addScaledVector(ob, Math.sin(a) * q).normalize(), S, m, treffer, k, E); }
      if (treffer.length) r.hud.treffer(treffer.some((t) => t === 'weg'));
      r.spiel.nachSchuss?.({ typ: w.typ, treffer: treffer.length });
    }
    r.effekte.blitzLicht(m, E?.blitz);
    const ruhe = w.ruhe * (this.zielGrad > 0.6 ? 0.75 : 1); this.kick = 1; this.schieber = 1; w.dreh += w.modell.userData.dreh ?? 0; this.aufweiten = Math.min(2, this.aufweiten + 0.55);
    this.rueckZiel += S.rueckstoss * ruhe; r.spieler.gier += (Math.random() - 0.5) * S.rueckstoss * 0.35 * ruhe; r.spieler.neigung = Math.min(1.5, r.spieler.neigung + S.rueckstoss * 0.12 * ruhe);
    if (!S.granate && !w.modell.userData.dreh) this._huelse(w); // Revolver behalten ihre Hülsen
    r.hud.waffen(this); if (w.mag === 0) r.spaeter(Math.min(0.45, S.takt), () => { if (this.akt === w && w.mag === 0) this.nachladen(); });
  }
  _kugel(o, d, S, m, treffer, nr, E = null) {
    const r = this.r; let start = o, von = m, rest = S.reichweite, prall = S.abpraller ?? this.abpraller, gesamt = 0;
    for (;;) {
      const h = r.welt.strahl(start, d, rest, { dicke: S.dicke ?? 0, filter: (k) => !k.durchschuss });
      const ende = h ? h.punkt : start.clone().addScaledVector(d, rest);
      if (E?.zacken) r.effekte.blitzspur(von, ende, E.spur); else if (nr < (E ? 9 : 4) || prall < 5) r.effekte.spur(von, ende, prall !== (S.abpraller ?? this.abpraller) ? 0x8fe8ff : E?.spur ?? 0xffe2a0, this.abpraller ? 0.5 : E ? 0.12 : 0.07, this.abpraller ? 0.025 : E ? 0.02 : 0.012);
      if (!h) return; gesamt += h.t;
      if (h.koerper.spiegel && prall > 0) { prall--; rest -= h.t; d = d.clone().addScaledVector(h.normale, -2 * d.dot(h.normale)).normalize(); r.effekte.einschlag(h.punkt, h.normale, 'metall', { im: 1 }); ton('abpraller'); start = von = h.punkt.clone().addScaledVector(h.normale, 0.02); h.koerper.beiAbprall?.(h); continue; }
      r.effekte.einschlag(h.punkt, h.normale, h.koerper.material ?? 'stein', h.koerper);
      if (E && nr < 6) for (const f of S.kugeln > 1 ? [E.funken[nr % E.funken.length]] : E.funken) r.effekte.splitter(h.punkt, f, 6, 3.6, h.normale, 0.028);
      const e = r.treffe(h.koerper, { punkt: h.punkt, richtung: d, normale: h.normale, schaden: S.schaden, stoss: S.stoss, art: 'kugel', weite: gesamt }); if (e) treffer.push(e);
      return;
    }
  }
  _huelse(w) { if (this.huelsen.length > 14) this.szene.remove(this.huelsen.shift().o); const o = new THREE.Mesh(this.huelsenGeo, this.huelsenMat); o.position.copy(w.modell.localToWorld(V(0.02, 0.1, -0.05))); o.scale.setScalar(w.typ === 'schrotflinte' ? 2 : 1.1); this.szene.add(o); this.huelsen.push({ o, v: V(0.9 + Math.random() * 0.5, 1 + Math.random() * 0.5, 0.2), t: 0 }); }
  // Mündung aus der Hand-Szene in die Spielwelt übertragen
  muendungWelt(kam) { const p = this.akt.modell.localToWorld(this.akt.modell.userData.muendung.clone()); return p.applyQuaternion(kam.quaternion).add(kam.position); }

  schritt(dt) {
    const w = this.akt, r = this.r, sp = r.spieler; this.sperre = Math.max(0, this.sperre - dt); this.aufweiten = sanft(this.aufweiten, 0, 6, dt);
    if (w && r.taste.schiessen && r.zustand === 'laeuft') { if (r.taste.schiessenNeu || w.werte.dauerfeuer) this.abziehen(); }
    if (this.sperre <= 0 || this.laden > 0) r.taste.schiessenNeu = false; // ein Klick kurz vor Ende der Pause zählt noch
    this.zielt = r.taste.zielen && this.laden <= 0 && r.zustand === 'laeuft';
    this.zielGrad = sanft(this.zielGrad, this.zielt ? 1 : 0, 14, dt);
    this.rueckZiel = sanft(this.rueckZiel, 0, 9, dt); this.rueck = sanft(this.rueck, this.rueckZiel, 38, dt);
    for (const g of [...this.granaten]) this._granate(g, dt);
    if (!w) return;
    if (this.laden > 0) {
      this.laden -= dt; const t = 1 - this.laden / this.ladeDauer;
      if (this.phase === 0 && t > 0.15) { ton(tonName('raus', w.typ, 'magRaus')); this.phase = 1; } if (this.phase === 1 && t > 0.62) { ton(tonName('rein', w.typ, 'magRein')); this.phase = 2; } if (this.phase === 2 && t > 0.85) { ton(tonName('fertig', w.typ, 'schlitten')); this.schieber = 1; this.phase = 3; }
      if (this.laden <= 0) { w.mag = w.voll; this.laden = 0; r.hud.waffen(this); }
    }
    this.kick = sanft(this.kick, 0, 13, dt); this.schieber = sanft(this.schieber, 0, w.typ === 'pistole' ? 24 : 7, dt); this.ziehen = sanft(this.ziehen, 0, 11, dt);
    this.schwung.x = sanft(this.schwung.x, THREE.MathUtils.clamp(-r.maus.dx * 0.0022, -0.05, 0.05), 12, dt); this.schwung.y = sanft(this.schwung.y, THREE.MathUtils.clamp(r.maus.dy * 0.0022, -0.05, 0.05), 12, dt);
    const u = w.modell.userData, z = this.zielGrad, lt = this.laden > 0 ? Math.sin(Math.min(1, (1 - this.laden / this.ladeDauer) * 1.05) * Math.PI) ** 0.6 : 0, stark = Math.min(1.6, w.werte.rueckstoss * 18), wipp = sp.wippen * (1 - z * 0.85);
    const P = w.modell.position.set(...u.huefte).lerp(V(...u.ziel), z);
    P.x += this.schwung.x * (1 - z * 0.7) + Math.sin(sp.gang) * 0.009 * wipp; P.y += this.schwung.y * (1 - z * 0.7) - Math.abs(Math.cos(sp.gang)) * 0.009 * wipp - lt * 0.13 - this.ziehen * 0.28 + Math.sin(r.zeit * 1.6) * 0.0015;
    P.z += this.kick * 0.055 * stark; w.modell.rotation.set(this.kick * 0.16 * stark * (1 - z * 0.6) - lt * 0.55 - this.ziehen * 0.7, this.schwung.x * 1.4, lt * 0.5 + this.schwung.x * 1.5);
    u.schieber.position.z = this._ruhe(u, 'z') + this.schieber * u.hub; if (u.dreh) u.schieber.rotation.z = sanft(u.schieber.rotation.z, w.dreh, 14, dt); u.leben?.(r.zeit, this.kick);
    this.blitzZeit = (this.blitzZeit ?? 0) - dt; this.blitz.visible = this.blitzZeit > 0 && !w.werte.leise;
    if (this.blitz.visible) { w.modell.updateMatrixWorld(true); this.blitz.position.copy(w.modell.localToWorld(u.muendung.clone())); this.blitz.scale.setScalar(0.1 + stark * 0.08); this.blitz.material.rotation = Math.random() * 6; }
    this.huelsen = this.huelsen.filter((h) => { h.t += dt; h.v.y -= 6 * dt; h.o.position.addScaledVector(h.v, dt); h.o.rotation.x += dt * 22; h.o.rotation.z += dt * 15; if (h.t > 0.8) { this.szene.remove(h.o); return false; } return true; });
    w.modell.visible = !(w.werte.fernrohr && z > 0.75);
  }
  _ruhe(u, a) { return (u.ruhe ??= u.schieber.position.clone())[a]; }
  _granate(g, dt) {
    const alt = g.p.clone(); g.v.y -= g.S.granate.schwerkraft * dt; g.p.addScaledVector(g.v, dt); g.t += dt; g.g.position.copy(g.p);
    const d = g.p.clone().sub(alt), l = d.length(); d.divideScalar(l || 1); if (Math.random() < 0.7) this.r.effekte._bild(g.E ? 'hell' : 'rauch', g.p, 0.14, 0.4, { farbe: g.E ? g.E.funken[Math.floor(Math.random() * g.E.funken.length)] : 0xb8b0a4, hell: !!g.E, wachsen: 1.5, deck: g.E ? 0.9 : 0.4 });
    const h = this.r.welt.strahl(alt, d, l, { dicke: 0.05, filter: (k) => !k.durchschuss });
    if (h || g.t > 6 || g.p.y < -5) {
      this.r.szene.remove(g.g); this.granaten.splice(this.granaten.indexOf(g), 1);
      const S = g.S.granate, n = h ? this.r.explosion(h.punkt.addScaledVector(h.normale, 0.1), S.radius, g.S.schaden, S.wucht) : 0; if (h && g.E) this.r.effekte.funkenregen(h.punkt, g.E.funken, S.radius);
      if (n) this.r.hud.treffer(true); this.r.spiel.nachSchuss?.({ typ: g.typ, treffer: n });
    }
  }
  zeichnen(renderer, seiten) { this.kamera.aspect = seiten; this.kamera.updateProjectionMatrix(); renderer.clearDepth(); renderer.render(this.szene, this.kamera); }
}

// Funken, Staub, Leuchtspur, Einschusslöcher, Explosionen und schwebende Zahlen
import * as THREE from '../lib/three.module.min.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), zuf = (a, b) => a + Math.random() * (b - a);
function kreisBild(stufen, strahlen = 0, strahl = 'rgba(255,235,180,.9)') {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  stufen.forEach(([o, f]) => g.addColorStop(o, f)); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  x.strokeStyle = strahl; x.lineWidth = 4; for (let k = 0; k < strahlen; k++) { const a = (k / strahlen) * Math.PI * 2; x.beginPath(); x.moveTo(32, 32); x.lineTo(32 + Math.cos(a) * 30, 32 + Math.sin(a) * 30); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
let bilder = null;
export const bild = (n) => (bilder ??= {
  blitz: kreisBild([[0, 'rgba(255,255,235,1)'], [0.3, 'rgba(255,195,90,.9)'], [1, 'rgba(255,120,0,0)']], 7),
  hell: kreisBild([[0, 'rgba(255,255,255,1)'], [0.3, 'rgba(255,255,255,.8)'], [1, 'rgba(255,255,255,0)']], 7, 'rgba(255,255,255,.9)'), // wie blitz, aber farblos zum Einfärben
  glut: kreisBild([[0, 'rgba(255,255,240,1)'], [0.35, 'rgba(255,170,60,.8)'], [1, 'rgba(255,80,0,0)']]),
  rauch: kreisBild([[0, 'rgba(255,255,255,.75)'], [0.5, 'rgba(255,255,255,.35)'], [1, 'rgba(255,255,255,0)']]),
})[n];

const TEILCHEN = 700, FARBE = { metall: 0xffd890, dose: 0xe8eef5, glas: 0xc8f0ff, holz: 0xb98552, stein: 0xb9b2a6, gummi: 0x444444, seil: 0xc9b58a, scheibe: 0xff7a5c, gold: 0xffcf4a };

export class Effekte {
  constructor(szene, kamera) {
    this.szene = szene; this.kamera = kamera; this.liste = []; this.beben = 0;
    // Splitter als eine Instanz-Menge: viele kleine Würfel, ein Zeichenaufruf
    this.n = 0; this.t = Array.from({ length: TEILCHEN }, () => ({ leben: 0, p: V(), v: V(), g: 0, r: 0 }));
    this.masse = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ emissive: 0x333333 }), TEILCHEN); this.masse.frustumCulled = false;
    this.masse.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(TEILCHEN * 3).fill(1), 3); this.masse.instanceMatrix.array.fill(0); szene.add(this.masse); this.o = new THREE.Object3D();
    this.licht = new THREE.PointLight(0xffb060, 0, 18, 1.6); szene.add(this.licht);
    this.loecher = []; this.lochGeo = new THREE.CircleGeometry(0.035, 10); this.lochMat = new THREE.MeshBasicMaterial({ color: 0x16130f, transparent: true, opacity: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    this.zahlen = document.getElementById('zahlen');
  }
  splitter(p, material, anzahl = 10, tempo = 4, richtung = null, groesse = 0.035) {
    const farbe = new THREE.Color(typeof material === 'number' ? material : FARBE[material] ?? 0xcccccc), c = new THREE.Color();
    for (let i = 0; i < anzahl; i++) {
      const t = this.t[this.n]; this.masse.setColorAt(this.n, c.copy(farbe).multiplyScalar(zuf(0.7, 1.15))); this.n = (this.n + 1) % TEILCHEN;
      t.p.copy(p); t.v.set(zuf(-1, 1), zuf(-0.4, 1.4), zuf(-1, 1)).multiplyScalar(tempo * zuf(0.3, 1)); if (richtung) t.v.addScaledVector(richtung, tempo * 0.6);
      t.leben = t.max = zuf(0.35, 0.9); t.g = groesse * zuf(0.5, 1.6); t.r = zuf(-12, 12);
    }
    this.masse.instanceColor.needsUpdate = true;
  }
  _bild(art, p, gr, leben, { farbe = 0xffffff, wachsen = 0, steigen = 0, hell = false, deck = 1 } = {}) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: bild(art), color: farbe, transparent: true, depthWrite: false, opacity: deck, blending: hell ? THREE.AdditiveBlending : THREE.NormalBlending, rotation: Math.random() * 6 }));
    s.position.copy(p); s.scale.setScalar(gr); this.szene.add(s); this.liste.push({ o: s, leben, max: leben, wachsen, steigen, gr, deck });
  }
  einschlag(p, n, material, koerper) {
    const q = p.clone().addScaledVector(n, 0.03);
    this._bild('glut', q, material === 'metall' ? 0.4 : 0.2, 0.07, { hell: true });
    if (material !== 'metall' && material !== 'glas') this._bild('rauch', q, 0.18, 0.5, { farbe: FARBE[material] ?? 0xb0a898, wachsen: 1.1, deck: 0.55 });
    this.splitter(q, material, material === 'metall' ? 9 : 6, 3.2, n, 0.022);
    if (koerper?.im === 0 && !koerper.weg && !koerper.keinLoch) {
      const l = new THREE.Mesh(this.lochGeo, this.lochMat); l.position.copy(p).addScaledVector(n, 0.004); l.lookAt(q.addScaledVector(n, 1)); this.szene.add(l); this.loecher.push(l);
      if (this.loecher.length > 70) this.szene.remove(this.loecher.shift());
    }
  }
  spur(a, b, farbe = 0xffe2a0, leben = 0.07, breite = 0.012) {
    const l = a.distanceTo(b); if (l < 0.5) return;
    const o = new THREE.Mesh(new THREE.BoxGeometry(breite, breite, l), new THREE.MeshBasicMaterial({ color: farbe, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending }));
    o.position.copy(a).lerp(b, 0.5); o.lookAt(b); this.szene.add(o); this.liste.push({ o, leben, max: leben, wachsen: 0, steigen: 0, deck: 0.75, eigen: true });
  }
  // Gezackter Blitz statt gerader Leuchtspur
  blitzspur(a, b, farbe) {
    const n = Math.max(3, Math.min(12, Math.round(a.distanceTo(b) / 1.3))), punkte = Array.from({ length: n + 1 }, (_, i) => { const p = a.clone().lerp(b, i / n); return i && i < n ? p.add(V(zuf(-1, 1), zuf(-1, 1), zuf(-1, 1)).multiplyScalar(0.16)) : p; });
    for (let i = 0; i < n; i++) { this.spur(punkte[i], punkte[i + 1], farbe, 0.16, 0.024); if (i && Math.random() < 0.4) this.spur(punkte[i], punkte[i].clone().add(V(zuf(-1, 1), zuf(-1, 1), zuf(-0.6, 0.6)).multiplyScalar(0.7)), farbe, 0.12, 0.012); }
  }
  // Bunter Zusatz zur Explosion: Granaten der legendären Werfer
  funkenregen(p, farben, r) {
    farben.forEach((f, i) => { this.splitter(p, f, Math.round(90 / farben.length), 9 + i, null, 0.075); for (let k = 0; k < 3; k++) this._bild('hell', p.clone().add(V(zuf(-1, 1), zuf(-0.2, 1), zuf(-1, 1)).multiplyScalar(r * 0.45)), r * zuf(0.25, 0.5), zuf(0.3, 0.7), { farbe: f, hell: true, wachsen: 1.4 }); });
  }
  explosion(p, r) {
    this._bild('blitz', p, r * 1.7, 0.12, { hell: true, wachsen: 8 });
    for (let i = 0; i < 9; i++) this._bild('glut', p.clone().add(V(zuf(-1, 1), zuf(-0.3, 1), zuf(-1, 1)).multiplyScalar(r * 0.3)), r * zuf(0.4, 0.8), zuf(0.2, 0.45), { hell: true, wachsen: 3 });
    for (let i = 0; i < 12; i++) this._bild('rauch', p.clone().add(V(zuf(-1, 1), zuf(0, 1), zuf(-1, 1)).multiplyScalar(r * 0.35)), r * zuf(0.4, 0.8), zuf(0.8, 1.9), { farbe: Math.random() < 0.5 ? 0x4c4640 : 0x857c70, wachsen: 1.2, steigen: 1.4, deck: 0.6 });
    this.splitter(p, 0xffa040, 45, 13, null, 0.06); this.splitter(p, 0x4a443d, 35, 9, null, 0.1);
    this.licht.color.set(0xffb060); this.licht.position.copy(p); this.licht.position.y += 0.6; this.licht.intensity = 260;
    this.ruetteln(Math.min(0.09, 0.9 / Math.max(4, this.kamera.position.distanceTo(p))));
  }
  ruetteln(s) { this.beben = Math.max(this.beben, s); }
  blitzLicht(p, farbe = 0xffb060) { if (this.licht.intensity > 4) return; this.licht.color.set(farbe); this.licht.position.copy(p); this.licht.intensity = 4; }
  zahl(p, text, art = '') {
    const v = p.clone().project(this.kamera); if (v.z > 1 || !this.zahlen) return;
    const e = document.createElement('div'); e.className = `zahl ${art}`; e.textContent = text;
    e.style.left = `${Math.min(92, Math.max(8, (v.x + 1) * 50))}%`; e.style.top = `${Math.min(85, Math.max(12, (1 - v.y) * 50))}%`;
    this.zahlen.append(e); setTimeout(() => e.remove(), 850);
  }
  schritt(dt) {
    this.licht.intensity *= Math.exp(-14 * dt); this.beben *= Math.exp(-7 * dt);
    const o = this.o;
    this.t.forEach((t, i) => {
      if (t.leben <= 0) { if (t.max) { t.max = 0; o.scale.setScalar(0); o.updateMatrix(); this.masse.setMatrixAt(i, o.matrix); } return; }
      t.leben -= dt; t.v.y -= 13 * dt; t.p.addScaledVector(t.v, dt); if (t.p.y < 0.02 && t.v.y < 0) { t.p.y = 0.02; t.v.multiplyScalar(0.45); t.v.y *= -0.7; }
      o.position.copy(t.p); o.rotation.set(t.r * t.leben, t.r * 0.7 * t.leben, 0); o.scale.setScalar(t.g * Math.max(0, Math.min(1, (t.leben / t.max) * 2))); o.updateMatrix(); this.masse.setMatrixAt(i, o.matrix);
    });
    this.masse.instanceMatrix.needsUpdate = true;
    this.liste = this.liste.filter((e) => {
      e.leben -= dt; if (e.leben <= 0) { this.szene.remove(e.o); e.o.material.dispose(); if (e.eigen) e.o.geometry.dispose(); return false; }
      e.o.material.opacity = e.deck * (e.leben / e.max); if (e.wachsen) e.o.scale.setScalar(e.gr * (1 + e.wachsen * (1 - e.leben / e.max))); e.o.position.y += e.steigen * dt; return true;
    });
  }
}

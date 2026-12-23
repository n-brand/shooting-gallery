// Bausteine für die Testspiele: Material, Blöcke, Dosen, Flaschen, Fässer, Himmel
import * as THREE from '../lib/three.module.min.js';

function muster(b, h, malen) { const c = document.createElement('canvas'); c.width = b; c.height = h; malen(c.getContext('2d'), b, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; }
const zuf = (a, b) => a + Math.random() * (b - a);
const koernig = (grund, staerke, n) => (x, b, h) => { x.fillStyle = grund; x.fillRect(0, 0, b, h); for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${Math.random() * staerke})`; const g = zuf(1, 5); x.fillRect(zuf(0, b), zuf(0, h), g, g); } };
const bilder = {
  holz: () => muster(128, 128, (x, b, h) => { x.fillStyle = '#d3a56c'; x.fillRect(0, 0, b, h); for (let i = 0; i < 46; i++) { x.strokeStyle = `rgba(70,38,14,${zuf(0.06, 0.28)})`; x.lineWidth = zuf(0.6, 2.4); const y = zuf(0, h); x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(b * 0.3, y + zuf(-4, 4), b * 0.7, y + zuf(-4, 4), b, y); x.stroke(); } x.strokeStyle = 'rgba(50,25,8,.55)'; x.lineWidth = 3; x.strokeRect(0, 0, b, h); }),
  ziegel: () => muster(128, 64, (x, b, h) => { koernig('#a8553d', 0.12, 260)(x, b, h); x.strokeStyle = 'rgba(225,210,190,.7)'; x.lineWidth = 5; x.strokeRect(0, 0, b, h); }),
  stein: () => muster(128, 128, (x, b, h) => { koernig('#b3aa9b', 0.13, 420)(x, b, h); x.strokeStyle = 'rgba(60,52,42,.45)'; x.lineWidth = 4; x.strokeRect(0, 0, b, h); }),
  beton: () => muster(128, 128, koernig('#a9adb0', 0.09, 420)),
  gras: () => muster(256, 256, (x, b, h) => { x.fillStyle = '#6f9150'; x.fillRect(0, 0, b, h); for (let i = 0; i < 2600; i++) { x.strokeStyle = `hsla(${zuf(75, 110)},${zuf(25, 45)}%,${zuf(26, 50)}%,.5)`; const u = zuf(0, b), v = zuf(0, h); x.beginPath(); x.moveTo(u, v); x.lineTo(u + zuf(-2, 2), v - zuf(2, 6)); x.stroke(); } }),
  sand: () => muster(256, 256, koernig('#cbb182', 0.1, 1500)),
};
const mats = new Map();
// name aus bilder, farbe als Tönung, wdh = Wiederholung
export function material(name, farbe = 0xffffff, wdh = null, mehr = {}) {
  const s = JSON.stringify([name, farbe, wdh, mehr]); if (mats.has(s)) return mats.get(s);
  const map = name && bilder[name] ? bilder[name]() : null; if (map && wdh) map.repeat.set(...wdh);
  const m = new THREE.MeshStandardMaterial({ map, color: farbe, roughness: 0.85, metalness: 0, ...mehr }); mats.set(s, m); return m;
}
export const farbe = (f, mehr = {}) => material(null, f, null, mehr);

const WUERFEL = new THREE.BoxGeometry(1, 1, 1), WALZE = new THREE.CylinderGeometry(0.5, 0.5, 1, 20);

export class Bau {
  constructor(r) { this.r = r; }
  // Quader mit Physik. masse 0 = fest. wand: Spieler stösst an (nur ungedreht sinnvoll).
  block({ pos, groesse, mat, masse = 0, schatten = true, netz = null, ...rest }) {
    const m = netz ?? new THREE.Mesh(WUERFEL, mat); if (!netz) m.scale.set(...groesse);
    return this.anmelden(m, { halb: groesse.map((g) => g / 2), pos, masse, wand: masse === 0 && !rest.dreh, ...rest }, schatten);
  }
  walze({ pos, radius, hoehe, mat, masse = 1, schatten = true, netz = null, ...rest }) {
    const m = netz ?? new THREE.Mesh(WALZE, mat); if (!netz) m.scale.set(radius * 2, hoehe, radius * 2);
    const h = radius * 0.86; return this.anmelden(m, { halb: [h, hoehe / 2, h], pos, masse, ...rest }, schatten);
  }
  kugel({ pos, radius, mat, masse = 1, schatten = true, ...rest }) { return this.anmelden(new THREE.Mesh(new THREE.SphereGeometry(radius, 24, 18), mat), { form: 'kugel', radius, pos, masse, ...rest }, schatten); }
  anmelden(netz, def, schatten = true) {
    const k = this.r.welt.dazu({ ...def, netz }); netz.traverse((o) => { if (o.isMesh) { o.castShadow = schatten; o.receiveShadow = true; } });
    netz.position.copy(k.pos); netz.quaternion.copy(k.quat); this.r.szene.add(netz); return k;
  }
  // reine Deko ohne Physik
  deko(netz, pos, dreh = [0, 0, 0], schatten = true) { netz.position.set(...pos); netz.rotation.set(...dreh); netz.traverse((o) => { if (o.isMesh) { o.castShadow = schatten; o.receiveShadow = true; } }); this.r.szene.add(netz); return netz; }

  dose({ pos, f = 0xd8452f, ...rest }) {
    const g = new THREE.Group(), a = new THREE.Mesh(WALZE, farbe(f, { roughness: 0.4, metalness: 0.35 })), b = new THREE.Mesh(WALZE, farbe(0xd7dde3, { metalness: 0.6, roughness: 0.3 })), s = new THREE.Mesh(WALZE, farbe(0xf4ead2, { roughness: 0.5 }));
    a.scale.set(0.17, 0.2, 0.17); b.scale.set(0.155, 0.235, 0.155); s.scale.set(0.173, 0.07, 0.173); g.add(a, b, s);
    return this.anmelden(g, { halb: [0.075, 0.118, 0.075], pos, masse: 0.5, material: 'dose', reibung: 0.5, prall: 0.3, ...rest });
  }
  flasche({ pos, f = 0x3f8f52, ...rest }) {
    const pk = [[0, 0], [0.055, 0], [0.058, 0.02], [0.058, 0.19], [0.045, 0.23], [0.02, 0.27], [0.02, 0.34], [0.025, 0.345], [0.025, 0.36], [0, 0.36]].map(([x, y]) => new THREE.Vector2(x * 1.15, y - 0.18));
    const n = new THREE.Mesh(new THREE.LatheGeometry(pk, 16), farbe(f, { transparent: true, opacity: 0.78, roughness: 0.1, metalness: 0.1 }));
    return this.anmelden(n, { halb: [0.06, 0.18, 0.06], pos, masse: 0.6, material: 'glas', leben: 1, ...rest });
  }
  // Zielscheibe: steht fest, bis sie getroffen wird, und fliegt dann weg. beiZiel(h, mitte) bei jedem ersten Treffer.
  zielscheibe({ pos, radius = 0.4, gier = 0, beiZiel, pfosten = null, ...rest }) {
    const g = new THREE.Group(); [[1, 0xf7f1e3], [0.72, 0xe0452e], [0.42, 0xf7f1e3], [0.18, 0xe0452e]].forEach(([f, c], i) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(radius * f, radius * f, 0.05, 28), farbe(c, { roughness: 0.6 })); m.rotation.x = Math.PI / 2; m.position.z = i * 0.012; g.add(m); });
    const k = this.anmelden(g, { halb: [radius * 0.93, radius * 0.93, 0.05], pos, dreh: [0, gier, 0], masse: 0, material: 'metall', keinLoch: true, ...rest });
    if (pfosten !== null) { const h = pos[1] - radius - pfosten; if (h > 0.05) this.block({ pos: [pos[0], pfosten + h / 2, pos[2]], groesse: [0.08, h, 0.08], mat: farbe(0x4b5560), material: 'metall', wand: false }); }
    k.beiTreffer = (h) => { if (k.getroffen) return false; k.getroffen = true; k.setzeMasse(2.5); k.erneuern(); k.wecken(); this.r.spaeter(4, () => this.r.schrumpfen(k)); beiZiel(h, h.punkt.distanceTo(k.pos) < radius * 0.25 + 0.05); return 'weg'; };
    return k;
  }
  // Rotes Fass: explodiert bei Treffer
  fass({ pos, radius = 4, wucht = 11, schaden = 90, kraft = 14, masse = 18, ...rest }) {
    const g = new THREE.Group(), a = new THREE.Mesh(WALZE, farbe(0xc8321f, { roughness: 0.45, metalness: 0.3 })); a.scale.set(0.62, 0.9, 0.62); g.add(a);
    for (const y of [-0.43, -0.15, 0.15, 0.43]) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.018, 8, 24), farbe(0x8c2114, { metalness: 0.4, roughness: 0.4 })); t.rotation.x = Math.PI / 2; t.position.y = y; g.add(t); }
    const z = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.28), farbe(0xffd23c, { emissive: 0x4a3500 })); z.position.set(0, 0, 0.318); z.rotation.z = Math.PI / 4; g.add(z);
    return this.anmelden(g, { halb: [0.28, 0.45, 0.28], pos, masse, material: 'metall', leben: 10, fass: true, explosion: { radius, wucht, schaden, kraft }, ...rest });
  }
  himmel({ oben = 0x3f7fc4, unten = 0xdfe9ee, sonne = [30, 45, 20], licht = 2.7, umgebung = 2.7, nebel = [60, 260], schatten = 40, mitte = [0, 0, -15] } = {}) {
    const s = this.r.szene, h = new THREE.Mesh(new THREE.SphereGeometry(400, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color(oben) }, b: { value: new THREE.Color(unten) } },
      vertexShader: 'varying float y; void main(){ y = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }', fragmentShader: 'varying float y; uniform vec3 a; uniform vec3 b; void main(){ gl_FragColor = vec4(mix(b, a, pow(clamp(y*1.6,0.,1.), .65)), 1.); \n#include <colorspace_fragment>\n }' }));
    s.add(h); s.fog = new THREE.Fog(unten, ...nebel); s.add(new THREE.HemisphereLight(0xe6efff, 0xb9a888, umgebung));
    const l = new THREE.DirectionalLight(0xfff0d8, licht); l.position.set(mitte[0] + sonne[0], sonne[1], mitte[2] + sonne[2]); l.target.position.set(...mitte); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -0.0004; l.shadow.normalBias = 0.03;
    const c = l.shadow.camera; c.left = c.bottom = -schatten; c.right = c.top = schatten; c.far = 160; s.add(l, l.target); return l;
  }
  boden(art = 'gras', ton = 0xffffff, gross = 400) {
    const n = new THREE.Mesh(new THREE.PlaneGeometry(gross, gross), material(art, ton, [gross / 5, gross / 5])); n.rotation.x = -Math.PI / 2; n.receiveShadow = true; this.r.szene.add(n);
    return this.r.welt.dazu({ halb: [gross / 2, 1, gross / 2], pos: [0, -1, 0], masse: 0, material: 'stein', wand: true, reibung: 0.8 });
  }
  huegel(n = 16, radius = 130, ton = 0x6b8a55) {
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, g = zuf(26, 52), m = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 8), farbe(ton, { flatShading: true })); m.scale.set(g, g * zuf(0.25, 0.5), g); m.position.set(Math.cos(a) * radius * zuf(0.95, 1.2), -2, Math.sin(a) * radius * zuf(0.95, 1.2)); this.r.szene.add(m); }
  }
  baum(x, z, g = 1) {
    const b = new THREE.Group(), s = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.25, 1.6, 7), farbe(0x6b4a2e)); s.position.y = 0.8; b.add(s);
    for (let i = 0; i < 3; i++) { const k = new THREE.Mesh(new THREE.ConeGeometry(1.5 - i * 0.35, 1.7, 8), farbe([0x4d7a3c, 0x578743, 0x64954c][i], { flatShading: true })); k.position.y = 2 + i * 1; b.add(k); }
    b.scale.setScalar(g); this.deko(b, [x, 0, z], [0, zuf(0, 6), 0]);
  }
  schild(text, { pos, breite = 2, hoehe = 0.5, dreh = [0, 0, 0], grund = '#23303c', schrift = '#fff', gross = 0.62 } = {}) {
    const t = muster(512, Math.round((512 * hoehe) / breite), (x, b, h) => { x.fillStyle = grund; x.fillRect(0, 0, b, h); x.fillStyle = schrift; x.textAlign = 'center'; x.textBaseline = 'middle'; let p = h * gross; do { x.font = `700 ${p}px system-ui, sans-serif`; p -= 2; } while (x.measureText(text).width > b * 0.92); x.fillText(text, b / 2, h / 2); });
    return this.deko(new THREE.Mesh(new THREE.BoxGeometry(breite, hoehe, 0.05), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 })), pos, dreh);
  }
}

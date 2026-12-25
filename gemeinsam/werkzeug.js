// Werkstoffe, gemalte Oberflächen und Bauhilfen für alle Waffenmodelle (Meter, Lauf nach -z, Ursprung am Griff).
import * as THREE from '../lib/three.module.min.js';
import { muster } from './bau.js';

// Was sich im Metall spiegelt: ein heller Raum mit Leuchtflächen. Ohne Umgebung wirken Gold und Chrom flach und dunkel.
export const STUDIO = (() => {
  const b = 128, h = 64, d = new Uint16Array(b * h * 4), halb = THREE.DataUtils.toHalfFloat;
  for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) {
    const e = y / (h - 1), u = x / b, licht = e > 0.6 && e < 0.84 && [0, 0.29, 0.52, 0.77, 1].some((m) => Math.abs(u - m) < 0.065);
    const f = licht ? [5.2, 5, 4.7] : e < 0.5 ? [0.1 + e * 0.42, 0.09 + e * 0.42, 0.08 + e * 0.44] : [0.2 + e * 0.5, 0.22 + e * 0.52, 0.26 + e * 0.58];
    [...f, 1].forEach((v, k) => { d[(y * b + x) * 4 + k] = halb(v); });
  }
  const t = new THREE.DataTexture(d, b, h, THREE.RGBAFormat, THREE.HalfFloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
})();
export const mat = (color, metalness = 0.3, roughness = 0.5, mehr = {}) => new THREE.MeshStandardMaterial({ color, metalness, roughness, envMap: STUDIO, envMapIntensity: 0.2 + metalness * 0.8, ...mehr });
export const glut = (farbe, staerke = 1, mehr = {}) => mat(new THREE.Color(farbe).multiplyScalar(0.18), 0, 0.5, { emissive: farbe, emissiveIntensity: staerke, ...mehr }); // wenig Eigenfarbe, sonst bleicht das Leuchten aus

export const M = {
  metall: mat(0x3a3f47, 0.45, 0.38), grau: mat(0x69717b, 0.4, 0.45), kunst: mat(0x2c3034, 0.05, 0.75), holz: mat(0x7c4d29, 0.05, 0.55),
  oliv: mat(0x55603c, 0.1, 0.7), glas: mat(0x2b5f8f, 0.8, 0.1, { emissive: 0x0a1f33 }), messing: mat(0xc9a14a, 0.75, 0.3), rot: mat(0xb8322c, 0.1, 0.5), leucht: mat(0xff5a3c, 0, 0.5, { emissive: 0xff3a1c, emissiveIntensity: 0.9 }),
  linse: mat(0x8fe0ff, 0.2, 0.05, { transparent: true, opacity: 0.16, depthWrite: false }), stahl: mat(0xaab3bd, 0.85, 0.24), dunkel: mat(0x15171a, 0.2, 0.7), gold: mat(0xffc04a, 1, 0.2), chrom: mat(0xe9eef4, 1, 0.1), kupfer: mat(0xd9804e, 0.95, 0.26), elfenbein: mat(0xf3e8cf, 0, 0.42), leder: mat(0x5a3420, 0, 0.72), weiss: mat(0xf5f3ee, 0, 0.5), schwarz: mat(0x0c0d0f, 0.1, 0.35), rubin: mat(0xd3152f, 0.3, 0.08, { emissive: 0x5a0008 }),
};
// Werkstoffe eines Modells erst anlegen, wenn es gebraucht wird, und dann behalten
const lager = new Map();
export const einmal = (name, fn) => { if (!lager.has(name)) lager.set(name, fn()); return lager.get(name); };

// ---- Gemalte Oberflächen: [Kantenlänge eines Bilds in Metern, Bildpunkte, malen] ----
export const TAU = Math.PI * 2;
const zuf = (a, b) => a + Math.random() * (b - a);
export const voll = (x, f, b, h) => { x.fillStyle = f; x.fillRect(0, 0, b, h); };
export const koerner = (x, b, h, n, farben, klein = 0.6, gross = 2.2) => { for (let i = 0; i < n; i++) { x.fillStyle = farben[i % farben.length]; x.beginPath(); x.arc(zuf(0, b), zuf(0, h), zuf(klein, gross), 0, TAU); x.fill(); } };
// Muster ohne sichtbare Kante: alles, was über den Rand ragt, kommt auf der anderen Seite wieder herein
export const kachelig = (x, b, h, fn) => { for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) { x.save(); x.translate(i * b, j * h); fn(); x.restore(); } };
export const zacke = (x, u, v, r1, r2, n, dreh = -Math.PI / 2) => { x.beginPath(); for (let i = 0; i < n * 2; i++) { const r = i % 2 ? r2 : r1, a = dreh + (i / (n * 2)) * TAU; x.lineTo(u + Math.cos(a) * r, v + Math.sin(a) * r); } x.closePath(); };
export const schraeg = (farben) => (x, b, h) => { voll(x, farben[0], b, h); const n = farben.length, s = b / n; for (let i = -n; i < n * 2; i++) { x.fillStyle = farben[((i % n) + n) % n]; x.beginPath(); x.moveTo(i * s, 0); x.lineTo((i + 1) * s, 0); x.lineTo((i + 1) * s + b, h); x.lineTo(i * s + b, h); x.fill(); x.beginPath(); x.moveTo(i * s - b, 0); x.lineTo((i + 1) * s - b, 0); x.lineTo((i + 1) * s, h); x.lineTo(i * s, h); x.fill(); } };
const wabe = (x, u, v, r) => { x.beginPath(); for (let i = 0; i < 6; i++) x.lineTo(u + Math.cos((i / 6) * TAU + TAU / 12) * r, v + Math.sin((i / 6) * TAU + TAU / 12) * r); x.closePath(); };
const waben = (x, b, h, fn) => { const s = b / 4, r = s / Math.sqrt(3); for (let z = -1; z < 6; z++) for (let i = -1; i < 6; i++) { wabe(x, i * s + (z % 2 ? s / 2 : 0), (z * h) / 4, r); fn(i, z); } };

const FLAECHEN = {
  // Muster der höheren Stufen, in Grautönen: die Farbe kommt vom Werkstoff
  streifen: [0.05, 128, schraeg(['#ffffff', '#ffffff', '#ffffff', '#8f98a3'])],
  waben: [0.045, 128, (x, b, h) => { voll(x, '#6f6a80', b, h); waben(x, b, h, (i, z) => { x.fillStyle = ['#ffffff', '#e4dcf4', '#f3eefc'][(((i + z * 2) % 3) + 3) % 3]; x.fill(); x.strokeStyle = '#57506b'; x.lineWidth = 3; x.stroke(); }); }],
  maserung: [0.16, 256, (x, b, h) => { voll(x, '#f1d9bd', b, h); for (let i = 0; i < 90; i++) { x.strokeStyle = `rgba(60,28,8,${zuf(0.06, 0.26)})`; x.lineWidth = zuf(0.6, 3.4); const y = zuf(0, h); kachelig(x, b, h, () => { x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(b * 0.3, y + 9, b * 0.7, y - 9, b, y); x.stroke(); }); } }],
  schuppen: [0.032, 128, (x, b, h) => { voll(x, '#5d5d5d', b, h); const s = b / 4; for (let z = 5; z >= -1; z--) for (let i = -1; i < 5; i++) { const u = i * s + (z % 2 ? s / 2 : 0) + s / 2, v = z * s, f = x.createRadialGradient(u, v, 2, u, v + s * 0.2, s * 0.72); f.addColorStop(0, '#ffffff'); f.addColorStop(0.65, '#bdbdbd'); f.addColorStop(1, '#3c3c3c'); x.fillStyle = f; x.beginPath(); x.arc(u, v, s * 0.6, 0, TAU); x.fill(); } }],
};
const gemalt = new Map();
export function flaeche(name) {
  if (typeof document === 'undefined') return null; // in den Tests gibt es keine Bilder
  if (!gemalt.has(name)) { const [, n, malen] = FLAECHEN[name]; gemalt.set(name, muster(n, n, malen)); } return gemalt.get(name);
}
export const flaechen = (neue) => Object.assign(FLAECHEN, neue);
// Werkstoff mit Muster. leuchtbild = zweites Muster, das von selbst leuchtet
export function bemalt(name, { farbe = 0xffffff, metall = 0, rau = 0.5, leuchtbild = null, staerke = 1, ...mehr } = {}) {
  const m = mat(farbe, metall, rau, { map: name && flaeche(name), ...(leuchtbild && { emissive: 0xffffff, emissiveMap: flaeche(leuchtbild), emissiveIntensity: staerke }), ...mehr }); m.userData.kachel = name && FLAECHEN[name][0]; return m;
}
export const holz = () => einmal('holz', () => bemalt('maserung', { farbe: 0x86593a, rau: 0.45 }));

// ---- Bauhilfen ----
// Muster überall gleich gross: Bildkoordinaten aus der Lage der Punkte. Achsen = [längs, hoch, quer]
function flach(geo, m, [a, b, c]) {
  const k = m.userData.kachel; if (!k) return geo; const p = geo.attributes.position.array, n = geo.attributes.normal.array, uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) { const q = (e) => p[i * 3 + e] / k, r = (e) => Math.abs(n[i * 3 + e]), [u, v] = r(c) >= r(a) && r(c) >= r(b) ? [a, b] : r(b) >= r(a) ? [a, c] : [c, b]; uv.setXY(i, q(u), q(v)); } return geo;
}
// Bei runden Teilen läuft das Muster ganzzahlig um, sonst gäbe es eine Naht. laengs = Bildachse entlang des Teils
function rundum(geo, m, umfang, laenge, laengs = 'y') {
  const k = m.userData.kachel; if (!k) return geo; const uv = geo.attributes.uv, um = Math.max(1, Math.round(umfang / k)), l = laenge / k;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (laengs === 'y' ? um : l), uv.getY(i) * (laengs === 'y' ? l : um)); return geo;
}
const V3 = (p) => new THREE.Vector3(...p), OBEN = new THREE.Vector3(0, 1, 0);
// Weiche Linie durch die Punkte, für geschwungene Umrisse
export const weich = (punkte, n = 48, zu = true) => new THREE.SplineCurve([...punkte, ...(zu ? [punkte[0]] : [])].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(n).slice(0, zu ? -1 : undefined).map((p) => [p.x, p.y]);
export const sternform = (r1, r2, n = 5, dreh = Math.PI / 2) => Array.from({ length: n * 2 }, (_, i) => { const r = i % 2 ? r2 : r1, a = dreh + (i / (n * 2)) * TAU; return [Math.cos(a) * r, Math.sin(a) * r]; });
// Farbe je Ecke: fn(Punkt, Richtung) liefert eine THREE.Color. Der Werkstoff braucht vertexColors
export function faerben(o, fn) {
  const { position: p, normal: n } = o.geometry.attributes, f = new Float32Array(p.count * 3), a = new THREE.Vector3(), b = new THREE.Vector3(); for (let i = 0; i < p.count; i++) fn(a.fromBufferAttribute(p, i), b.fromBufferAttribute(n, i)).toArray(f, i * 3);
  o.geometry.setAttribute('color', new THREE.BufferAttribute(f, 3)); return o;
}
export const kreis = (n, fn) => Array.from({ length: n }, (_, i) => fn((i / n) * TAU, i));

export function werkzeug(g) {
  const legen = (geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; };
  const ziehen = (punkte, d, f) => { const s = new THREE.Shape(); punkte.forEach(([a, b], i) => s[i ? 'lineTo' : 'moveTo'](a, b)); const ge = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: f > 0, bevelThickness: f, bevelSize: f, bevelSegments: 1 }); ge.translate(0, 0, -d / 2); return ge; };
  return {
    legen,
    gruppe(x = 0, y = 0, z = 0) { const n = new THREE.Group(); n.position.set(x, y, z); g.add(n); return [n, werkzeug(n)]; },
    box(m, w, h, l, x, y, z, rx = 0, ry = 0, rz = 0) { return legen(flach(new THREE.BoxGeometry(w, h, l), m, [2, 1, 0]), m, x, y, z, rx, ry, rz); },
    // Quader mit gebrochenen Kanten rund um die Laufachse
    klotz(m, w, h, l, x, y, z, f = 0.004, rx = 0, ry = 0, rz = 0) { const a = w / 2 - 0.0015, b = h / 2 - 0.0015; return legen(flach(ziehen([[-a + f, -b], [a - f, -b], [a, -b + f], [a, b - f], [a - f, b], [-a + f, b], [-a, b - f], [-a, -b + f]], l - 0.003, 0.0015), m, [2, 1, 0]), m, x, y, z, rx, ry, rz); },
    rohr(m, r, l, x, y, z, r2 = r, ecken = 16) { return legen(rundum(new THREE.CylinderGeometry(r, r2, l, ecken), m, r * TAU, l), m, x, y, z, Math.PI / 2); },
    // Umriss von der Seite, Punkte als [z, y], w = Breite
    profil(m, punkte, w, x = 0) { return legen(flach(ziehen(punkte, w, 0.002), m, [0, 1, 2]), m, x, 0, 0, 0, -Math.PI / 2); },
    // Umriss in der Ebene quer zum Lauf, Punkte als [x, y], d = Dicke
    platte(m, punkte, d, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, f = 0.001) { return legen(flach(ziehen(punkte, d, f), m, [0, 1, 2]), m, x, y, z, rx, ry, rz); },
    kugel(m, r, x, y, z, sx = 1, sy = 1, sz = 1, fein = 18) { const o = legen(new THREE.SphereGeometry(r, fein, Math.round(fein * 0.7)), m, x, y, z); o.scale.set(sx, sy, sz); return o; },
    ring(m, r, d, x, y, z, rx = 0, ry = 0, bogen = TAU, rz = 0) { return legen(rundum(new THREE.TorusGeometry(r, d, 10, Math.max(12, Math.round(36 * bogen / TAU)), bogen), m, d * TAU, r * bogen, 'x'), m, x, y, z, rx, ry, rz); },
    // Von Punkt a nach Punkt b. r2 = Radius bei b, 0 ergibt eine Spitze
    stab(m, r, a, b, r2 = r, ecken = 10) { const p = V3(a), q = V3(b), l = p.distanceTo(q), o = legen(rundum(new THREE.CylinderGeometry(r2, r, l, ecken), m, r * TAU, l), m); o.position.copy(p).lerp(q, 0.5); o.quaternion.setFromUnitVectors(OBEN, q.sub(p).normalize()); return o; },
    // Drehkörper um die Laufachse, Punkte als [z, Radius]. Aussenflächen mit steigendem z aufzählen, Innenflächen mit fallendem
    drehteil(m, punkte, x, y, z, ecken = 28) {
      const l = [0], ge = new THREE.LatheGeometry(punkte.map(([a, r]) => new THREE.Vector2(r, a)), ecken), uv = ge.attributes.uv; punkte.forEach((p, i) => { if (i) l.push(l[i - 1] + Math.hypot(p[0] - punkte[i - 1][0], p[1] - punkte[i - 1][1])); });
      for (let i = 0; i < uv.count; i++) uv.setY(i, l[i % punkte.length] / l.at(-1)); return legen(rundum(ge, m, Math.max(...punkte.map((p) => p[1])) * TAU, l.at(-1)), m, x, y, z, Math.PI / 2);
    },
    // Schlauch durch die Punkte. dicke(t) = Faktor auf den Radius, t läuft von 0 bis 1
    schlauch(m, punkte, r, { dicke = null, ecken = 10, stufen = punkte.length * 6, zu = false } = {}) {
      const k = new THREE.CatmullRomCurve3(punkte.map(V3), zu), ge = new THREE.TubeGeometry(k, stufen, r, ecken, zu); if (dicke) { const p = ge.attributes.position, q = new THREE.Vector3(), c = new THREE.Vector3(); for (let i = 0; i <= stufen; i++) { k.getPointAt(i / stufen, c); const f = dicke(i / stufen); for (let j = 0; j <= ecken; j++) { const n = i * (ecken + 1) + j; q.fromBufferAttribute(p, n).sub(c).multiplyScalar(f).add(c); p.setXYZ(n, q.x, q.y, q.z); } } ge.computeVertexNormals(); }
      return legen(rundum(ge, m, r * TAU, k.getLength(), 'x'), m);
    },
    buegel(y, z, r, m = M.metall) { return legen(new THREE.TorusGeometry(r, 0.0035, 6, 14, Math.PI), m, 0, y, z, 0, Math.PI / 2, Math.PI); },
  };
}

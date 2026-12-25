// Waffenmodelle aus Batverse, übernommen aus js/spieler/waffenmodelle.js und dem Bausatz js/fahrzeuge/modellbau.js (Stand 24.12.2026).
// Meter, Lauf nach -z, Ursprung am Griff, je Werkstoff ein Netz. Angepasst sind nur der Anschluss an dieses Spiel und die beweglichen
// Teile: Schlitten, Kammer, Pumpe und Verschluss landen über V in einer eigenen Gruppe.
import * as THREE from '../lib/three.module.min.js';
import { STUDIO } from './werkzeug.js';
import { muster } from './bau.js';

const lerp = (a, b, t) => a + (b - a) * t, rng = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647, mbY = new THREE.Vector3(0, 1, 0);
const mbMat = (color, o = {}, env = 0) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0, ...(env && { envMap: STUDIO, envMapIntensity: env }), ...o });
function mergeGeometries(L) { const g = new THREE.BufferGeometry(); for (const [n, s] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new Float32Array(L.reduce((v, q) => v + q.attributes[n].array.length, 0)); let i = 0; for (const q of L) { a.set(q.attributes[n].array, i); i += q.attributes[n].array.length; } g.setAttribute(n, new THREE.BufferAttribute(a, s)); } return g; }
// Sammler: put(material, geometrie, x, y, z, rx, ry, rz) legt ein Teil ab, fertig(gruppe) macht je Material ein Netz
const mbE = new THREE.Euler(), mbQ = new THREE.Quaternion(), mbM = new THREE.Matrix4(), mbP = new THREE.Vector3(), mbS = new THREE.Vector3(1, 1, 1);
function mbSammler() {
  const T = new Map();
  return {
    put(m, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
      const o = geo.index ? geo.toNonIndexed() : geo.clone(); if (!o.attributes.normal) o.computeVertexNormals(); if (!o.attributes.uv) o.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(o.attributes.position.count * 2), 2));
      o.applyMatrix4(mbM.compose(mbP.set(x, y, z), mbQ.setFromEuler(mbE.set(rx, ry, rz)), mbS)); if (!T.has(m)) T.set(m, []); T.get(m).push(o); return o;
    },
    // Muster der Seltenheit rechnen in Kacheln, die Teile hier in Metern
    fertig(par) { for (const [m, L] of T) { const geo = mergeGeometries(L), k = m.userData.kachel; if (k) { const u = geo.attributes.uv.array; for (let i = 0; i < u.length; i++) u[i] /= k; } par.add(new THREE.Mesh(geo, m)); } T.clear(); },
  };
}

// ---- Bausatz ----
// Konvexer Körper um den Ursprung aus ebenen Flächen (je 3 und mehr Punkte [x, y, z] der Reihe nach)
function mbVielflach(flaechen) {
  const pos = [];
  for (const F of flaechen) {
    const [a, b, c] = F, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], aus = (uy * vz - uz * vy) * a[0] + (uz * vx - ux * vz) * a[1] + (ux * vy - uy * vx) * a[2] >= 0;
    for (let i = 1; i < F.length - 1; i++) aus ? pos.push(...a, ...F[i], ...F[i + 1]) : pos.push(...a, ...F[i + 1], ...F[i]);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals(); return geo;
}
// Quader mit gefasten Kanten (b = Fase): die Kanten fangen Licht, wirkt aus Metall statt aus Pappe. Gleiche Grössen werden nur einmal gerechnet
const MB_Q = new Map();
function mbQuader(w, h, d, b = 0.012) {
  const key = [w, h, d, b].map((v) => v.toFixed(4)).join(); let g = MB_Q.get(key); if (g) return g;
  b = Math.min(b, w * 0.45, h * 0.45, d * 0.45); const H = [w / 2, h / 2, d / 2], F = [];
  const p = (ax, s, u, v) => { const a1 = (ax + 1) % 3, a2 = (ax + 2) % 3, q = [0, 0, 0]; q[ax] = s * H[ax]; q[a1] = u * (H[a1] - b); q[a2] = v * (H[a2] - b); return q; };
  for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) {
    F.push([p(ax, s, -1, -1), p(ax, s, 1, -1), p(ax, s, 1, 1), p(ax, s, -1, 1)]);
    const a1 = (ax + 1) % 3; for (const t of [-1, 1]) F.push([p(ax, s, t, -1), p(ax, s, t, 1), p(a1, t, 1, s), p(a1, t, -1, s)]); // Kante zwischen den Seiten ax/s und a1/t
  }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) F.push([p(0, x, y, z), p(1, y, z, x), p(2, z, x, y)]);
  g = mbVielflach(F); MB_Q.set(key, g); return g;
}
// Profil in (vorne, hoch) quer über x0 .. x1, mit Fase und Durchbrüchen
function mbPrisma(pts, x0, x1, b = 0.012, loecher = []) {
  const sh = new THREE.Shape(); pts.forEach(([f, y], i) => (i ? sh.lineTo(f, y) : sh.moveTo(f, y))); for (const L of loecher) { const q = new THREE.Path(); L.forEach(([f, y], i) => (i ? q.lineTo(f, y) : q.moveTo(f, y))); sh.holes.push(q); }
  return new THREE.ExtrudeGeometry(sh, { depth: x1 - x0 - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1 }).translate(0, 0, x0 + b).rotateY(Math.PI / 2);
}
// Drehkörper aus [Radius, Lage entlang der Achse]; achse 'x' (nach rechts), 'y' (hoch), 'z' (Lage = vorne)
function mbDreh(P, achse = 'y', seg = 24) { const o = new THREE.LatheGeometry(P.map(([r, a]) => new THREE.Vector2(r, a)), seg); return achse === 'x' ? o.rotateZ(-Math.PI / 2) : achse === 'z' ? o.rotateX(-Math.PI / 2) : o; }
// Rundstab von p nach q; Rohr durch Punkte
function mbStab(p, q, r, seg = 8) { const d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), l = d.length(); return new THREE.CylinderGeometry(r, r, l, seg).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(mbY, d.normalize())).translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); }
function mbRohr(P, r, n = 24, seg = 8) { return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(...p))), n, r, seg, false); }
// Gitter aus Punkten fn(i, j) -> [x, y, z, u, v] als glatte Fläche (gemeinsame Punkte, weiche Normalen); um = andere Seite sichtbar
function mbGitter(ni, nj, fn, um = false) {
  const P = [], U = [], I = [], w = nj + 1;
  for (let i = 0; i <= ni; i++) for (let j = 0; j <= nj; j++) { const p = fn(i, j); P.push(p[0], p[1], p[2]); U.push(p[3] ?? i / ni, p[4] ?? j / nj); }
  for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) { const a = i * w + j, b = a + w; um ? I.push(a, b + 1, a + 1, a, b, b + 1) : I.push(a, a + 1, b + 1, a, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// Weiche Kurve ohne Überschwingen durch [[x, y] ...] mit steigendem x (monotone kubische Hermite-Stücke)
function mbSanft(P) {
  const n = P.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d[i] = (P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0]);
  m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) { const a = P[i][0] - P[i - 1][0], b = P[i + 1][0] - P[i][0]; m[i] = d[i - 1] * d[i] <= 0 ? 0 : (3 * (a + b)) / ((2 * b + a) / d[i - 1] + (b + 2 * a) / d[i]); }
  return (x) => { let i = 0; while (i < n - 2 && x > P[i + 1][0]) i++; const h = P[i + 1][0] - P[i][0], t = Math.max(0, Math.min(1, (x - P[i][0]) / h)), t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * P[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * P[i + 1][1] + (t3 - t2) * h * m[i + 1]; };
}
// Runder Körper aus Stationen [f, Mitte, Höhe, Breite] (weich verbunden, Querschnitt Superellipse mit Exponent k): Schäfte, Griffe. Längs nach vorne (f = -z, Mitte = y);
// hoch = true: f nach unten (y = -f), Mitte und Höhe entlang z (z. B. Pistolengriff). UV in Metern (längs, rundum)
function mbLoft(T, { n = 24, m = 28, k = 2.6, hoch = false } = {}) {
  const K = [1, 2, 3].map((i) => mbSanft(T.map((q) => [q[0], q[i]]))), f0 = T[0][0], f1 = T[T.length - 1][0], e = 2 / k, pot = (v) => Math.sign(v) * Math.abs(v) ** e;
  const p = (f, a, r = 1) => { const x = (K[2](f) / 2) * pot(Math.cos(a)) * r, v = K[0](f) + (K[1](f) / 2) * pot(Math.sin(a)) * r; return hoch ? [x, -f, v] : [x, v, -f]; }, w = (j) => (j / m) * Math.PI * 2;
  return mergeGeometries([mbGitter(n, m, (i, j) => { const f = lerp(f0, f1, i / n); return [...p(f, w(j)), f, (j / m) * 0.28]; }, !hoch), mbGitter(1, m, (i, j) => [...p(f0, w(j), 1 - i), 0, 0], hoch), mbGitter(1, m, (i, j) => [...p(f1, w(j), 1 - i), 0, 0], !hoch)].map((g) => g.toNonIndexed()));
}

// ---- Oberflächen, in den Tests gibt es keine Bilder ----
const malbar = typeof document !== 'undefined';
// Genarbter Kunststoff als Relief
function genarbt() {
  if (!malbar) return null; const r = rng(498), t = muster(256, 256, (c, w, h) => { c.fillStyle = '#808080'; c.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const v = 90 + r() * 110; c.fillStyle = `rgba(${v},${v},${v},.5)`; c.beginPath(); c.ellipse(r() * w, r() * h, 1.5 + r() * 3.2, 1.2 + r() * 2.2, r() * 3, 0, 7); c.fill(); } });
  t.colorSpace = THREE.NoColorSpace; t.repeat.set(30, 30); return t;
}
// Nahtloses weiches Rauschen mit Rasterweite Rx x Ry: fn(u, v) für u, v in 0 .. 1 -> 0 .. 1
function mbRauschen(Rx, Ry, r) { const V = Float32Array.from({ length: Rx * Ry }, () => r()), w = (t) => t * t * (3 - 2 * t), q = (i, j) => V[(((j % Ry) + Ry) % Ry) * Rx + (((i % Rx) + Rx) % Rx)]; return (u, v) => { const X = u * Rx, Y = v * Ry, i = Math.floor(X), j = Math.floor(Y), a = w(X - i), b = w(Y - j); return lerp(lerp(q(i, j), q(i + 1, j), a), lerp(q(i, j + 1), q(i + 1, j + 1), a), b); }; }
// Holzmaserung (längs = u): Jahrringe als verzogene Bänder, feine Fasern, dunkle Poren. hell/dunkel = Farben, ringe = Bänder je Kachel
function mbHolz(hell, dunkel, rx = 1, ry = 1, ringe = 9, seed = 5) {
  if (!malbar) return null; const r = rng(seed), A = mbRauschen(2, 5, r), B = mbRauschen(5, 13, r), F = mbRauschen(10, 256, r), G = mbRauschen(28, 512, r), P = mbRauschen(40, 200, r), H = [16, 8, 0].map((k) => (hell >> k) & 255), K = [16, 8, 0].map((k) => (dunkel >> k) & 255);
  const t = muster(256, 256, (g, N) => {
    const img = g.createImageData(N, N), D = img.data;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N, v = y / N, q = (v * ringe + A(u, v) * 3.2 + B(u, v) * 0.7) % 1, ring = q < 0.8 ? q / 0.8 : (1 - q) / 0.2, f = F(u, v) * 0.6 + G(u, v) * 0.4, k = Math.min(1, Math.max(0, 0.12 + ring * ring * 0.55 + (f - 0.5) * 0.7)), po = P(u, v) > 0.86 ? 0.72 : 1, o = (y * N + x) * 4;
      for (let i = 0; i < 3; i++) D[o + i] = lerp(H[i], K[i], k) * po; D[o + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  });
  t.repeat.set(rx, ry); t.anisotropy = 8; return t;
}
let GUN_MATS = null;
function gunMat() {
  if (GUN_MATS) return GUN_MATS; const korn = genarbt(), M = {
    st: mbMat(0x2e3136, { metalness: 0.9, roughness: 0.4 }, 0.95),                                       // brünierter Stahl
    gr: mbMat(0x5b6066, { metalness: 0.75, roughness: 0.46 }, 0.75),                                     // phosphatierter Stahl
    bl: mbMat(0xc6cacf, { metalness: 1, roughness: 0.2 }, 1),                                            // blank
    ku: mbMat(0x232529, { roughness: 0.7, bumpMap: korn, bumpScale: 0.35 }, 0.2),                        // Kunststoff
    gu: mbMat(0x121314, { roughness: 0.95 }),                                                            // Gummi
    ol: mbMat(0x565e3f, { roughness: 0.68, bumpMap: korn, bumpScale: 0.35 }, 0.16),
    ho: mbMat(0xffffff, { map: mbHolz(0x8e5a34, 0x3e2112, 2.2, 3.6, 5, 6), roughness: 0.36 }, 0.35),     // Nussbaum, geölt
    ro: mbMat(0xffffff, { map: mbHolz(0xa9562c, 0x5c2512, 2.2, 3.6, 9, 8), roughness: 0.32 }, 0.38),     // rotes Schichtholz
    gl: mbMat(0x1a2748, { metalness: 0.4, roughness: 0.04, emissive: 0x070b18 }, 1.2),                   // Linse
    me: mbMat(0xd2a64c, { metalness: 1, roughness: 0.24 }, 1), kf: mbMat(0xb8683c, { metalness: 1, roughness: 0.28 }, 0.95),
    sw: mbMat(0x060607, { roughness: 1 }), ra: mbMat(0x30353a, { transparent: true, opacity: 0.52, roughness: 0.18, depthWrite: false }, 0.6), // dunkle Öffnungen, durchscheinendes Magazin
    rot: new THREE.MeshBasicMaterial({ color: 0xe03a30 }), ws: new THREE.MeshBasicMaterial({ color: 0xe9e8e0 }), glut: new THREE.MeshBasicMaterial({ color: 0x8ff0ff }),
  };
  M.sl = M.st; return (GUN_MATS = M); // sl = Schlitten der Pistole
}

// ---- Werkzeug ----
// B Quader mit Fase, Z Zylinder längs, W Zylinder quer, D Drehteil längs [Radius, Lage vorne], P Seitenprofil [z, y], E Querschnitt [x, y] längs, R Rohr, L runder Körper, K Scheibe
function gunWerk(S, M) {
  const kv = new Map(), punkte = (A) => A.map(([z, y]) => [-z, y]);
  const kasten = (w, h, l, b) => { const k = [w, h, l, b].join(); let o = kv.get(k); if (!o) { o = mbQuader(w, h, l, b).clone(); const P = o.attributes.position, N = o.attributes.normal, U = new Float32Array(P.count * 2); for (let i = 0; i < P.count; i++) { const a = Math.abs(N.getX(i)), c = Math.abs(N.getY(i)), d = Math.abs(N.getZ(i)); U[i * 2] = d > a && d > c ? P.getX(i) : P.getZ(i); U[i * 2 + 1] = c > a && c > d ? P.getX(i) : P.getY(i); } o.setAttribute('uv', new THREE.BufferAttribute(U, 2)); kv.set(k, o); } return o; };
  const T = {
    B: (m, w, h, l, x, y, z, rx = 0, b = 0.0015, ry = 0, rz = 0) => S.put(m, kasten(w, h, l, b), x, y, z, rx, ry, rz),
    Z: (m, r, l, x, y, z, r2 = r, seg = 22) => S.put(m, new THREE.CylinderGeometry(r, r2, l, seg).rotateX(Math.PI / 2), x, y, z),
    W: (m, r, l, x, y, z, seg = 16) => S.put(m, new THREE.CylinderGeometry(r, r, l, seg).rotateZ(Math.PI / 2), x, y, z),
    D: (m, A, x, y, seg = 30) => S.put(m, mbDreh(A, 'z', seg), x, y, 0),
    P: (m, A, w, b = 0.002, x = 0, loch = []) => S.put(m, mbPrisma(punkte(A), x - w / 2, x + w / 2, b, loch.map(punkte))),
    E: (m, A, z0, z1, b = 0.0015) => { const s = new THREE.Shape(); A.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); return S.put(m, new THREE.ExtrudeGeometry(s, { depth: z0 - z1 - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1 }), 0, 0, z1 + b); },
    R: (m, A, r, n = 20, seg = 8) => S.put(m, mbRohr(A, r, n, seg)), L: (m, A, o) => S.put(m, mbLoft(A, o)), K: (m, r, x, y, z, vorne = true, seg = 24) => S.put(m, vorne ? new THREE.CircleGeometry(r, seg).rotateY(Math.PI) : new THREE.CircleGeometry(r, seg), x, y, z),
    beid: (fn) => { fn(-1); fn(1); },
  }, { B, P, R, D } = T;
  // Zahnschiene oben (z0 hinten, z1 vorne, Unterkante y)
  T.schiene = (m, z0, z1, y, w = 0.0212) => { const l = z0 - z1, n = Math.round(l / 0.01); B(m, w - 0.004, 0.005, l, 0, y + 0.0015, (z0 + z1) / 2, 0, 0.0008); for (let k = 0; k < n; k++) S.put(m, new THREE.BoxGeometry(w, 0.0036, 0.0054), 0, y + 0.0056, z0 - ((k + 0.5) * l) / n); };
  // Abzugsbügel (hängt an y) und Abzug bei z
  T.abzug = (z, y, h = 0.03, m = M.st) => { R(m, [[0, y + 0.002, z + 0.024], [0, y - h * 0.72, z + 0.02], [0, y - h, z + 0.007], [0, y - h, z - 0.014], [0, y - h * 0.66, z - 0.026], [0, y + 0.002, z - 0.029]], 0.0026, 30, 6); R(M.st, [[0, y + 0.004, z], [0, y - h * 0.36, z - 0.0035], [0, y - h * 0.74, z + 0.0025]], 0.0023, 12, 7); };
  // Pistolengriff: oben bei (z, y), nach unten hinten
  T.griff = (m, z, y, l = 0.095, neig = 0.34, b = 0.0305, t = 0.042) => T.L(m, [[-y, z, t * 1.04, b * 0.9], [-y + l * 0.24, z + l * 0.24 * neig * 0.8, t * 0.96, b * 0.98], [-y + l * 0.55, z + l * 0.55 * neig, t * 0.99, b], [-y + l * 0.9, z + l * 0.9 * neig, t * 1.06, b * 1.02], [-y + l, z + l * neig * 0.99, t * 1.09, b]], { hoch: true, k: 2.9, n: 22, m: 26 });
  // Stangenmagazin: oben von z0 (vorne) bis z1 (hinten), Länge len, Krümmung kr nach vorne, mit Sicken und Boden
  T.magazin = (m, z0, z1, y, len, kr, w, sick = [[0.2, 0.36], [0.62, 0.78]]) => {
    const e = (t, u) => [lerp(z0 - kr * t * t, z1 - kr * 0.86 * t * t, u), y - len * t], band = (u0, u1, t0, t1, n = 12) => [...Array.from({ length: n + 1 }, (_, i) => e(lerp(t0, t1, i / n), u0)), ...Array.from({ length: n + 1 }, (_, i) => e(lerp(t1, t0, i / n), u1))];
    P(m, band(0, 1, 0, 1), w, 0.002); for (const [a, b] of sick) P(m, band(a, b, 0.18, 0.93), w + 0.0026, 0.0012); P(m, band(-0.04, 1.04, 0.965, 1.03, 2), w + 0.004, 0.0015);
  };
  // Mündungsfeuerdämpfer mit Schlitzen: von f0 bis f1 (Lage vorne)
  T.daempfer = (m, f0, f1, r, y, n = 5) => { D(m, [[r * 0.8, f0], [r * 0.95, f0 + 0.002], [r, f0 + 0.005], [r, f1 - 0.003], [r * 0.9, f1], [r * 0.5, f1], [r * 0.5, f1 - 0.01], [0, f1 - 0.01]], 0, y, 26); const l = (f1 - f0) * 0.62; for (let k = 0; k < n; k++) { const a = ((k + 0.25) / n) * Math.PI * 2; B(M.sw, r * 0.3, 0.0012, l, Math.cos(a) * r * 0.965, y + Math.sin(a) * r * 0.965, -(f0 + f1) / 2 - (f1 - f0) * 0.06, 0, 0.0004, 0, a - Math.PI / 2); } };
  // Klappzweibein: Gelenk bei z, Beine nach vorne bis z1
  T.zweibein = (z, z1, y, b = 0.016) => { B(M.st, 0.032, 0.015, 0.024, 0, y + 0.005, z, 0, 0.002); T.beid((s) => { S.put(M.st, mbStab([s * 0.012, y, z], [s * b, y - 0.003, lerp(z, z1, 0.72)], 0.0046, 10)); S.put(M.gr, mbStab([s * b, y - 0.003, lerp(z, z1, 0.72)], [s * b, y - 0.004, z1], 0.0034, 10)); S.put(M.gu, new THREE.CapsuleGeometry(0.0058, 0.012, 4, 10).rotateX(Math.PI / 2), s * b, y - 0.004, z1); }); };
  return T;
}

// ---- Waffen: jede liefert ihre Mündung [x, y, z] ----
const GUN_BAU = {
  pistole({ B, Z, W, P, R, L, K, beid }, M, S, V) {
    V.P(M.sl, [[-0.1555, 0.0915], [0.0355, 0.0915], [0.0365, 0.112], [0.0335, 0.1185], [-0.149, 0.1185], [-0.1555, 0.1125]], 0.0262, 0.0028); // Schlitten mit Griffrillen
    beid((s) => { for (let k = 0; k < 7; k++) V.B(M.sw, 0.0008, 0.0195, 0.0018, s * 0.0131, 0.1045, 0.0055 + k * 0.0042, 0.22, 0.0003); for (let k = 0; k < 5; k++) V.B(M.sw, 0.0008, 0.0195, 0.0018, s * 0.0131, 0.1045, -0.143 + k * 0.0042, 0.22, 0.0003); });
    V.B(M.sw, 0.0128, 0.0124, 0.0392, 0.0068, 0.1124, -0.052, 0, 0.0008); V.B(M.bl, 0.0122, 0.0118, 0.0362, 0.0073, 0.1129, -0.052, 0, 0.0012); V.B(M.gr, 0.0008, 0.0032, 0.021, 0.0132, 0.1066, -0.0205, 0, 0.0003); // Auswurffenster mit Lauf, Auszieher
    Z(M.bl, 0.0067, 0.006, 0, 0.105, -0.1575); K(M.sw, 0.0047, 0, 0.105, -0.1607); Z(M.gr, 0.0034, 0.003, 0, 0.0962, -0.1562);
    V.B(M.st, 0.0038, 0.0062, 0.0075, 0, 0.1213, -0.143, 0, 0.0008); V.K(M.ws, 0.0011, 0, 0.1222, -0.1391, false, 12); V.B(M.st, 0.0186, 0.0028, 0.0088, 0, 0.1195, 0.0245, 0, 0.0008); beid((s) => { V.B(M.st, 0.0062, 0.0064, 0.0078, s * 0.0061, 0.1216, 0.0245, 0, 0.0008); V.K(M.ws, 0.0011, s * 0.0061, 0.1222, 0.0286, false, 12); }); // Korn und Kimme mit Punkten
    P(M.ku, [[-0.1505, 0.0905], [0.034, 0.0905], [0.0445, 0.0895], [0.0508, 0.0845], [0.0455, 0.0792], [0.036, 0.077], [0.03, 0.071], [-0.066, 0.071], [-0.07, 0.0742], [-0.1505, 0.0742]], 0.0246, 0.002); for (let k = 0; k < 3; k++) B(M.sw, 0.0252, 0.0024, 0.0044, 0, 0.0748, -0.136 + k * 0.0125, 0, 0.0004); // Griffstück mit Zubehörschiene
    L(M.ku, [[-0.079, 0.0185, 0.05, 0.0262], [-0.055, 0.0212, 0.0462, 0.029], [-0.03, 0.0285, 0.0452, 0.0304], [0, 0.0382, 0.0458, 0.031], [0.016, 0.0433, 0.0478, 0.0314], [0.0222, 0.0453, 0.049, 0.0312]], { hoch: true, k: 3, n: 26, m: 30 }); beid((s) => { for (let k = 0; k < 9; k++) B(M.gu, 0.0012, 0.0024, 0.029, s * (0.0149 + 0.0002 * Math.min(k, 3)), 0.0555 - k * 0.0072, 0.0232 + k * 0.00235, 0.2, 0.0005); }); B(M.ku, 0.0292, 0.0085, 0.0535, 0, -0.0262, 0.0462, 0, 0.002); // Griff mit Riffelung, Magazinboden
    R(M.ku, [[0, 0.0735, -0.0665], [0, 0.056, -0.0655], [0, 0.0455, -0.0585], [0, 0.0425, -0.044], [0, 0.0425, -0.018], [0, 0.0465, -0.002], [0, 0.053, 0.0045]], 0.0031, 36, 8); R(M.st, [[0, 0.0745, -0.0315], [0, 0.0625, -0.0345], [0, 0.0535, -0.0325], [0, 0.0495, -0.029]], 0.0024, 14, 8); // Abzugsbügel, Abzug
    B(M.st, 0.0022, 0.0042, 0.027, -0.0131, 0.0865, -0.018, 0, 0.0008); W(M.st, 0.0042, 0.0274, 0, 0.0855, -0.0555); W(M.st, 0.0038, 0.0326, 0, 0.0655, 0.0075, 14); // Schlittenfang, Zerlegehebel, Magazinhalter
    return [0, 0.105, -0.165];
  },
  mg({ B, Z, W, D, P, E, K, beid, schiene, abzug, griff, magazin, daempfer, zweibein }, M, S, V) { // leichtes Maschinengewehr: langer Handschutz, Rotpunktvisier, Zweibein (eingeklappt), Schubschaft
    P(M.st, [[0.052, 0.0785], [0.052, 0.116], [0.04, 0.1255], [-0.248, 0.1255], [-0.252, 0.121], [-0.252, 0.0785]], 0.0365, 0.003); P(M.st, [[0.05, 0.079], [-0.168, 0.079], [-0.17, 0.046], [-0.162, 0.0365], [-0.084, 0.0365], [-0.078, 0.0475], [-0.05, 0.0525], [0.028, 0.0525], [0.046, 0.062]], 0.0315, 0.003); // Gehäuse oben und unten
    schiene(M.gr, 0.036, -0.556, 0.1255); E(M.ku, Array.from({ length: 8 }, (_, k) => { const a = ((k + 0.5) / 8) * Math.PI * 2; return [Math.cos(a) * 0.0285, 0.098 + Math.sin(a) * 0.0285]; }), -0.25, -0.56, 0.0025); for (let k = 0; k < 6; k++) { beid((s) => { B(M.sw, 0.001, 0.0078, 0.031, s * 0.0263, 0.098, -0.288 - k * 0.046, 0, 0.0004); B(M.sw, 0.001, 0.0066, 0.031, s * 0.0186, 0.0794, -0.288 - k * 0.046, 0, 0.0004, 0, s * 0.785); }); } // Handschutz mit Schlitzen
    D(M.st, [[0.0085, 0.54], [0.0096, 0.546], [0.0096, 0.7], [0.0082, 0.704], [0.0082, 0.738]], 0, 0.098); B(M.st, 0.023, 0.034, 0.028, 0, 0.1035, -0.586, 0, 0.003); B(M.st, 0.006, 0.018, 0.007, 0, 0.129, -0.586, 0, 0.0015); daempfer(M.st, 0.735, 0.8, 0.0128, 0.098); // Lauf, Gasblock, Feuerdämpfer
    magazin(M.ku, -0.16, -0.092, 0.05, 0.172, 0.062, 0.0255); griff(M.ku, 0.012, 0.056); abzug(-0.033, 0.0535);
    Z(M.st, 0.0145, 0.2, 0, 0.098, 0.15); Z(M.gr, 0.0176, 0.011, 0, 0.098, 0.058, 0.0176, 12); P(M.ku, [[0.115, 0.1165], [0.262, 0.1165], [0.272, 0.108], [0.272, 0], [0.262, -0.006], [0.246, -0.002], [0.176, 0.06], [0.115, 0.07]], 0.036, 0.005, 0, [[[0.196, 0.066], [0.252, 0.02], [0.252, 0.068]]]); P(M.gu, [[0.272, 0.113], [0.286, 0.109], [0.289, 0.05], [0.286, 0], [0.272, -0.004]], 0.037, 0.004); // Schubschaft mit Gummikappe
    B(M.st, 0.047, 0.0072, 0.0125, 0, 0.1215, 0.058, 0, 0.002); B(M.st, 0.012, 0.006, 0.03, 0, 0.1215, 0.042, 0, 0.001); // Ladehebel
    B(M.gr, 0.0225, 0.016, 0.056, 0, 0.1395, -0.064, 0, 0.002); D(M.st, [[0.0168, 0.032], [0.0168, 0.026], [0.0198, 0.026], [0.0206, 0.029], [0.0206, 0.038], [0.019, 0.041], [0.019, 0.088], [0.0216, 0.092], [0.0216, 0.107], [0.018, 0.107], [0.018, 0.1]], 0, 0.166, 34); K(M.gl, 0.0182, 0, 0.166, -0.1005); K(M.gl, 0.017, 0, 0.166, -0.0315, false); K(M.rot, 0.0011, 0, 0.166, -0.0309, false, 10); S.put(M.st, mbDreh([[0.0075, 0], [0.0075, 0.007], [0.006, 0.009], [0, 0.009]], 'y', 18), 0, 0.184, -0.064); W(M.st, 0.0072, 0.012, 0.024, 0.166, -0.064, 18); // Rotpunktvisier
    B(M.sw, 0.001, 0.0168, 0.058, 0.0182, 0.1035, -0.075, 0, 0.0004); V.B(M.bl, 0.001, 0.0115, 0.031, 0.0185, 0.1035, -0.063, 0, 0.0005); B(M.st, 0.0022, 0.016, 0.058, 0.0208, 0.0895, -0.075, 0, 0.0008, 0, 0.42); B(M.st, 0.0068, 0.015, 0.013, 0.0195, 0.107, -0.038, 0, 0.002); S.put(M.st, new THREE.CylinderGeometry(0.0052, 0.0052, 0.024, 14).rotateX(1.2), 0.0225, 0.1, -0.012); // Auswurf mit Klappe, Hülsenabweiser, Schliesshilfe
    for (const [z, y] of [[0.02, 0.0695], [-0.157, 0.0695], [-0.052, 0.067], [-0.012, 0.067]]) W(M.gr, 0.0034, 0.0328, 0, y, z, 12); B(M.st, 0.0026, 0.0042, 0.019, -0.0166, 0.0665, 0.004, 0.35, 0.0008); W(M.gr, 0.0045, 0.004, 0.0165, 0.0605, -0.07, 14); // Bolzen, Sicherung, Magazinhalter
    zweibein(-0.385, -0.66, 0.0595); return [0, 0.098, -0.8];
  },
  sniper({ B, W, D, P, L, K, beid, schiene, abzug, zweibein }, M, S, V) { // Repetierer mit Lochschaft, verstellbarer Wangenauflage und Schaftkappe, geriffeltem Lauf, Zielfernrohr auf Blockmontage
    L(M.ol, [[0.03, 0.0565, 0.05, 0.047], [0.16, 0.0555, 0.052, 0.049], [0.35, 0.0578, 0.044, 0.047], [0.48, 0.0605, 0.034, 0.041], [0.515, 0.0618, 0.026, 0.035]], { k: 3.4, n: 26 }); P(M.ol, [[-0.05, 0.0815], [0.042, 0.0815], [0.056, 0.097], [0.2, 0.1005], [0.352, 0.1005], [0.352, -0.042], [0.326, -0.044], [0.2, 0.004], [0.135, 0.01], [0.1, 0.028], [-0.05, 0.0305]], 0.0435, 0.0075, 0, [[[0.09, 0.079], [0.142, 0.082], [0.176, 0.072], [0.172, 0.046], [0.128, 0.034], [0.098, 0.045]]]); // Vorderschaft, Lochschaft
    L(M.ol, [[-0.05, 0.05, 0.046, 0.036], [-0.02, 0.0565, 0.044, 0.0345], [0.012, 0.0665, 0.046, 0.035], [0.042, 0.0775, 0.05, 0.036], [0.053, 0.081, 0.052, 0.0355]], { hoch: true, k: 2.8, n: 20 }); L(M.ku, [[-0.348, 0.118, 0.022, 0.029], [-0.3, 0.1235, 0.034, 0.0345], [-0.24, 0.1235, 0.034, 0.0345], [-0.2, 0.117, 0.02, 0.028]], { k: 2.4, n: 18 }); for (const z of [0.235, 0.315]) S.put(M.gr, new THREE.CylinderGeometry(0.0046, 0.0046, 0.02, 14), 0, 0.106, z); W(M.gr, 0.0078, 0.006, 0.0245, 0.0875, 0.275, 20); // Griff, Wangenauflage mit Stellrad
    P(M.gr, [[0.352, 0.1], [0.358, 0.1], [0.358, -0.042], [0.352, -0.042]], 0.0425, 0.0012); P(M.gu, [[0.358, 0.1015], [0.374, 0.098], [0.38, 0.03], [0.375, -0.041], [0.358, -0.0435]], 0.0435, 0.0045);
    D(M.st, [[0.0165, -0.052], [0.0195, -0.048], [0.0195, 0.186], [0.0175, 0.19]], 0, 0.08); B(M.st, 0.031, 0.006, 0.165, 0, 0.0292, -0.06, 0, 0.0015); const huelse = (m, f0, f1, r, a0, a1) => S.put(m, mbGitter(1, 10, (i, j) => { const a = lerp(a0, a1, j / 10); return [Math.cos(a) * r, 0.08 + Math.sin(a) * r, -lerp(f0, f1, i)]; }, true)); huelse(M.sw, 0.045, 0.122, 0.0197, 0.12, 1.35); huelse(M.bl, 0.045, 0.086, 0.0199, 0.2, 1.25); // Hülse mit Auswurf
    V.D(M.bl, [[0, -0.086], [0.0088, -0.084], [0.0104, -0.079], [0.0104, -0.05]], 0, 0.08, 22); V.put(M.bl, mbStab([0.013, 0.078, 0.004], [0.05, 0.051, 0.014], 0.0043, 12)); V.put(M.ku, mbDreh([[0, -0.0125], [0.0068, -0.0115], [0.0112, -0.004], [0.0115, 0.003], [0.007, 0.011], [0, 0.0125]], 'y', 20), 0.0565, 0.0465, 0.0158, 0, 0, 0.95); // Kammer mit Stengel
    D(M.st, [[0.0186, 0.186], [0.0186, 0.202], [0.015, 0.26], [0.0128, 0.33], [0.0118, 0.5], [0.0112, 0.815], [0.0096, 0.818], [0.0096, 0.834]], 0, 0.08); for (let k = 0; k < 6; k++) { const a = ((k + 0.5) / 6) * Math.PI * 2; B(M.sw, 0.0026, 0.0012, 0.36, Math.cos(a) * 0.01145, 0.08 + Math.sin(a) * 0.01145, -0.575, 0, 0.0004, 0, a - Math.PI / 2); } // Lauf mit Längsnuten
    D(M.gr, [[0.0095, 0.83], [0.0168, 0.83], [0.0182, 0.834], [0.0182, 0.926], [0.0168, 0.93], [0.0058, 0.93], [0.0058, 0.918], [0, 0.918]], 0, 0.08); beid((s) => { for (let k = 0; k < 3; k++) B(M.sw, 0.0042, 0.0165, 0.0125, s * 0.0166, 0.08, -0.853 - k * 0.0245, 0, 0.0012); }); // Mündungsbremse
    P(M.st, [[-0.068, 0.031], [-0.142, 0.031], [-0.142, -0.012], [-0.138, -0.016], [-0.068, -0.02]], 0.0265, 0.002); P(M.ku, [[-0.064, -0.0165], [-0.146, -0.0125], [-0.146, -0.0195], [-0.064, -0.0245]], 0.0295, 0.002); abzug(-0.018, 0.0305, 0.031); // Magazin, Abzug
    D(M.st, [[0.0186, -0.092], [0.0186, -0.1], [0.0208, -0.1], [0.0226, -0.097], [0.0226, -0.064], [0.0206, -0.057], [0.0158, -0.046], [0.0158, 0.165], [0.0172, 0.172], [0.0286, 0.214], [0.0298, 0.22], [0.0298, 0.32], [0.0268, 0.32], [0.0268, 0.31]], 0, 0.15, 40); K(M.gl, 0.0269, 0, 0.15, -0.3105, true, 32); K(M.gl, 0.0187, 0, 0.15, 0.0925, false, 28); for (let k = 0; k < 26; k++) { const a = (k / 26) * Math.PI * 2; B(M.gu, 0.002, 0.0014, 0.022, Math.cos(a) * 0.0227, 0.15 + Math.sin(a) * 0.0227, 0.08, 0, 0.0004, 0, a - Math.PI / 2); } // Zielfernrohr, Verstellring
    const turm = [[0.0138, 0], [0.0138, 0.006], [0.0116, 0.008], [0.0122, 0.01], [0.0122, 0.024], [0.0108, 0.0262], [0, 0.0262]]; S.put(M.st, mbDreh(turm, 'y', 26), 0, 0.1645, -0.06); S.put(M.st, mbDreh(turm, 'x', 26), 0.0145, 0.15, -0.06); W(M.st, 0.0122, 0.016, -0.0225, 0.15, -0.06, 26); S.put(M.ws, new THREE.BoxGeometry(0.0008, 0.006, 0.0008), 0, 0.1755, -0.0479); // Türme
    schiene(M.gr, 0.046, -0.176, 0.099); for (const z of [-0.012, -0.128]) { B(M.gr, 0.022, 0.028, 0.017, 0, 0.1215, z, 0, 0.002); D(M.gr, [[0.0158, -z - 0.0085], [0.0194, -z - 0.0085], [0.0202, -z - 0.007], [0.0202, -z + 0.007], [0.0194, -z + 0.0085], [0.0158, -z + 0.0085]], 0, 0.15, 30); beid((s) => { B(M.gr, 0.007, 0.011, 0.016, s * 0.0205, 0.15, z, 0, 0.0015); S.put(M.st, new THREE.CylinderGeometry(0.0024, 0.0024, 0.0125, 6), s * 0.0215, 0.15, z); }); } // Montage mit Ringen
    zweibein(-0.44, -0.7, 0.032, 0.02); S.put(M.st, new THREE.TorusGeometry(0.0085, 0.0016, 6, 18, Math.PI * 1.1).rotateZ(Math.PI * 0.95).rotateY(Math.PI / 2), 0, -0.012, 0.255); return [0, 0.08, -0.93];
  },
  schrotflinte({ B, W, D, P, E, L, beid, abzug }, M, S, V) { // Vorderschaftrepetierer mit Nussbaumholz
    P(M.st, [[0.05, 0.046], [0.05, 0.1], [0.038, 0.1125], [-0.192, 0.1125], [-0.2, 0.108], [-0.2, 0.046], [-0.186, 0.041], [0.036, 0.041]], 0.0375, 0.005); B(M.sw, 0.001, 0.023, 0.078, 0.0186, 0.088, -0.085, 0, 0.0004); B(M.bl, 0.001, 0.0185, 0.046, 0.0189, 0.088, -0.073, 0, 0.0006); W(M.me, 0.0088, 0.002, 0.0186, 0.0865, -0.111, 20); // Gehäuse, Auswurf mit Verschluss und Patrone
    B(M.st, 0.03, 0.01, 0.08, 0, 0.0385, -0.032, 0, 0.002); B(M.sw, 0.022, 0.001, 0.07, 0, 0.0406, -0.13, 0, 0.0004); W(M.rot, 0.0038, 0.0395, 0, 0.049, 0.018, 14); for (const z of [-0.012, -0.158]) W(M.gr, 0.0034, 0.0386, 0, 0.056, z, 14); // Abzugsgruppe, Ladeöffnung, Sicherung, Bolzen
    D(M.st, [[0.0142, 0.196], [0.0142, 0.215], [0.0118, 0.225], [0.0112, 0.4], [0.0112, 0.7], [0.0098, 0.702], [0.0092, 0.702], [0.0092, 0.692], [0, 0.692]], 0, 0.099); B(M.st, 0.0072, 0.0026, 0.49, 0, 0.1148, -0.449, 0, 0.0006); for (let k = 0; k < 11; k++) B(M.st, 0.0042, 0.0042, 0.007, 0, 0.1118, -0.215 - k * 0.0465, 0, 0.0006); S.put(M.me, new THREE.SphereGeometry(0.0025, 14, 10), 0, 0.1176, -0.69); // Lauf mit Laufschiene und Messingkorn
    D(M.st, [[0.0118, 0.196], [0.0118, 0.63], [0.0136, 0.632], [0.0142, 0.636], [0.0142, 0.652], [0.0125, 0.656], [0, 0.657]], 0, 0.0645); for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2; B(M.sw, 0.0012, 0.001, 0.016, Math.cos(a) * 0.0142, 0.0645 + Math.sin(a) * 0.0142, -0.644, 0, 0.0003, 0, a - Math.PI / 2); } E(M.st, [[-0.0145, 0.052], [0.0145, 0.052], [0.0155, 0.066], [0.0135, 0.1], [0.009, 0.111], [-0.009, 0.111], [-0.0135, 0.1], [-0.0155, 0.066]], -0.598, -0.612, 0.002); // Röhrenmagazin, Laufschelle
    L(M.ho, [[-0.376, 0.028, 0.127, 0.041], [-0.31, 0.0365, 0.112, 0.0405], [-0.23, 0.0465, 0.09, 0.0385], [-0.16, 0.0555, 0.067, 0.036], [-0.115, 0.059, 0.055, 0.0345], [-0.075, 0.066, 0.053, 0.0345], [-0.044, 0.0755, 0.0585, 0.0355]], { k: 2.3, n: 40, m: 32 }); L(M.gu, [[-0.396, 0.0268, 0.128, 0.0405], [-0.39, 0.027, 0.131, 0.0425], [-0.3765, 0.028, 0.1285, 0.0418]], { k: 2.3, n: 4, m: 32 }); for (let k = 0; k < 5; k++) B(M.sw, 0.0438, 0.006, 0.0065, 0, 0.066 - k * 0.0195, 0.3835, 0, 0.001); abzug(-0.028, 0.0345, 0.032); // Schaft, Gummikappe
    V.gruppe.position.set(0, 0.064, -0.36); V.put(M.ho, mbLoft([[-0.088, 0, 0.037, 0.039], [-0.079, -0.001, 0.0455, 0.048], [-0.04, -0.001, 0.0465, 0.049], [0.05, -0.001, 0.0465, 0.049], [0.078, 0, 0.043, 0.0455], [0.09, 0.001, 0.034, 0.0365]], { k: 2.4, n: 24, m: 30 })); for (let k = 0; k < 9; k++) V.put(M.sw, mbLoft([[0, -0.001, 0.0471, 0.0496], [0.0024, -0.001, 0.0471, 0.0496]], { k: 2.4, n: 1, m: 30 }), 0, 0, 0.052 - k * 0.0125); for (const s of [-1, 1]) V.put(M.st, mbQuader(0.0022, 0.007, 0.11, 0.0006), s * 0.0135, 0.002, 0.13); // Pumpe mit Rillen und Schubstangen (bewegt sich beim Repetieren)
    return [0, 0.095, -0.73];
  },
  emp({ B, Z, W, D, P, E, R, beid, abzug, griff }, M, S, V) { // EMP-Gewehr: kantiges Gehäuse, Kondensatoren mit Leuchtringen, Kupferspule im Achtkant-Emitter, Ladeanzeige (zeigt die Ladungen)
    P(M.ku, [[0.046, 0.03], [0.05, 0.1], [0.036, 0.122], [-0.02, 0.13], [-0.3, 0.13], [-0.325, 0.118], [-0.325, 0.04], [-0.3, 0.024], [-0.1, 0.024], [-0.075, 0.036], [0.02, 0.036]], 0.062, 0.006); P(M.gr, [[0.03, 0.126], [-0.015, 0.142], [-0.28, 0.142], [-0.3, 0.128]], 0.046, 0.004); for (let k = 0; k < 9; k++) B(M.st, 0.05, 0.03, 0.0042, 0, 0.1465, 0.004 - k * 0.0115, 0, 0.0012); B(M.st, 0.008, 0.012, 0.16, 0, 0.148, -0.205, 0, 0.002); // Gehäuse, Deckel, Kühlrippen
    beid((s) => { P(M.st, [[0.02, 0.062], [0.012, 0.106], [-0.06, 0.112], [-0.075, 0.1], [-0.075, 0.056]], 0.006, 0.002, s * 0.033); for (let k = 0; k < 3; k++) { const z = -0.112 - k * 0.058; Z(M.st, 0.0165, 0.05, s * 0.036, 0.078, z, 0.0165, 24); Z(M.glut, 0.0169, 0.0035, s * 0.036, 0.078, z - 0.012, 0.0169, 24); Z(M.kf, 0.0168, 0.006, s * 0.036, 0.078, z + 0.017, 0.0168, 24); } R(M.glut, [[s * 0.036, 0.058, -0.085], [s * 0.041, 0.05, -0.12], [s * 0.041, 0.046, -0.25], [s * 0.05, 0.05, -0.32], [s * 0.058, 0.056, -0.36]], 0.0026, 40, 8); }); // Seitenplatten, Kondensatoren, Leitungen
    { const o = (r, h = 1.06) => Array.from({ length: 8 }, (_, k) => { const a = ((k + 0.5) / 8) * Math.PI * 2; return [Math.cos(a) * r, 0.08 + Math.sin(a) * r * h]; }); E(M.ku, o(0.07), -0.318, -0.345, 0.004); E(M.st, o(0.052), -0.34, -0.375, 0.003); E(M.ku, o(0.078), -0.37, -0.4, 0.005); for (let k = 0; k < 7; k++) S.put(M.kf, new THREE.TorusGeometry(0.0555, 0.0032, 8, 40), 0, 0.08, -0.344 - k * 0.0045); beid((s) => { for (const q of [-1, 1]) B(M.st, 0.012, 0.012, 0.075, s * 0.05, 0.08 + q * 0.053, -0.435, 0, 0.003, 0, s * q * 0.785); }); E(M.ku, o(0.076), -0.45, -0.476, 0.004);
      D(M.st, [[0.0675, 0.474], [0.0675, 0.479], [0.062, 0.483], [0.054, 0.479], [0.03, 0.452], [0.012, 0.446], [0.012, 0.47], [0.006, 0.478], [0, 0.479]], 0, 0.08, 40); V.put(M.glut, new THREE.TorusGeometry(0.0565, 0.0036, 10, 48), 0, 0.08, -0.4795); V.put(M.glut, new THREE.TorusGeometry(0.0345, 0.0022, 8, 40), 0, 0.08, -0.459); V.put(M.glut, new THREE.SphereGeometry(0.0068, 16, 12), 0, 0.08, -0.4775); D(M.st, [[0.018, 0.398], [0.018, 0.452]], 0, 0.08, 20); for (let k = 0; k < 9; k++) S.put(M.kf, new THREE.TorusGeometry(0.0205, 0.0026, 8, 30), 0, 0.08, -0.402 - k * 0.0056); } // Emitter: Spule, Schüssel, Leuchtringe
    griff(M.ku, 0.004, 0.036, 0.095, 0.3); abzug(-0.044, 0.036); P(M.ku, [[0.04, 0.112], [0.25, 0.108], [0.268, 0.096], [0.268, -0.004], [0.25, -0.01], [0.15, 0.036], [0.04, 0.05]], 0.04, 0.005, 0, [[[0.09, 0.088], [0.235, 0.086], [0.235, 0.028], [0.165, 0.058], [0.09, 0.066]]]); P(M.gu, [[0.268, 0.1], [0.282, 0.096], [0.285, 0.045], [0.282, -0.004], [0.268, -0.008]], 0.041, 0.004); W(M.st, 0.008, 0.044, 0, 0.081, 0.042, 20);
    const la = (V.ladung = new THREE.Group()); for (let k = 0; k < 3; k++) { const q = new THREE.Mesh(new THREE.BoxGeometry(0.0015, 0.011, 0.013), M.glut); q.position.set(0.0368, 0.085, -0.004 - k * 0.0185); la.add(q); } B(M.sw, 0.0012, 0.018, 0.062, 0.0362, 0.085, -0.0225, 0, 0.0005); return [0, 0.08, -0.49];
  },
  g36(T, M, S, V) { return GUN_BAU.g36c(T, M, S, V, false); },
  g36c({ B, W, D, P, K, beid, schiene, abzug, griff, daempfer }, M, S, V, kurz) { // G36: Kunststoffgehäuse, durchscheinendes Magazin mit Patronen, Klappschaft; lang mit Tragegriff und Optik, kurz (G36C) mit Schiene
    const c = kurz !== false, La = c ? 0.17 : 0.27, ze = -0.23 - La;
    P(M.ku, [[0.072, 0.064], [0.076, 0.108], [0.066, 0.12], [-0.2, 0.124], [-0.232, 0.118], [-0.232, 0.066], [-0.158, 0.062], [-0.154, 0.05], [-0.078, 0.05], [-0.072, 0.062]], 0.0445, 0.005); P(M.ku, [[-0.228, 0.119], [ze + 0.03, 0.115], [ze + 0.012, 0.106], [ze + 0.012, 0.074], [ze + 0.03, 0.062], [-0.228, 0.06]], 0.046, 0.007); // Gehäuse, Handschutz
    for (let k = 0; k < (c ? 3 : 5); k++) beid((s) => { B(M.sw, 0.0012, 0.014, 0.03, s * 0.0229, 0.0935, -0.256 - k * 0.046, 0, 0.0005); }); B(M.sw, 0.03, 0.001, La - 0.06, 0, 0.0597, -0.23 - La / 2, 0, 0.0004); beid((s) => B(M.gr, 0.0014, 0.005, 0.2, s * 0.0223, 0.111, -0.09, 0, 0.0005));
    D(M.st, [[0.0092, -ze - 0.02], [0.0092, -ze + (c ? 0.115 : 0.17)]], 0, 0.095); B(M.st, 0.018, 0.03, 0.022, 0, 0.102, ze - 0.012, 0, 0.003); daempfer(M.st, -ze + (c ? 0.105 : 0.16), -ze + (c ? 0.16 : 0.22), 0.0118, 0.095); // Lauf, Gasblock, Feuerdämpfer
    if (c) { schiene(M.gr, 0.05, -0.2, 0.121); for (const z of [0.036, ze + 0.05]) { B(M.st, 0.018, 0.012, 0.012, 0, z > 0 ? 0.13 : 0.121, z, 0, 0.0015); beid((s) => B(M.st, 0.0028, 0.014, 0.01, s * 0.0072, z > 0 ? 0.142 : 0.133, z, 0, 0.0008)); B(M.st, 0.0022, 0.012, 0.0022, 0, z > 0 ? 0.14 : 0.131, z, 0, 0.0005); } } // Schiene, Kimme, Korn
    else { P(M.ku, [[0.048, 0.118], [0.042, 0.166], [0.028, 0.182], [-0.15, 0.186], [-0.17, 0.178], [-0.176, 0.12], [-0.15, 0.12], [-0.142, 0.142], [0.006, 0.142], [0.016, 0.118]], 0.03, 0.005); D(M.ku, [[0.0128, -0.046], [0.0128, -0.052], [0.0165, -0.052], [0.018, -0.046], [0.018, -0.02], [0.0165, -0.01], [0.0165, 0.13], [0.0195, 0.138], [0.0195, 0.178], [0.0165, 0.178], [0.0165, 0.17]], 0, 0.186, 32); K(M.gl, 0.0166, 0, 0.186, -0.1705); K(M.gl, 0.013, 0, 0.186, 0.0465, false); B(M.st, 0.012, 0.009, 0.05, 0, 0.2045, -0.07, 0, 0.002); } // Tragegriff mit Optik
    { const e = (t, u) => [lerp(-0.15 - 0.034 * t * t, -0.084 - 0.026 * t * t, u), 0.06 - 0.168 * t], A = [...Array.from({ length: 11 }, (_, i) => e(i / 10, 0)), ...Array.from({ length: 11 }, (_, i) => e(1 - i / 10, 1))]; P(M.ra, A, 0.0265, 0.002); for (let k = 0; k < 13; k++) { const [z, y] = e(0.05 + k * 0.071, 0.5), x = (k % 2 ? 1 : -1) * 0.0042; S.put(M.me, mbDreh([[0, -0.0245], [0.0046, -0.0245], [0.0047, -0.022], [0.0047, 0.01], [0.0032, 0.0135], [0.0032, 0.0165]], 'z', 10), x, y, z, 0.1 + k * 0.012); S.put(M.kf, mbDreh([[0.0031, 0.0165], [0.0026, 0.022], [0.001, 0.0275], [0, 0.028]], 'z', 10), x, y, z, 0.1 + k * 0.012); } P(M.ku, [e(0.97, -0.05), e(1.04, -0.05), e(1.04, 1.05), e(0.97, 1.05)], 0.0305, 0.0015); for (const t of [0.4, 0.72]) beid((s) => { const [z, y] = e(t, 0.5); W(M.ku, 0.0055, 0.003, s * 0.0143, y, z, 14); }); } // Magazin mit sichtbaren Patronen und Kupplungsnoppen
    griff(M.ku, 0.026, 0.066, 0.108, 0.3); abzug(-0.024, 0.0625, 0.034, M.ku); beid((s) => B(M.ws, 0.0008, 0.0022, 0.009, s * 0.0225, 0.074, 0.03, 0.5, 0.0002)); beid((s) => W(M.st, 0.0068, 0.0028, s * 0.0232, 0.074, 0.018, 18));
    P(M.ku, [[0.08, 0.117], [0.292, 0.112], [0.306, 0.1], [0.306, 0.008], [0.292, 0], [0.262, 0.004], [0.08, 0.066]], 0.031, 0.005, 0, [[[0.112, 0.1], [0.272, 0.096], [0.278, 0.088], [0.278, 0.036], [0.262, 0.03], [0.112, 0.078]]]); P(M.gu, [[0.306, 0.108], [0.317, 0.104], [0.319, 0.05], [0.317, 0.004], [0.306, 0]], 0.032, 0.0035); W(M.st, 0.0062, 0.048, -0.002, 0.094, 0.074, 18); // Klappschaft
    B(M.sw, 0.001, 0.014, 0.05, 0.0222, 0.099, -0.09, 0, 0.0004); V.B(M.bl, 0.001, 0.0095, 0.026, 0.0225, 0.099, -0.08, 0, 0.0004); B(M.st, 0.05, 0.005, 0.008, 0, c ? 0.1175 : 0.134, -0.132, 0, 0.0015); // Auswurf, Ladehebel
    return [0, 0.095, ze - (c ? 0.16 : 0.22)];
  },
  akm({ B, Z, W, D, P, R, L, K, beid, abzug, magazin }, M, S, V) { // AKM: Blechgehäuse mit Rippendeckel, rotes Schichtholz, Gasrohr, stark gebogenes Blechmagazin, schräge Mündung
    P(M.st, [[0.07, 0.066], [0.07, 0.106], [-0.225, 0.106], [-0.225, 0.07], [-0.2, 0.0625], [0.06, 0.0605]], 0.0345, 0.002); const deckel = (f0, f1, r, m = M.st) => S.put(m, mbGitter(1, 14, (i, j) => { const a = (j / 14) * Math.PI; return [Math.cos(a) * r, 0.1045 + Math.sin(a) * r * 1.12, -lerp(f0, f1, i)]; }, true)); deckel(-0.066, 0.158, 0.0162); for (let k = 0; k < 6; k++) deckel(-0.03 + k * 0.026, -0.024 + k * 0.026, 0.0169); S.put(M.st, mbLoft([[-0.0705, 0.1045, 0.0362, 0.0324], [-0.066, 0.1045, 0.0362, 0.0324]], { k: 2, n: 1 })); // Gehäuse, Deckel mit Rippen
    P(M.st, [[-0.155, 0.104], [-0.165, 0.128], [-0.21, 0.13], [-0.225, 0.122], [-0.225, 0.104]], 0.03, 0.003); P(M.st, [[-0.165, 0.1285], [-0.172, 0.1335], [-0.222, 0.1305], [-0.222, 0.127]], 0.012, 0.001); B(M.st, 0.014, 0.008, 0.003, 0, 0.1365, -0.169, 0, 0.0008); // Visierblock mit Kimme
    L(M.ro, [[0.222, 0.0795, 0.039, 0.035], [0.232, 0.0787, 0.0435, 0.041], [0.27, 0.0778, 0.0455, 0.0455], [0.32, 0.0776, 0.046, 0.0465], [0.372, 0.0792, 0.0415, 0.0425], [0.386, 0.0805, 0.034, 0.035]], { k: 2.3, n: 22, m: 30 }); L(M.ro, [[0.226, 0.1195, 0.0245, 0.0275], [0.235, 0.1205, 0.028, 0.031], [0.3, 0.121, 0.0285, 0.0315], [0.364, 0.1205, 0.0275, 0.0305], [0.374, 0.12, 0.023, 0.026]], { k: 2.2, n: 14, m: 26 }); B(M.st, 0.036, 0.052, 0.009, 0, 0.0985, -0.388, 0, 0.003); beid((s) => { for (let k = 0; k < 2; k++) B(M.sw, 0.001, 0.005, 0.034, s * 0.0162, 0.121, -0.272 - k * 0.05, 0, 0.0004); }); // Handschutz
    D(M.st, [[0.0115, 0.385], [0.0098, 0.41], [0.0095, 0.6], [0.0095, 0.622]], 0, 0.09); D(M.st, [[0.0092, 0.372], [0.0092, 0.462], [0.0105, 0.464], [0.0105, 0.478], [0, 0.479]], 0, 0.1235); P(M.st, [[-0.43, 0.084], [-0.43, 0.102], [-0.452, 0.132], [-0.478, 0.132], [-0.478, 0.114], [-0.462, 0.084]], 0.0215, 0.003); Z(M.st, 0.0026, 0.24, 0, 0.0755, -0.49, 0.0026, 10); // Lauf, Gasrohr, Gasblock, Putzstock
    P(M.st, [[-0.556, 0.08], [-0.556, 0.101], [-0.565, 0.112], [-0.585, 0.112], [-0.594, 0.101], [-0.594, 0.08]], 0.021, 0.003); beid((s) => R(M.st, [[s * 0.007, 0.11, -0.575], [s * 0.0092, 0.122, -0.575], [s * 0.006, 0.1325, -0.575]], 0.0022, 12, 6)); S.put(M.st, new THREE.CylinderGeometry(0.0014, 0.0018, 0.022, 10), 0, 0.12, -0.575); S.put(M.st, new THREE.CylinderGeometry(0.0132, 0.0132, 0.034, 24, 1, false).rotateX(Math.PI / 2), 0, 0.09, -0.627);
    { const q = new THREE.CylinderGeometry(0.0132, 0.0132, 0.03, 26, 4), A = q.attributes.position; for (let i = 0; i < A.count; i++) if (A.getY(i) < -0.0149) A.setY(i, -0.015 + (A.getZ(i) + 0.0132) * 0.42); q.rotateX(Math.PI / 2); q.computeVertexNormals(); S.put(M.st, q, 0, 0.09, -0.6415); } K(M.sw, 0.006, 0, 0.0868, -0.6528, true, 18); // Korn mit Schutzbacken, schräge Mündung
    magazin(M.st, -0.156, -0.088, 0.0635, 0.176, 0.088, 0.0262, [[0.12, 0.26], [0.44, 0.56], [0.74, 0.88]]); abzug(-0.03, 0.0605, 0.033); B(M.st, 0.0024, 0.013, 0.1, 0.0184, 0.0855, -0.052, 0.05, 0.0008); W(M.st, 0.0052, 0.005, 0.0192, 0.0815, 0.0, 14); B(M.sw, 0.001, 0.012, 0.06, 0.0174, 0.099, -0.1, 0, 0.0004); V.B(M.bl, 0.001, 0.0085, 0.036, 0.0177, 0.099, -0.09, 0, 0.0004); V.put(M.st, mbStab([0.016, 0.0985, -0.068], [0.036, 0.0985, -0.068], 0.0036, 12)); for (const z of [-0.012, -0.045]) W(M.gr, 0.003, 0.0358, 0, 0.0755, z, 12); // Magazin, Sicherungshebel, Verschluss mit Ladegriff, Nieten
    L(M.ro, [[-0.063, 0.021, 0.042, 0.027], [-0.035, 0.0285, 0.0385, 0.0295], [0, 0.0415, 0.0395, 0.0305], [0.03, 0.0535, 0.043, 0.031], [0.0375, 0.0562, 0.043, 0.03]], { hoch: true, k: 2.5, n: 20 }); L(M.ro, [[-0.334, 0.0215, 0.117, 0.037], [-0.29, 0.0305, 0.108, 0.0385], [-0.2, 0.0525, 0.074, 0.0365], [-0.12, 0.0735, 0.048, 0.034], [-0.066, 0.0845, 0.0405, 0.0335]], { k: 2.4, n: 30, m: 30 }); L(M.st, [[-0.339, 0.0212, 0.115, 0.0355], [-0.3335, 0.0215, 0.1195, 0.0385]], { k: 2.4, n: 2, m: 30 }); // Griff und Holzschaft mit Stahlkappe
    return [0, 0.09, -0.655];
  },
  mp7({ B, Z, W, D, P, L, beid, schiene, abzug, daempfer }, M, S, V) { // MP7: kompakt, Magazin im Griff, Klappgriff vorne, Schubschaft auf zwei Stangen
    P(M.ku, [[0.07, 0.066], [0.072, 0.108], [0.06, 0.122], [-0.165, 0.122], [-0.186, 0.112], [-0.19, 0.072], [-0.176, 0.058], [-0.07, 0.056], [-0.03, 0.062]], 0.0445, 0.006); schiene(M.gr, 0.052, -0.176, 0.1205); D(M.st, [[0.0088, 0.18], [0.0088, 0.226]], 0, 0.09); daempfer(M.st, 0.222, 0.27, 0.0112, 0.09); // Gehäuse, Schiene, Lauf
    L(M.ku, [[-0.066, 0.004, 0.052, 0.03], [-0.03, 0.0095, 0.047, 0.0315], [0.02, 0.0195, 0.047, 0.032], [0.05, 0.0258, 0.049, 0.0325], [0.058, 0.0274, 0.05, 0.032]], { hoch: true, k: 3.2, n: 22 }); P(M.st, [[0.008, -0.055], [0.05, -0.058], [0.0625, -0.112], [0.0195, -0.11]], 0.0225, 0.002); P(M.ku, [[0.016, -0.108], [0.067, -0.1105], [0.069, -0.1185], [0.0175, -0.116]], 0.0275, 0.002); beid((s) => { for (let k = 0; k < 7; k++) B(M.gu, 0.0012, 0.0026, 0.03, s * 0.0157, 0.03 - k * 0.0085, 0.0135 + k * 0.0021, 0.2, 0.0005); }); // Griff mit Magazin
    abzug(-0.047, 0.058, 0.033, M.ku); L(M.ku, [[-0.06, -0.146, 0.034, 0.026], [-0.045, -0.1465, 0.028, 0.0245], [-0.01, -0.149, 0.027, 0.0245], [0.012, -0.151, 0.0285, 0.025], [0.02, -0.1515, 0.025, 0.023]], { hoch: true, k: 2.4, n: 18 }); for (let k = 0; k < 4; k++) S.put(M.sw, mbLoft([[0.034 - 0.06 + k * 0.012, -0.1478 - k * 0.0007, 0.0276, 0.0251], [0.0357 - 0.06 + k * 0.012, -0.1478 - k * 0.0007, 0.0276, 0.0251]], { hoch: true, k: 2.4, n: 1 })); // Klappgriff
    beid((s) => Z(M.st, 0.0048, 0.13, s * 0.0155, 0.081, 0.125, 0.0048, 14)); P(M.ku, [[0.172, 0.108], [0.186, 0.11], [0.196, 0.104], [0.199, 0.062], [0.196, 0.028], [0.184, 0.024], [0.172, 0.03]], 0.044, 0.005); P(M.gu, [[0.197, 0.103], [0.204, 0.098], [0.206, 0.062], [0.204, 0.032], [0.197, 0.028]], 0.04, 0.0025);
    B(M.sw, 0.001, 0.015, 0.046, 0.0222, 0.1, -0.058, 0, 0.0004); V.B(M.bl, 0.001, 0.0105, 0.027, 0.0225, 0.1, -0.05, 0, 0.0004); beid((s) => { W(M.st, 0.0056, 0.0026, s * 0.0232, 0.072, 0.012, 16); B(M.st, 0.0024, 0.004, 0.016, s * 0.0236, 0.0705, 0.006, 0.4, 0.0008); for (let k = 0; k < 4; k++) B(M.sw, 0.0012, 0.003, 0.022, s * 0.0222, 0.076 + k * 0.007, -0.15, 0, 0.0004); }); B(M.ku, 0.036, 0.008, 0.012, 0, 0.1145, 0.076, 0, 0.002); for (const z of [0.038, -0.162]) { B(M.st, 0.016, 0.007, 0.012, 0, 0.1305, z, 0, 0.001); beid((s) => B(M.st, 0.0024, 0.012, 0.008, s * 0.0062, 0.1385, z, 0, 0.0006)); } // Auswurf, Sicherung, Kühlschlitze, Klappvisier
    return [0, 0.09, -0.275];
  },
  mp5({ B, W, D, P, L, beid, abzug, griff, magazin }, M, S, V) { // MP5: Blechgehäuse mit Spannhebelrohr, schmaler Handschutz, gebogenes Magazin, fester Schaft, Trommelvisier
    P(M.st, [[0.075, 0.074], [0.075, 0.108], [0.066, 0.118], [-0.21, 0.118], [-0.215, 0.112], [-0.215, 0.078], [-0.2, 0.0705], [0.06, 0.0705]], 0.034, 0.005); beid((s) => { for (const [y, l, z] of [[0.108, 0.2, -0.08], [0.0855, 0.09, -0.15]]) B(M.st, 0.0018, 0.0042, l, s * 0.0174, y, z, 0, 0.0008); }); P(M.st, [[-0.132, 0.072], [-0.082, 0.072], [-0.078, 0.052], [-0.134, 0.05]], 0.0305, 0.002); // Gehäuse mit Sicken, Magazinschacht
    D(M.st, [[0.0098, 0.205], [0.0098, 0.318], [0.0085, 0.322], [0, 0.323]], 0, 0.1255, 22); S.put(M.st, mbStab([-0.006, 0.1255, -0.262], [-0.031, 0.1375, -0.262], 0.0036, 12)); S.put(M.ku, new THREE.CapsuleGeometry(0.0058, 0.01, 4, 12), -0.035, 0.1395, -0.262, 0, 0, 1.12); L(M.ku, [[0.214, 0.0895, 0.04, 0.036], [0.225, 0.088, 0.046, 0.044], [0.275, 0.0865, 0.048, 0.047], [0.324, 0.0885, 0.043, 0.043], [0.334, 0.0895, 0.036, 0.036]], { k: 2.5, n: 20, m: 28 }); for (let k = 0; k < 7; k++) beid((s) => B(M.gu, 0.0016, 0.0024, 0.078, s * 0.0229, 0.099 - k * 0.0052, -0.276, 0, 0.0005)); // Spannhebelrohr, Handschutz
    D(M.st, [[0.0085, 0.33], [0.0085, 0.392], [0.0098, 0.394], [0.0098, 0.402], [0.0084, 0.404], [0.0084, 0.416], [0.0046, 0.416], [0.0046, 0.408], [0, 0.408]], 0, 0.09); P(M.st, [[-0.322, 0.082], [-0.322, 0.128], [-0.342, 0.128], [-0.342, 0.082]], 0.022, 0.003); S.put(M.st, new THREE.TorusGeometry(0.0128, 0.0026, 8, 28), 0, 0.1425, -0.332); B(M.st, 0.0024, 0.018, 0.0026, 0, 0.136, -0.332, 0, 0.0005); // Lauf mit Nocken, Korn im Ring
    B(M.st, 0.02, 0.012, 0.024, 0, 0.122, 0.036, 0, 0.002); S.put(M.st, mbDreh([[0.0112, 0], [0.0125, 0.003], [0.0125, 0.012], [0.0105, 0.0145], [0, 0.0145]], 'y', 20), 0, 0.127, 0.036, 0.35); for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2 + 0.4; S.put(M.sw, new THREE.CircleGeometry(0.0016, 10), Math.sin(a) * 0.0127, 0.1345, 0.036 + Math.cos(a) * 0.0127, 0, a); } // Trommelvisier
    magazin(M.st, -0.129, -0.086, 0.066, 0.158, 0.046, 0.0225, [[0.3, 0.7]]); griff(M.ku, 0.022, 0.071, 0.104, 0.26, 0.031, 0.043); P(M.ku, [[0.066, 0.0745], [0.066, 0.05], [-0.056, 0.055], [-0.06, 0.0745]], 0.0345, 0.004); abzug(-0.026, 0.0555, 0.032, M.ku); beid((s) => { B(M.st, 0.0026, 0.0046, 0.02, s * 0.0186, 0.0655, 0.008, 0.45, 0.001); for (let k = 0; k < 3; k++) B(k ? M.rot : M.ws, 0.0007, 0.0024, 0.0024, s * 0.0174, 0.0595 + k * 0.0052, 0.028 - k * 0.002, 0, 0.0002); }); // Magazin, Griffstück, Sicherung mit Marken
    L(M.ku, [[-0.292, 0.0545, 0.094, 0.034], [-0.27, 0.0575, 0.09, 0.0345], [-0.2, 0.073, 0.064, 0.0325], [-0.13, 0.086, 0.042, 0.031], [-0.078, 0.091, 0.034, 0.032], [-0.07, 0.092, 0.036, 0.034]], { k: 2.9, n: 28, m: 28 }); L(M.gu, [[-0.302, 0.054, 0.09, 0.031], [-0.297, 0.0542, 0.096, 0.035], [-0.2915, 0.0545, 0.0955, 0.035]], { k: 2.9, n: 3, m: 28 });
    B(M.sw, 0.001, 0.015, 0.05, 0.0171, 0.0985, -0.07, 0, 0.0004); V.B(M.bl, 0.001, 0.0105, 0.03, 0.0174, 0.0985, -0.062, 0, 0.0004); return [0, 0.09, -0.42];
  },
  mg34({ B, W, D, P, L, beid, abzug, griff }, M, S, V) { // MG34: runder Laufmantel mit Kühllöchern, Gurttrommel links, ausgeklapptes Zweibein, Kunstholz-Kolben
    D(M.st, [[0.02, -0.086], [0.0255, -0.08], [0.0262, 0.02], [0.0262, 0.2], [0.0238, 0.21]], 0, 0.1, 34); B(M.st, 0.046, 0.05, 0.2, 0, 0.078, -0.03, 0, 0.004); P(M.st, [[0.06, 0.112], [0.05, 0.13], [-0.14, 0.13], [-0.158, 0.122], [-0.158, 0.105]], 0.05, 0.004); W(M.st, 0.0052, 0.058, 0, 0.1195, -0.148, 16); B(M.st, 0.012, 0.007, 0.06, 0, 0.1335, -0.03, 0, 0.002); // Gehäuse, Deckel
    D(M.st, [[0.0232, 0.205], [0.0232, 0.655], [0.0245, 0.657], [0.0245, 0.672], [0.021, 0.676]], 0, 0.1, 34); for (let k = 0; k < 11; k++) for (let j = 0; j < 7; j++) { const a = ((j + (k % 2) * 0.5) / 7) * Math.PI * 2, q = new THREE.CircleGeometry(0.0062, 14).rotateY(Math.PI / 2).translate(0.0235, 0, 0).rotateZ(a); S.put(M.sw, q, 0, 0.1, -0.235 - k * 0.037); } // Laufmantel mit Löchern
    D(M.gr, [[0.0105, 0.668], [0.0105, 0.75], [0.014, 0.755], [0.021, 0.79], [0.0215, 0.802], [0.0185, 0.802], [0.0085, 0.765], [0, 0.765]], 0, 0.1, 28); P(M.st, [[-0.615, 0.121], [-0.622, 0.152], [-0.632, 0.152], [-0.642, 0.121]], 0.005, 0.0012); P(M.st, [[-0.14, 0.13], [-0.146, 0.153], [-0.154, 0.153], [-0.166, 0.13]], 0.014, 0.0015); // Mündungstrichter, Korn, Visier
    S.put(M.gr, mbDreh([[0, -0.026], [0.054, -0.026], [0.06, -0.022], [0.06, 0.022], [0.054, 0.026], [0, 0.026]], 'x', 34), -0.052, 0.056, -0.075); for (const r of [0.046, 0.034, 0.02]) S.put(M.st, new THREE.TorusGeometry(r, 0.0016, 6, 36).rotateY(Math.PI / 2), -0.0782, 0.056, -0.075); S.put(M.st, mbDreh([[0.011, 0], [0.011, 0.004], [0.007, 0.006], [0, 0.006]], 'x', 16), -0.0785, 0.056, -0.075, 0, Math.PI); for (let k = 0; k < 7; k++) { const x = -0.028 - k * 0.0042, y = 0.112 + Math.sin(k * 0.5) * 0.007 - k * 0.0012; S.put(M.me, new THREE.CylinderGeometry(0.0042, 0.0042, 0.04, 10).rotateX(Math.PI / 2), x, y, -0.078); S.put(M.kf, new THREE.ConeGeometry(0.0036, 0.017, 10).rotateX(-Math.PI / 2), x, y, -0.1065); } // Gurttrommel, Patronen im Zuführer
    beid((s) => { S.put(M.st, mbStab([s * 0.012, 0.079, -0.575], [s * 0.076, -0.112, -0.615], 0.0052, 12)); S.put(M.st, mbStab([s * 0.03, 0.026, -0.586], [s * 0.076, -0.112, -0.615], 0.0068, 12)); P(M.st, [[-0.6, -0.106], [-0.63, -0.106], [-0.624, -0.124], [-0.606, -0.124]], 0.016, 0.0015, s * 0.0785); }); D(M.st, [[0.0232, 0.56], [0.0275, 0.562], [0.0275, 0.59], [0.0232, 0.592]], 0, 0.1, 30); B(M.st, 0.03, 0.014, 0.022, 0, 0.0785, -0.576, 0, 0.002); // Zweibein
    griff(M.ku, 0.036, 0.06, 0.1, 0.36, 0.03, 0.042); abzug(-0.018, 0.055, 0.032); D(M.st, [[0.0175, -0.13], [0.0175, -0.082]], 0, 0.099, 26); L(M.ku, [[-0.365, 0.047, 0.118, 0.034], [-0.33, 0.052, 0.112, 0.0365], [-0.25, 0.069, 0.08, 0.037], [-0.17, 0.087, 0.05, 0.038], [-0.112, 0.096, 0.043, 0.041]], { k: 2.5, n: 28, m: 30 }); P(M.st, [[0.363, 0.107], [0.369, 0.107], [0.369, -0.013], [0.363, -0.013]], 0.035, 0.0015); V.put(M.st, mbStab([0.022, 0.088, 0.005], [0.048, 0.082, 0.005], 0.0045, 12)); V.put(M.st, new THREE.SphereGeometry(0.0075, 14, 10), 0.05, 0.0815, 0.005);
    return [0, 0.1, -0.81];
  },
};

// Baut die Waffe id in die Gruppe g. F = Werkstoff der Seltenheit, er ersetzt je Waffe einen bestimmten Werkstoff. Ohne F: ab Werk.
const FARBTEIL = { pistole: 'sl', schrotflinte: 'ho', sniper: 'ol', akm: 'ro', mg: 'ku', g36: 'ku', g36c: 'ku', mp5: 'ku', mp7: 'ku', mg34: 'ku' };
export function batWaffe(id, g, F = null) {
  const M = F ? { ...gunMat(), [FARBTEIL[id]]: F } : gunMat(), S = mbSammler(), W = mbSammler(), V = Object.assign(gunWerk(W, M), { put: W.put, gruppe: new THREE.Group() });
  const muendung = GUN_BAU[id](gunWerk(S, M), M, S, V); S.fertig(g); W.fertig(V.gruppe); g.add(V.gruppe); if (V.ladung) g.add(V.ladung);
  return { muendung, schieber: V.gruppe, ladung: V.ladung };
}

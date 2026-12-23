// Kleine Starrkörper-Physik: Quader und Kugeln, Reibung, Stapel, Seile, Schlafen, Strahlen.
// Körper mit masse 0 stehen fest. Drehachsen stehen als Spalten in k.R (9 Zahlen).
import { Vector3, Quaternion, Matrix4 } from '../lib/three.module.min.js';

const H = 1 / 60, RUNDEN = 14, SPIEL = 0.004, V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
const _m = new Matrix4(), _q = new Quaternion(), _a = V(), _b = V();
let naechsteNr = 1;

export class Koerper {
  constructor({ form = 'quader', halb = [0.5, 0.5, 0.5], radius = 0.5, pos = [0, 0, 0], dreh = null, masse = 1, reibung = 0.6, prall = 0.1, gruppe = 0, schlaf = true, durchlaessig = false, ...rest }) {
    this.nr = naechsteNr++;
    this.form = form; this.halb = form === 'kugel' ? [radius, radius, radius] : [...halb]; this.radius = radius;
    this.pos = V(...pos); this.quat = new Quaternion(); if (dreh) dreh.isQuaternion ? this.quat.copy(dreh) : _setzeEuler(this.quat, dreh);
    this.altPos = this.pos.clone(); this.altQuat = this.quat.clone(); this.start = this.pos.clone(); this.marke = this.pos.clone();
    this.v = V(); this.w = V(); this.R = new Float64Array(9); this.I = new Float64Array(9); this.kasten = new Float64Array(6);
    this.reibung = reibung; this.prall = prall; this.gruppe = gruppe; this.durchlaessig = durchlaessig; this.ruhe = 0; this.weg = false;
    this.schwere = 1; this.setzeMasse(masse); this.schlaeft = schlaf || masse === 0;
    Object.assign(this, rest);
    this.erneuern();
  }
  setzeMasse(m) {
    this.masse = m; this.im = m > 0 ? 1 / m : 0;
    const [x, y, z] = this.halb;
    this.ii = m <= 0 ? [0, 0, 0] : this.form === 'kugel' ? Array(3).fill(2.5 / (m * this.radius ** 2)) : [3 / (m * (y * y + z * z)), 3 / (m * (x * x + z * z)), 3 / (m * (x * x + y * y))];
  }
  erneuern() {
    const e = _m.makeRotationFromQuaternion(this.quat).elements, R = this.R, h = this.halb, k = this.kasten, I = this.I, d = this.ii;
    R[0] = e[0]; R[1] = e[1]; R[2] = e[2]; R[3] = e[4]; R[4] = e[5]; R[5] = e[6]; R[6] = e[8]; R[7] = e[9]; R[8] = e[10];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) I[i * 3 + j] = R[i] * d[0] * R[j] + R[3 + i] * d[1] * R[3 + j] + R[6 + i] * d[2] * R[6 + j];
    const p = [this.pos.x, this.pos.y, this.pos.z];
    for (let i = 0; i < 3; i++) {
      const r = this.form === 'kugel' ? this.radius : Math.abs(R[i]) * h[0] + Math.abs(R[3 + i]) * h[1] + Math.abs(R[6 + i]) * h[2];
      k[i] = p[i] - r; k[i + 3] = p[i] + r;
    }
  }
  wecken() { if (this.im) { this.schlaeft = false; this.ruhe = 0; } }
  setzen(pos, quat) { this.pos.copy(pos); if (quat) this.quat.copy(quat); this.altPos.copy(this.pos); this.altQuat.copy(this.quat); this.erneuern(); }
  stoss(punkt, impuls) {
    if (!this.im) return;
    this.wecken(); this.v.addScaledVector(impuls, this.im);
    const t = _a.copy(punkt).sub(this.pos).cross(impuls), I = this.I;
    this.w.x += I[0] * t.x + I[1] * t.y + I[2] * t.z; this.w.y += I[3] * t.x + I[4] * t.y + I[5] * t.z; this.w.z += I[6] * t.x + I[7] * t.y + I[8] * t.z;
    if (this.w.lengthSq() > 900) this.w.setLength(30);
  }
}
function _setzeEuler(q, [x, y, z]) { q.setFromAxisAngle(V(0, 1, 0), y).multiply(_q.setFromAxisAngle(V(1, 0, 0), x)).multiply(_q.setFromAxisAngle(V(0, 0, 1), z)); }

const ueberlappt = (a, b, r = 0) => a[0] - r <= b[3] && a[3] + r >= b[0] && a[1] - r <= b[4] && a[4] + r >= b[1] && a[2] - r <= b[5] && a[5] + r >= b[2];

export class Welt {
  constructor({ schwerkraft = 14 } = {}) { this.g = schwerkraft; this.koerper = []; this.seile = []; this.rest = 0; this.kontakte = new Map(); this.beiAufprall = null; }
  dazu(k) { if (!(k instanceof Koerper)) k = new Koerper(k); this.koerper.push(k); return k; }
  weg(k) { if (k.weg) return; k.weg = true; this.umgebungWecken(k.kasten); this.seile = this.seile.filter((s) => s.a !== k && s.b !== k); }
  umgebungWecken(kasten) { for (const k of this.koerper) if (k.schlaeft && k.im && ueberlappt(kasten, k.kasten, 0.06)) k.wecken(); }
  // Seil: hält Körper b höchstens laenge vom festen Punkt entfernt (oder von Körper a)
  seil(b, anker, { haken = [0, 0, 0], laenge } = {}) {
    const s = { b, anker: V(...anker), haken: V(...haken) }; s.laenge = laenge ?? s.anker.distanceTo(this.hakenPunkt(s)); this.seile.push(s); return s;
  }
  hakenPunkt(s, ziel = V()) { return ziel.copy(s.haken).applyQuaternion(s.b.quat).add(s.b.pos); }
  seilWeg(s) { this.seile = this.seile.filter((x) => x !== s); s.b.wecken(); }

  schritt(dt) {
    this.rest = Math.min(this.rest + dt, H * 4);
    while (this.rest >= H) { this.rest -= H; this._takt(); }
    return this.rest / H; // Anteil für weiche Anzeige
  }

  _takt() {
    if (this.koerper.some((k) => k.weg)) this.koerper = this.koerper.filter((k) => !k.weg);
    const ks = this.koerper, n = ks.length;
    for (const k of ks) {
      k.altPos.copy(k.pos); k.altQuat.copy(k.quat);
      if (!k.schlaeft && k.im) { k.v.y -= this.g * k.schwere * H; k.v.multiplyScalar(0.999); k.w.multiplyScalar(0.985); }
    }
    // Paare
    const kontakte = new Map(), liste = [];
    for (let i = 0; i < n; i++) {
      const a = ks[i];
      for (let j = i + 1; j < n; j++) {
        const b = ks[j];
        if ((a.schlaeft || !a.im) && (b.schlaeft || !b.im)) continue;
        if (a.durchlaessig || b.durchlaessig || (a.gruppe && a.gruppe === b.gruppe) || !ueberlappt(a.kasten, b.kasten)) continue;
        const pk = beruehrung(a, b); if (!pk.length) continue;
        for (const [x, y] of [[a, b], [b, a]]) if (x.schlaeft && x.im && (y.v.lengthSq() > 0.09 || y.w.lengthSq() > 0.25)) x.wecken();
        const schl = a.nr * 100000 + b.nr, alt = this.kontakte.get(schl);
        kontakte.set(schl, pk);
        for (const c of pk) { vorbereiten(c, a, b); if (alt) for (const o of alt) if (abstand2(c, o) < 0.0025) { c.jn = o.jn * 0.9; c.j1 = o.j1 * 0.9; c.j2 = o.j2 * 0.9; break; } liste.push(c); }
        if (this.beiAufprall) { const s = Math.max(...pk.map((c) => -c.vn0)); if (s > 2.2) this.beiAufprall(a, b, s, pk[0]); }
      }
    }
    this.kontakte = kontakte;
    for (const c of liste) if (c.jn) impuls(c, c.nx * c.jn + c.t1x * c.j1 + c.t2x * c.j2, c.ny * c.jn + c.t1y * c.j1 + c.t2y * c.j2, c.nz * c.jn + c.t1z * c.j1 + c.t2z * c.j2);
    for (let r = 0; r < RUNDEN; r++) {
      for (const s of this.seile) this._seilLoesen(s);
      for (const c of liste) loesen(c);
    }
    for (const k of ks) {
      if (k.schlaeft || !k.im) continue;
      k.pos.addScaledVector(k.v, H);
      const w = k.w, l = w.length();
      if (l > 1e-5) { _q.setFromAxisAngle(_b.copy(w).divideScalar(l), l * H); k.quat.premultiply(_q).normalize(); }
      k.erneuern();
      if (k.v.lengthSq() < 0.02 && w.lengthSq() < 0.04) { k.ruhe += H; if (k.ruhe > 0.5) { k.schlaeft = true; k.v.set(0, 0, 0); w.set(0, 0, 0); } } else k.ruhe = 0;
      // Wer sich merklich bewegt, weckt die Nachbarn: so bleibt nichts in der Luft hängen
      if (k.marke.distanceToSquared(k.pos) > 0.0004) { k.marke.copy(k.pos); this.umgebungWecken(k.kasten); }
      if (k.pos.y < -40) this.weg(k);
    }
  }
  _seilLoesen(s) {
    const b = s.b; if (b.schlaeft) return;
    const p = this.hakenPunkt(s), d = p.clone().sub(s.anker), l = d.length(); if (l < s.laenge - 0.001 || l < 1e-6) return;
    d.divideScalar(l);
    const r = p.sub(b.pos), vp = b.w.clone().cross(r).add(b.v), rn = r.clone().cross(d), I = b.I;
    const ir = V(I[0] * rn.x + I[1] * rn.y + I[2] * rn.z, I[3] * rn.x + I[4] * rn.y + I[5] * rn.z, I[6] * rn.x + I[7] * rn.y + I[8] * rn.z);
    const j = -(vp.dot(d) + (0.2 / H) * (l - s.laenge)) / (b.im + rn.dot(ir));
    if (j < 0) { b.v.addScaledVector(d, j * b.im); b.w.addScaledVector(ir, j); }
  }

  // Nächster Treffer auf dem Strahl. dicke macht Ziele etwas grösser (verzeihender).
  strahl(o, d, max = 100, { dicke = 0, filter = null } = {}) {
    let best = null;
    for (const k of this.koerper) {
      if (k.weg || k.unsichtbar || (filter && !filter(k))) continue;
      const g = dicke && !k.genau ? dicke : 0, R = k.R, h = k.halb, px = o.x - k.pos.x, py = o.y - k.pos.y, pz = o.z - k.pos.z;
      if (k.form === 'kugel') {
        const r = k.radius + g, b = px * d.x + py * d.y + pz * d.z, c = px * px + py * py + pz * pz - r * r, q = b * b - c;
        if (q < 0) continue; const t = -b - Math.sqrt(q);
        if (t > 0 && t < max) { max = t; const punkt = o.clone().addScaledVector(d, t); best = { koerper: k, t, punkt, normale: punkt.clone().sub(k.pos).normalize() }; }
        continue;
      }
      let t0 = 0, t1 = max, achse = -1, vz = 0;
      for (let i = 0; i < 3; i++) {
        const p = px * R[i * 3] + py * R[i * 3 + 1] + pz * R[i * 3 + 2], q = d.x * R[i * 3] + d.y * R[i * 3 + 1] + d.z * R[i * 3 + 2], e = h[i] + g;
        if (Math.abs(q) < 1e-9) { if (Math.abs(p) > e) { t1 = -1; break; } continue; }
        const s = q > 0 ? -1 : 1, ta = (s * e - p) / q, tb = (-s * e - p) / q;
        if (ta > t0) { t0 = ta; achse = i; vz = s; } if (tb < t1) t1 = tb; if (t0 > t1) break;
      }
      if (t0 > t1 || achse < 0) continue;
      max = t0;
      best = { koerper: k, t: t0, punkt: o.clone().addScaledVector(d, t0), normale: V(R[achse * 3] * vz, R[achse * 3 + 1] * vz, R[achse * 3 + 2] * vz) };
    }
    return best;
  }
  imUmkreis(p, r) {
    const aus = [];
    for (const k of this.koerper) {
      if (k.weg) continue; const b = k.kasten;
      const dx = Math.max(b[0] - p.x, 0, p.x - b[3]), dy = Math.max(b[1] - p.y, 0, p.y - b[4]), dz = Math.max(b[2] - p.z, 0, p.z - b[5]), d = Math.hypot(dx, dy, dz);
      if (d < r) aus.push({ koerper: k, abstand: d });
    }
    return aus;
  }
}

const abstand2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2;

// ---- Berührungen: Normale zeigt von a nach b, tiefe > 0 heisst Überlappung ----
function beruehrung(a, b) {
  if (a.form === 'kugel' && b.form === 'kugel') {
    const n = _a.copy(b.pos).sub(a.pos), l = n.length(), t = a.radius + b.radius - l; if (t <= 0) return [];
    if (l < 1e-6) n.set(0, 1, 0); else n.divideScalar(l);
    return [{ x: a.pos.x + n.x * a.radius, y: a.pos.y + n.y * a.radius, z: a.pos.z + n.z * a.radius, nx: n.x, ny: n.y, nz: n.z, tiefe: t }];
  }
  if (a.form === 'kugel') return kugelQuader(a, b, 1);
  if (b.form === 'kugel') return kugelQuader(b, a, -1);
  return quaderQuader(a, b);
}
function kugelQuader(k, q, vz) { // Normale von k nach q, mal vz
  const R = q.R, d = [k.pos.x - q.pos.x, k.pos.y - q.pos.y, k.pos.z - q.pos.z], l = [0, 1, 2].map((i) => d[0] * R[i * 3] + d[1] * R[i * 3 + 1] + d[2] * R[i * 3 + 2]);
  const c = l.map((x, i) => Math.max(-q.halb[i], Math.min(q.halb[i], x)));
  let n = l.map((x, i) => x - c[i]), ab = Math.hypot(...n), tiefe;
  if (ab > k.radius) return [];
  if (ab > 1e-6) { n = n.map((x) => x / ab); tiefe = k.radius - ab; } else { // Mittelpunkt im Quader
    let i = 0, m = Infinity; l.forEach((x, j) => { const e = q.halb[j] - Math.abs(x); if (e < m) { m = e; i = j; } });
    n = [0, 0, 0]; n[i] = Math.sign(l[i]) || 1; c[i] = n[i] * q.halb[i]; tiefe = k.radius + m;
  }
  const welt = (v) => [0, 1, 2].map((i) => R[i] * v[0] + R[3 + i] * v[1] + R[6 + i] * v[2]), N = welt(n), P = welt(c);
  return [{ x: P[0] + q.pos.x, y: P[1] + q.pos.y, z: P[2] + q.pos.z, nx: -N[0] * vz, ny: -N[1] * vz, nz: -N[2] * vz, tiefe }];
}
function quaderQuader(a, b) {
  const A = a.R, B = b.R, ha = a.halb, hb = b.halb, dx = b.pos.x - a.pos.x, dy = b.pos.y - a.pos.y, dz = b.pos.z - a.pos.z;
  let best = -Infinity, art = 0, bi = 0, bj = 0, nx = 0, ny = 0, nz = 0;
  const ra = (x, y, z) => ha[0] * Math.abs(A[0] * x + A[1] * y + A[2] * z) + ha[1] * Math.abs(A[3] * x + A[4] * y + A[5] * z) + ha[2] * Math.abs(A[6] * x + A[7] * y + A[8] * z);
  const rb = (x, y, z) => hb[0] * Math.abs(B[0] * x + B[1] * y + B[2] * z) + hb[1] * Math.abs(B[3] * x + B[4] * y + B[5] * z) + hb[2] * Math.abs(B[6] * x + B[7] * y + B[8] * z);
  for (let i = 0; i < 6; i++) {
    const M = i < 3 ? A : B, k = (i % 3) * 3, x = M[k], y = M[k + 1], z = M[k + 2], d = dx * x + dy * y + dz * z;
    const s = Math.abs(d) - (i < 3 ? ha[i] + rb(x, y, z) : hb[i - 3] + ra(x, y, z));
    if (s > 0) return [];
    if (s > best + (i === 3 ? 0.002 : 1e-5)) { best = s; art = i < 3 ? 1 : 2; bi = i % 3; const v = d < 0 ? -1 : 1; nx = x * v; ny = y * v; nz = z * v; }
  }
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const p = i * 3, q = j * 3;
    let x = A[p + 1] * B[q + 2] - A[p + 2] * B[q + 1], y = A[p + 2] * B[q] - A[p] * B[q + 2], z = A[p] * B[q + 1] - A[p + 1] * B[q];
    const l = Math.hypot(x, y, z); if (l < 0.05) continue; x /= l; y /= l; z /= l;
    const d = dx * x + dy * y + dz * z, s = Math.abs(d) - ra(x, y, z) - rb(x, y, z);
    if (s > 0) return [];
    if (s > best * 0.9 + 0.004) { best = s; art = 3; bi = i; bj = j; const v = d < 0 ? -1 : 1; nx = x * v; ny = y * v; nz = z * v; }
  }
  if (art === 3) { // Kante gegen Kante: nächste Punkte der beiden Geraden
    const p = [a.pos.x, a.pos.y, a.pos.z], q = [b.pos.x, b.pos.y, b.pos.z];
    for (let k = 0; k < 3; k++) {
      if (k !== bi) { const s = Math.sign(A[k * 3] * nx + A[k * 3 + 1] * ny + A[k * 3 + 2] * nz) * ha[k]; for (let c = 0; c < 3; c++) p[c] += A[k * 3 + c] * s; }
      if (k !== bj) { const s = -Math.sign(B[k * 3] * nx + B[k * 3 + 1] * ny + B[k * 3 + 2] * nz) * hb[k]; for (let c = 0; c < 3; c++) q[c] += B[k * 3 + c] * s; }
    }
    const u = [A[bi * 3], A[bi * 3 + 1], A[bi * 3 + 2]], w = [B[bj * 3], B[bj * 3 + 1], B[bj * 3 + 2]], r = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
    const uw = u[0] * w[0] + u[1] * w[1] + u[2] * w[2], ur = u[0] * r[0] + u[1] * r[1] + u[2] * r[2], wr = w[0] * r[0] + w[1] * r[1] + w[2] * r[2], ne = 1 - uw * uw;
    const s = (ur - uw * wr) / ne, t = (uw * ur - wr) / ne;
    return [{ x: (p[0] + u[0] * s + q[0] + w[0] * t) / 2, y: (p[1] + u[1] * s + q[1] + w[1] * t) / 2, z: (p[2] + u[2] * s + q[2] + w[2] * t) / 2, nx, ny, nz, tiefe: -best }];
  }
  // Fläche: Gegenfläche an den vier Seiten der Bezugsfläche abschneiden
  const ref = art === 1 ? a : b, inc = art === 1 ? b : a, vz = art === 1 ? 1 : -1, RN = [nx * vz, ny * vz, nz * vz], C = ref.R, D = inc.R;
  let fi = 0, fd = 0; for (let k = 0; k < 3; k++) { const d = D[k * 3] * RN[0] + D[k * 3 + 1] * RN[1] + D[k * 3 + 2] * RN[2]; if (Math.abs(d) > Math.abs(fd)) { fd = d; fi = k; } }
  const fs = fd > 0 ? -1 : 1, u = (fi + 1) % 3, w = (fi + 2) % 3, ip = [inc.pos.x, inc.pos.y, inc.pos.z], rp = [ref.pos.x, ref.pos.y, ref.pos.z];
  let ecken = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([su, sw]) => [0, 1, 2].map((c) => ip[c] + D[fi * 3 + c] * fs * inc.halb[fi] + D[u * 3 + c] * su * inc.halb[u] + D[w * 3 + c] * sw * inc.halb[w]));
  for (const k of [(bi + 1) % 3, (bi + 2) % 3]) for (const s of [1, -1]) {
    const ax = C[k * 3] * s, ay = C[k * 3 + 1] * s, az = C[k * 3 + 2] * s, g = rp[0] * ax + rp[1] * ay + rp[2] * az + ref.halb[k], neu = [];
    for (let i = 0; i < ecken.length; i++) {
      const p = ecken[i], q = ecken[(i + 1) % ecken.length], dp = p[0] * ax + p[1] * ay + p[2] * az - g, dq = q[0] * ax + q[1] * ay + q[2] * az - g;
      if (dp <= 0) neu.push(p);
      if (dp * dq < 0) { const t = dp / (dp - dq); neu.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]); }
    }
    ecken = neu;
  }
  const g = rp[0] * RN[0] + rp[1] * RN[1] + rp[2] * RN[2] + ref.halb[bi], aus = [];
  for (const p of ecken) { const t = g - (p[0] * RN[0] + p[1] * RN[1] + p[2] * RN[2]); if (t > -0.002) aus.push({ x: p[0], y: p[1], z: p[2], nx, ny, nz, tiefe: t }); }
  return aus;
}

// ---- Löser ----
function vorbereiten(c, a, b) {
  c.a = a; c.b = b; c.jn = c.j1 = c.j2 = 0;
  c.ia = a.schlaeft ? 0 : a.im; c.ib = b.schlaeft ? 0 : b.im;
  c.ax = c.x - a.pos.x; c.ay = c.y - a.pos.y; c.az = c.z - a.pos.z; c.bx = c.x - b.pos.x; c.by = c.y - b.pos.y; c.bz = c.z - b.pos.z;
  const { nx, ny, nz } = c;
  if (Math.abs(nx) > 0.7) { const l = Math.hypot(nx, ny); c.t1x = ny / l; c.t1y = -nx / l; c.t1z = 0; } else { const l = Math.hypot(ny, nz); c.t1x = 0; c.t1y = nz / l; c.t1z = -ny / l; }
  c.t2x = ny * c.t1z - nz * c.t1y; c.t2y = nz * c.t1x - nx * c.t1z; c.t2z = nx * c.t1y - ny * c.t1x;
  c.mn = 1 / traegheit(c, nx, ny, nz); c.m1 = 1 / traegheit(c, c.t1x, c.t1y, c.t1z); c.m2 = 1 / traegheit(c, c.t2x, c.t2y, c.t2z);
  c.mu = Math.sqrt(a.reibung * b.reibung);
  c.vn0 = relativ(c, nx, ny, nz); const e = Math.max(a.prall, b.prall);
  c.ziel = Math.min((0.2 / H) * Math.max(0, c.tiefe - SPIEL), 3) + (c.vn0 < -1 ? -e * c.vn0 : 0);
}
function traegheit(c, x, y, z) {
  let s = c.ia + c.ib;
  if (c.ia) { const p = c.ay * z - c.az * y, q = c.az * x - c.ax * z, r = c.ax * y - c.ay * x, I = c.a.I; s += p * (I[0] * p + I[1] * q + I[2] * r) + q * (I[3] * p + I[4] * q + I[5] * r) + r * (I[6] * p + I[7] * q + I[8] * r); }
  if (c.ib) { const p = c.by * z - c.bz * y, q = c.bz * x - c.bx * z, r = c.bx * y - c.by * x, I = c.b.I; s += p * (I[0] * p + I[1] * q + I[2] * r) + q * (I[3] * p + I[4] * q + I[5] * r) + r * (I[6] * p + I[7] * q + I[8] * r); }
  return s || 1;
}
function relativ(c, x, y, z) {
  const { v: va, w: wa } = c.a, { v: vb, w: wb } = c.b;
  return (vb.x + wb.y * c.bz - wb.z * c.by - va.x - wa.y * c.az + wa.z * c.ay) * x + (vb.y + wb.z * c.bx - wb.x * c.bz - va.y - wa.z * c.ax + wa.x * c.az) * y + (vb.z + wb.x * c.by - wb.y * c.bx - va.z - wa.x * c.ay + wa.y * c.ax) * z;
}
function impuls(c, x, y, z) {
  if (c.ia) { const { v, w, I } = c.a; v.x -= x * c.ia; v.y -= y * c.ia; v.z -= z * c.ia; const p = c.ay * z - c.az * y, q = c.az * x - c.ax * z, r = c.ax * y - c.ay * x; w.x -= I[0] * p + I[1] * q + I[2] * r; w.y -= I[3] * p + I[4] * q + I[5] * r; w.z -= I[6] * p + I[7] * q + I[8] * r; }
  if (c.ib) { const { v, w, I } = c.b; v.x += x * c.ib; v.y += y * c.ib; v.z += z * c.ib; const p = c.by * z - c.bz * y, q = c.bz * x - c.bx * z, r = c.bx * y - c.by * x; w.x += I[0] * p + I[1] * q + I[2] * r; w.y += I[3] * p + I[4] * q + I[5] * r; w.z += I[6] * p + I[7] * q + I[8] * r; }
}
function loesen(c) {
  let j = Math.max(0, c.jn + (c.ziel - relativ(c, c.nx, c.ny, c.nz)) * c.mn), d = j - c.jn; c.jn = j; impuls(c, c.nx * d, c.ny * d, c.nz * d);
  const m = c.mu * c.jn;
  j = Math.max(-m, Math.min(m, c.j1 - relativ(c, c.t1x, c.t1y, c.t1z) * c.m1)); d = j - c.j1; c.j1 = j; impuls(c, c.t1x * d, c.t1y * d, c.t1z * d);
  j = Math.max(-m, Math.min(m, c.j2 - relativ(c, c.t2x, c.t2y, c.t2z) * c.m2)); d = j - c.j2; c.j2 = j; impuls(c, c.t2x * d, c.t2y * d, c.t2z * d);
}

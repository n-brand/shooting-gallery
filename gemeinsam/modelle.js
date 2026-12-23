// Waffenmodelle aus einfachen Formen (Meter, Lauf nach -z, Ursprung am Griff). Pistole, Schrotflinte und
// Scharfschützengewehr sind nach Nicolas' eigenen Modellen aus Batverse gebaut, der Granatwerfer ist neu.
import * as THREE from '../lib/three.module.min.js';
import { STUFEN } from './balance.js';

const mat = (color, metalness = 0.3, roughness = 0.5, mehr = {}) => new THREE.MeshStandardMaterial({ color, metalness, roughness, ...mehr });
export const M = {
  metall: mat(0x3a3f47, 0.45, 0.38), grau: mat(0x69717b, 0.4, 0.45), kunst: mat(0x2c3034, 0.05, 0.75), holz: mat(0x7c4d29, 0.05, 0.55),
  oliv: mat(0x55603c, 0.1, 0.7), glas: mat(0x2b5f8f, 0.8, 0.1, { emissive: 0x0a1f33 }), messing: mat(0xc9a14a, 0.5, 0.35), rot: mat(0xb8322c, 0.1, 0.5), leucht: mat(0xff5a3c, 0, 0.5, { emissive: 0xff3a1c, emissiveIntensity: 0.9 }),
};

export function werkzeug(g) {
  return {
    box(m, w, h, l, x, y, z, rx = 0) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), m); o.position.set(x, y, z); o.rotation.x = rx; g.add(o); return o; },
    rohr(m, r, l, x, y, z, r2 = r, ecken = 16) { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r2, l, ecken), m); o.rotation.x = Math.PI / 2; o.position.set(x, y, z); g.add(o); return o; },
    profil(m, punkte, w, x = 0) {
      const s = new THREE.Shape(); punkte.forEach(([z, y], i) => s[i ? 'lineTo' : 'moveTo'](z, y));
      const ge = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 1 }); ge.translate(0, 0, -w / 2);
      const o = new THREE.Mesh(ge, m); o.rotation.y = -Math.PI / 2; o.position.x = x; g.add(o); return o;
    },
    buegel(y, z, r) { const o = new THREE.Mesh(new THREE.TorusGeometry(r, 0.0035, 6, 14, Math.PI), M.metall); o.rotation.set(0, Math.PI / 2, Math.PI); o.position.set(0, y, z); g.add(o); },
  };
}

// farbe = Akzentteile nach Seltenheit, zustand = je schlechter, desto matter und fleckiger
function akzent(stufe, zustand) {
  if (stufe === null) return null;
  const c = new THREE.Color(STUFEN[stufe].farbe).lerp(new THREE.Color(0x4a4238), (1 - zustand) * 0.55);
  return new THREE.MeshStandardMaterial({ color: c, metalness: stufe >= 3 ? 0.65 : 0.25, roughness: 0.25 + (1 - zustand) * 0.6, emissive: c, emissiveIntensity: stufe === 4 ? 0.22 : stufe === 3 ? 0.14 : 0.04 });
}

const BAU = {
  pistole(g, w, F) {
    const s = new THREE.Group(); g.add(s); const o = werkzeug(s);
    o.box(F ?? M.metall, 0.03, 0.03, 0.19, 0, 0.105, -0.06); for (let k = 0; k < 6; k++) o.box(M.grau, 0.031, 0.022, 0.003, 0, 0.106, 0.012 + k * 0.006);
    o.box(M.metall, 0.006, 0.007, 0.006, 0, 0.123, -0.145); for (const x of [-0.006, 0.006]) o.box(M.metall, 0.005, 0.007, 0.006, x, 0.123, 0.025); o.box(M.leucht, 0.003, 0.003, 0.001, 0, 0.1235, -0.1415);
    w.profil(M.kunst, [[-0.15, 0.094], [0.03, 0.094], [0.048, 0.086], [0.05, 0.062], [0.072, -0.018], [0.028, -0.024], [0.004, 0.042], [-0.012, 0.05], [-0.06, 0.05], [-0.066, 0.072], [-0.15, 0.072]], 0.028);
    for (let k = 0; k < 4; k++) w.box(M.grau, 0.03, 0.004, 0.022, 0, -0.008 + k * 0.016, 0.044 - k * 0.004, -0.3);
    w.box(M.grau, 0.026, 0.01, 0.046, 0, -0.023, 0.05, -0.25); w.buegel(0.068, -0.03, 0.019); w.box(M.metall, 0.004, 0.016, 0.004, 0, 0.065, -0.025); w.rohr(M.grau, 0.0065, 0.012, 0, 0.105, -0.158);
    return { muendung: [0, 0.105, -0.17], schieber: s, hub: 0.035, huefte: [0.125, -0.2, -0.5], ziel: [0, -0.128, -0.34] };
  },
  schrotflinte(g, w, F) {
    w.box(M.metall, 0.044, 0.072, 0.25, 0, 0.076, -0.075); w.box(M.kunst, 0.004, 0.026, 0.07, 0.023, 0.086, -0.07); w.box(M.metall, 0.03, 0.012, 0.06, 0, 0.034, -0.03);
    w.rohr(M.metall, 0.0115, 0.5, 0, 0.099, -0.45); w.box(M.metall, 0.008, 0.006, 0.48, 0, 0.113, -0.45); w.rohr(M.metall, 0.0115, 0.43, 0, 0.061, -0.415); w.rohr(M.metall, 0.0125, 0.02, 0, 0.061, -0.635); w.box(M.metall, 0.03, 0.05, 0.016, 0, 0.08, -0.6);
    const s = new THREE.Group(); g.add(s); const o = werkzeug(s); o.rohr(F ?? M.holz, 0.024, 0.17, 0, 0.064, -0.36); for (let k = 0; k < 6; k++) o.rohr(M.kunst, 0.0246, 0.006, 0, 0.064, -0.3 - k * 0.022);
    w.buegel(0.036, -0.03, 0.022); w.box(M.metall, 0.006, 0.022, 0.006, 0, 0.022, -0.035, 0.3);
    w.profil(F ?? M.holz, [[0.04, 0.106], [0.37, 0.088], [0.37, -0.035], [0.25, -0.008], [0.15, 0.028], [0.1, 0.036], [0.07, 0.02], [0.045, 0.02], [0.04, 0.04]], 0.034);
    w.box(M.kunst, 0.042, 0.13, 0.018, 0, 0.027, 0.38); w.box(M.leucht, 0.007, 0.007, 0.007, 0, 0.12, -0.69); w.box(M.messing, 0.012, 0.016, 0.03, 0.026, 0.075, -0.08);
    return { muendung: [0, 0.099, -0.72], schieber: s, hub: 0.1, huefte: [0.15, -0.21, -0.46], ziel: [0, -0.142, -0.32] };
  },
  scharfschuetzengewehr(g, w, F) {
    const S = F ?? M.oliv;
    w.box(M.metall, 0.045, 0.055, 0.28, 0, 0.075, -0.1); w.rohr(M.metall, 0.012, 0.6, 0, 0.08, -0.54, 0.0095); w.rohr(M.grau, 0.02, 0.08, 0, 0.08, -0.88); w.box(S, 0.05, 0.06, 0.36, 0, 0.055, -0.33);
    w.profil(S, [[0.04, 0.1], [0.2, 0.1], [0.23, 0.125], [0.345, 0.125], [0.36, 0.105], [0.36, -0.04], [0.31, -0.045], [0.17, 0.02], [0.07, 0.03], [0.04, 0.05]], 0.045);
    w.box(M.kunst, 0.05, 0.17, 0.02, 0, 0.04, 0.37); w.box(S, 0.034, 0.1, 0.045, 0, -0.005, 0.02, 0.3); w.buegel(0.035, -0.04, 0.02); w.box(M.metall, 0.03, 0.06, 0.05, 0, 0.02, -0.12);
    w.rohr(M.metall, 0.019, 0.3, 0, 0.15, -0.1); w.rohr(M.metall, 0.03, 0.07, 0, 0.15, -0.28, 0.019); w.rohr(M.metall, 0.019, 0.05, 0, 0.15, 0.07, 0.026); w.rohr(M.glas, 0.027, 0.004, 0, 0.15, -0.316);
    for (const z of [-0.17, -0.03]) w.box(M.metall, 0.03, 0.04, 0.02, 0, 0.115, z);
    const s = new THREE.Group(); g.add(s); const o = werkzeug(s); const k = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), M.grau); k.position.set(0.055, 0.07, 0); s.add(k); o.box(M.grau, 0.04, 0.008, 0.008, 0.035, 0.075, 0);
    for (const x of [-0.02, 0.02]) w.box(M.metall, 0.01, 0.012, 0.22, x, 0.025, -0.52, 0.04);
    return { muendung: [0, 0.08, -0.93], schieber: s, hub: 0.08, huefte: [0.16, -0.23, -0.5], ziel: [0, -0.15, -0.25] };
  },
  granatwerfer(g, w, F) {
    w.box(M.kunst, 0.05, 0.05, 0.2, 0, 0.075, -0.02); w.rohr(F ?? M.oliv, 0.034, 0.3, 0, 0.1, -0.38, 0.034, 20); w.rohr(M.metall, 0.038, 0.03, 0, 0.1, -0.53, 0.038, 20); w.rohr(M.kunst, 0.027, 0.004, 0, 0.1, -0.546, 0.027, 20);
    const s = new THREE.Group(); s.position.set(0, 0.085, -0.17); g.add(s); // Trommel dreht beim Schuss weiter
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.12, 24), M.metall); t.rotation.x = Math.PI / 2; s.add(t);
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2, p = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.124, 14), F ?? M.messing); p.rotation.x = Math.PI / 2; p.position.set(Math.cos(a) * 0.042, Math.sin(a) * 0.042, 0); s.add(p); }
    w.box(M.kunst, 0.034, 0.1, 0.045, 0, -0.0, 0.03, 0.3); w.box(M.kunst, 0.03, 0.09, 0.035, 0, 0.03, -0.36, -0.1); w.buegel(0.045, -0.035, 0.022);
    w.profil(M.kunst, [[0.06, 0.1], [0.3, 0.09], [0.31, -0.02], [0.27, -0.03], [0.24, 0.045], [0.06, 0.06]], 0.036); w.box(M.metall, 0.012, 0.045, 0.012, 0, 0.15, -0.46); w.box(M.metall, 0.026, 0.02, 0.012, 0, 0.165, -0.06); w.box(M.leucht, 0.005, 0.005, 0.003, 0, 0.17, -0.455);
    return { muendung: [0, 0.1, -0.56], schieber: s, hub: 0, dreh: Math.PI / 3, huefte: [0.17, -0.23, -0.46], ziel: [0, -0.182, -0.36] };
  },
};

export function waffenModell(typ, waffe = null) {
  const g = new THREE.Group(); g.userData = BAU[typ](g, werkzeug(g), akzent(waffe ? waffe.stufe : null, waffe?.zustand ?? 1));
  g.userData.muendung = new THREE.Vector3(...g.userData.muendung);
  return g;
}

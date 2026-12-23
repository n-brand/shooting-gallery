// Baukasten-Waffe: jedes Teil ist im Modell zu sehen
import * as THREE from '../../lib/three.module.min.js';
import { M, werkzeug } from '../../gemeinsam/modelle.js';

export function bauModell(t) {
  const g = new THREE.Group(), w = werkzeug(g), blau = new THREE.MeshStandardMaterial({ color: 0x4f86a8, metalness: 0.4, roughness: 0.4 });
  w.box(blau, 0.042, 0.06, 0.24, 0, 0.09, -0.06); w.box(M.grau, 0.024, 0.01, 0.22, 0, 0.125, -0.06); w.box(M.kunst, 0.034, 0.1, 0.045, 0, 0.012, 0.03, 0.3); w.buegel(0.056, -0.028, 0.022); w.box(M.metall, 0.005, 0.02, 0.005, 0, 0.05, -0.03, 0.3);
  const L = { kurz: 0.12, mittel: 0.28, lang: 0.52 }[t.lauf], vorn = -0.18 - L; w.rohr(M.metall, 0.012, L, 0, 0.095, -0.18 - L / 2); w.box(M.kunst, 0.044, 0.045, L * 0.6, 0, 0.088, -0.18 - L * 0.3);
  const H = { klein: 0.06, mittel: 0.12, gross: 0 }[t.magazin]; if (H) w.box(M.metall, 0.028, H + 0.03, 0.05, 0, 0.06 - H / 2, -0.11, -0.12); else { const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 22), M.metall); tr.rotation.z = Math.PI / 2; tr.position.set(0, 0.0, -0.11); g.add(tr); w.box(M.metall, 0.028, 0.04, 0.05, 0, 0.055, -0.11); }
  if (t.schaft === 'holz') { w.profil(M.holz, [[0.06, 0.115], [0.34, 0.1], [0.34, -0.02], [0.2, 0.03], [0.06, 0.065]], 0.036); w.box(M.kunst, 0.042, 0.13, 0.014, 0, 0.04, 0.35); }
  if (t.schaft === 'leicht') { for (const y of [0.105, 0.075]) w.rohr(M.grau, 0.006, 0.22, 0, y, 0.17); w.box(M.kunst, 0.036, 0.11, 0.018, 0, 0.07, 0.28); }
  if (t.visier === 'offen') { w.box(M.metall, 0.005, 0.02, 0.005, 0, 0.125, vorn + 0.03); w.box(M.leucht, 0.004, 0.004, 0.002, 0, 0.134, vorn + 0.033); for (const x of [-0.008, 0.008]) w.box(M.metall, 0.005, 0.012, 0.005, x, 0.133, 0.03); }
  if (t.visier === 'punkt') { for (const x of [-0.018, 0.018]) w.box(M.metall, 0.004, 0.04, 0.03, x, 0.152, -0.06); w.box(M.metall, 0.04, 0.004, 0.03, 0, 0.174, -0.06); w.box(M.leucht, 0.003, 0.003, 0.001, 0, 0.155, -0.07); }
  if (t.visier === 'fernrohr') { w.rohr(M.metall, 0.017, 0.2, 0, 0.165, -0.06); w.rohr(M.metall, 0.026, 0.05, 0, 0.165, -0.18); w.rohr(M.glas, 0.024, 0.004, 0, 0.165, -0.207); for (const z of [-0.11, -0.01]) w.box(M.metall, 0.02, 0.03, 0.014, 0, 0.14, z); }
  let m = vorn; if (t.muendung === 'bremse') { w.rohr(M.grau, 0.019, 0.06, 0, 0.095, vorn - 0.03, 0.019, 8); m -= 0.06; } if (t.muendung === 'daempfer') { w.rohr(M.kunst, 0.023, 0.17, 0, 0.095, vorn - 0.085); m -= 0.17; }
  const s = new THREE.Group(); g.add(s); werkzeug(s).box(M.metall, 0.02, 0.01, 0.016, 0.028, 0.105, -0.02);
  const hoehe = { offen: 0.1345, punkt: 0.1555, fernrohr: 0.165 }[t.visier];
  g.userData = { muendung: new THREE.Vector3(0, 0.095, m), schieber: s, hub: 0.05, huefte: [0.14, -0.21, -0.48], ziel: [0, -hoehe, -0.34] }; return g;
}

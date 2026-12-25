// Waffenmodelle aus einfachen Formen (Meter, Lauf nach -z, Ursprung am Griff). Pistole, Schrotflinte, Scharfschützengewehr und
// die Automatikwaffen sind Nicolas' eigene Modelle aus Batverse (batverse.js), die anderen Bauformen sind hier gebaut.
// Jede normale Waffe aus FORMEN hat hier ihr Modell, die legendären stehen in legenden.js.
import * as THREE from '../lib/three.module.min.js';
import { formVon, designVon } from './formen.js';
import { M, werkzeug, holz, weich, sternform, kreis } from './werkzeug.js';
import { designStoff } from './designs.js';
import { batWaffe } from './batverse.js';
import { LEGENDEN } from './legenden.js';

// Gebrauchte Waffen: gleiche Form, aber stumpfer, dunkler und mit weniger Glut
function altern(g, zustand) {
  if (zustand > 0.97) return; const alt = 1 - zustand, neu = new Map(), schmutz = new THREE.Color(0x4a4238);
  g.traverse((o) => { if (!o.isMesh) return; if (!neu.has(o.material)) { const m = o.material.clone(); m.color.lerp(schmutz, alt * 0.4); if (m.isMeshStandardMaterial) { m.roughness = Math.min(1, m.roughness + alt * 0.45); m.emissiveIntensity *= 1 - alt * 0.6; } neu.set(o.material, m); } o.material = neu.get(o.material); });
}

// F = Werkstoff des Designs, null heisst ab Werk
const BAU = {
  // Aus Batverse, die Lage in der Hand gehört zu diesem Spiel
  pistole: (g, w, F) => ({ ...batWaffe('pistole', g, F), hub: 0.035, huefte: [0.125, -0.2, -0.5], ziel: [0, -0.1285, -0.34] }),
  schrotflinte: (g, w, F) => ({ ...batWaffe('schrotflinte', g, F), hub: 0.075, huefte: [0.15, -0.21, -0.46], ziel: [0, -0.128, -0.32] }),
  scharfschuetzengewehr: (g, w, F) => ({ ...batWaffe('sniper', g, F), hub: 0.075, huefte: [0.16, -0.23, -0.5], ziel: [0, -0.15, -0.25] }),
  automatik: (g, w, F) => ({ ...batWaffe('mp5', g, F), hub: 0.03, huefte: [0.15, -0.205, -0.44], ziel: [0, -0.1475, -0.36] }),
  mp7: (g, w, F) => ({ ...batWaffe('mp7', g, F), hub: 0.03, huefte: [0.14, -0.19, -0.42], ziel: [0, -0.152, -0.34] }),
  g36c: (g, w, F) => ({ ...batWaffe('g36c', g, F), hub: 0.03, huefte: [0.15, -0.21, -0.44], ziel: [0, -0.156, -0.36] }),
  g36: (g, w, F) => ({ ...batWaffe('g36', g, F), hub: 0.03, huefte: [0.155, -0.225, -0.46], ziel: [0, -0.222, -0.4] }),
  akm: (g, w, F) => ({ ...batWaffe('akm', g, F), hub: 0.04, huefte: [0.155, -0.21, -0.46], ziel: [0, -0.148, -0.36] }),
  mg: (g, w, F) => ({ ...batWaffe('mg', g, F), hub: 0.035, huefte: [0.16, -0.215, -0.46], ziel: [0, -0.204, -0.4] }),
  mg34: (g, w, F) => ({ ...batWaffe('mg34', g, F), hub: 0.05, huefte: [0.175, -0.225, -0.48], ziel: [0, -0.16, -0.38] }),
  granatwerfer(g, w, F) {
    w.box(M.kunst, 0.05, 0.05, 0.2, 0, 0.075, -0.02); w.rohr(F ?? M.oliv, 0.034, 0.3, 0, 0.1, -0.38, 0.034, 20); w.rohr(M.metall, 0.038, 0.03, 0, 0.1, -0.53, 0.038, 20); w.rohr(M.kunst, 0.027, 0.004, 0, 0.1, -0.546, 0.027, 20);
    const s = new THREE.Group(); s.position.set(0, 0.085, -0.17); g.add(s); // Trommel dreht beim Schuss weiter
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.12, 24), M.metall); t.rotation.x = Math.PI / 2; s.add(t);
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2, p = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.124, 14), F ?? M.messing); p.rotation.x = Math.PI / 2; p.position.set(Math.cos(a) * 0.042, Math.sin(a) * 0.042, 0); s.add(p); }
    w.box(M.kunst, 0.034, 0.1, 0.045, 0, -0.0, 0.03, 0.3); w.box(M.kunst, 0.03, 0.09, 0.035, 0, 0.03, -0.36, -0.1); w.buegel(0.045, -0.035, 0.022);
    w.profil(M.kunst, [[0.06, 0.1], [0.3, 0.09], [0.31, -0.02], [0.27, -0.03], [0.24, 0.045], [0.06, 0.06]], 0.036); w.box(M.metall, 0.012, 0.045, 0.012, 0, 0.15, -0.46); w.box(M.metall, 0.026, 0.02, 0.012, 0, 0.165, -0.06); w.box(M.leucht, 0.005, 0.005, 0.003, 0, 0.17, -0.455);
    return { muendung: [0, 0.1, -0.56], schieber: s, hub: 0, dreh: Math.PI / 3, huefte: [0.17, -0.23, -0.46], ziel: [0, -0.182, -0.36] };
  },
  // ---- Weitere Bauformen ----
  taschenpistole(g, w, F) {
    const [s, o] = w.gruppe(); o.klotz(F ?? M.metall, 0.026, 0.027, 0.138, 0, 0.0985, -0.043, 0.005); for (let k = 0; k < 5; k++) o.box(M.dunkel, 0.0265, 0.017, 0.0025, 0, 0.099, 0.004 + k * 0.0045); o.box(M.dunkel, 0.004, 0.01, 0.028, 0.0115, 0.102, -0.045);
    o.box(M.metall, 0.004, 0.006, 0.006, 0, 0.115, -0.103); o.box(M.leucht, 0.0025, 0.0025, 0.001, 0, 0.116, -0.0995); for (const x of [-0.0055, 0.0055]) o.box(M.metall, 0.0045, 0.006, 0.006, x, 0.115, 0.018);
    w.rohr(M.stahl, 0.0065, 0.014, 0, 0.099, -0.116); w.rohr(M.schwarz, 0.0042, 0.001, 0, 0.099, -0.1232); w.box(M.grau, 0.006, 0.012, 0.008, 0, 0.1, 0.031, -0.3);
    w.profil(M.kunst, [[-0.108, 0.086], [0.026, 0.086], [0.04, 0.08], [0.043, 0.062], [0.058, 0.012], [0.054, 0.002], [0.022, -0.002], [0.002, 0.044], [-0.012, 0.049], [-0.048, 0.049], [-0.054, 0.066], [-0.108, 0.068]], 0.021);
    w.profil(holz(), weich([[0.01, 0.052], [0.037, 0.058], [0.05, 0.014], [0.026, 0.007]], 24), 0.025); w.stab(M.messing, 0.005, [-0.0152, 0.034, 0.032], [0.0152, 0.034, 0.032]); w.box(M.grau, 0.02, 0.007, 0.036, 0, -0.002, 0.039, -0.2); w.buegel(0.066, -0.024, 0.0165); w.box(M.grau, 0.004, 0.014, 0.004, 0, 0.062, -0.02, 0.2);
    return { muendung: [0, 0.099, -0.125], schieber: s, hub: 0.028, huefte: [0.112, -0.185, -0.43], ziel: [0, -0.1235, -0.3] };
  },
  revolver(g, w, F) {
    const L = F ?? M.metall; w.rohr(L, 0.0125, 0.15, 0, 0.106, -0.152, 0.0125, 8); w.rohr(M.schwarz, 0.0058, 0.001, 0, 0.106, -0.2272); w.profil(L, [[-0.222, 0.116], [-0.206, 0.127], [-0.198, 0.116]], 0.003); w.box(M.leucht, 0.0035, 0.004, 0.001, 0, 0.1245, -0.2005);
    w.klotz(L, 0.015, 0.02, 0.1, 0, 0.09, -0.13, 0.004); w.rohr(M.stahl, 0.0045, 0.12, 0, 0.083, -0.142); w.box(M.metall, 0.018, 0.009, 0.094, 0, 0.119, -0.034); w.box(M.metall, 0.02, 0.07, 0.014, 0, 0.087, -0.077); w.box(M.metall, 0.018, 0.01, 0.094, 0, 0.057, -0.034); w.profil(M.metall, [[0.008, 0.1235], [0.02, 0.1235], [0.034, 0.112], [0.04, 0.09], [0.036, 0.052], [0.008, 0.052]], 0.018);
    const [s, o] = w.gruppe(0, 0.0885, -0.031); o.rohr(M.stahl, 0.0255, 0.054, 0, 0, 0, 0.0255, 30); kreis(6, (a) => { o.kugel(M.dunkel, 0.0048, Math.cos(a) * 0.0243, Math.sin(a) * 0.0243, -0.011, 0.75, 0.75, 3.2); o.rohr(M.messing, 0.0066, 0.003, Math.cos(a + 0.52) * 0.0165, Math.sin(a + 0.52) * 0.0165, 0.0278); }); o.ring(M.grau, 0.0255, 0.0014, 0, 0, 0.022);
    w.profil(M.stahl, [[0.024, 0.116], [0.05, 0.1255], [0.056, 0.119], [0.04, 0.102]], 0.006); for (const x of [-0.006, 0.006]) w.box(M.metall, 0.005, 0.004, 0.006, x, 0.1262, 0.008);
    w.profil(holz(), weich([[0.012, 0.053], [0.036, 0.06], [0.046, 0.04], [0.056, 0.01], [0.074, -0.02], [0.07, -0.036], [0.046, -0.036], [0.034, -0.012], [0.022, 0.014], [0.006, 0.036]]), 0.027); w.stab(M.messing, 0.0055, [-0.0163, 0.03, 0.035], [0.0163, 0.03, 0.035]); w.buegel(0.053, -0.03, 0.021); w.box(M.grau, 0.004, 0.018, 0.005, 0, 0.044, -0.03, 0.35);
    return { muendung: [0, 0.106, -0.232], schieber: s, hub: 0, dreh: Math.PI / 3, huefte: [0.125, -0.2, -0.46], ziel: [0, -0.1335, -0.34] };
  },
  matchpistole(g, w, F) {
    const [s, o] = w.gruppe(); o.klotz(F ?? M.metall, 0.029, 0.031, 0.225, 0, 0.106, -0.078, 0.006); for (let k = 0; k < 6; k++) o.box(M.dunkel, 0.0295, 0.02, 0.0025, 0, 0.106, 0.004 + k * 0.005); for (let k = 0; k < 3; k++) o.box(M.dunkel, 0.0295, 0.0075, 0.024, 0, 0.11, -0.082 - k * 0.034);
    w.klotz(M.stahl, 0.033, 0.042, 0.048, 0, 0.1, -0.219, 0.006); for (const z of [-0.206, -0.219, -0.232]) w.box(M.dunkel, 0.022, 0.0425, 0.005, 0, 0.1005, z); w.rohr(M.schwarz, 0.006, 0.001, 0, 0.106, -0.2434);
    w.klotz(M.metall, 0.022, 0.007, 0.056, 0, 0.1262, -0.012, 0.002); for (const x of [-0.0135, 0.0135]) w.box(M.metall, 0.003, 0.028, 0.02, x, 0.143, -0.022); w.box(M.metall, 0.03, 0.003, 0.022, 0, 0.1585, -0.022); w.box(M.linse, 0.024, 0.026, 0.001, 0, 0.143, -0.026); w.box(M.dunkel, 0.034, 0.006, 0.006, 0, 0.128, 0.004);
    w.profil(M.kunst, [[-0.194, 0.09], [0.03, 0.09], [0.052, 0.084], [0.05, 0.062], [0.02, 0.05], [-0.06, 0.05], [-0.068, 0.07], [-0.194, 0.072]], 0.026);
    w.profil(holz(), weich([[0.0, 0.054], [0.046, 0.07], [0.056, 0.05], [0.064, 0.012], [0.084, -0.022], [0.078, -0.038], [0.03, -0.04], [-0.012, -0.034], [-0.006, -0.022], [0.016, -0.012], [0.01, 0.02]], 60), 0.034); for (let k = 0; k < 4; k++) w.box(M.dunkel, 0.0385, 0.003, 0.02, 0, 0.0 + k * 0.012, 0.044 - k * 0.004, -0.3); w.buegel(0.068, -0.03, 0.02); w.box(M.rot, 0.004, 0.017, 0.004, 0, 0.063, -0.024, 0.15); w.box(M.grau, 0.022, 0.01, 0.04, 0, -0.04, 0.05, -0.1);
    return { muendung: [0, 0.106, -0.25], schieber: s, hub: 0.034, huefte: [0.125, -0.205, -0.47], ziel: [0, -0.143, -0.34] };
  },
  doppelflinte(g, w, F) {
    const H = F ?? holz(); for (const x of [-0.0135, 0.0135]) { w.rohr(M.metall, 0.013, 0.54, x, 0.1, -0.42); w.rohr(M.schwarz, 0.0095, 0.001, x, 0.1, -0.6902); w.ring(M.stahl, 0.0125, 0.0014, x, 0.1, -0.688); } w.box(M.metall, 0.008, 0.004, 0.53, 0, 0.1125, -0.42); w.kugel(M.messing, 0.0035, 0, 0.1165, -0.682);
    w.profil(M.stahl, weich([[-0.15, 0.114], [-0.05, 0.117], [0.02, 0.112], [0.045, 0.098], [0.04, 0.062], [-0.02, 0.044], [-0.15, 0.056]], 40), 0.044); for (const x of [-0.0245, 0.0245]) { w.stab(M.messing, 0.006, [x * 0.96, 0.084, -0.1], [x * 1.04, 0.084, -0.1]); w.stab(M.messing, 0.004, [x * 0.96, 0.078, -0.02], [x * 1.04, 0.078, -0.02]); w.profil(M.grau, [[0.0, 0.112], [0.014, 0.13], [0.03, 0.132], [0.024, 0.122], [0.02, 0.108]], 0.007, x * 0.66); }
    w.profil(H, weich([[-0.41, 0.083], [-0.15, 0.09], [-0.15, 0.052], [-0.3, 0.05], [-0.4, 0.066]], 40), 0.042); w.rohr(M.metall, 0.006, 0.014, 0, 0.068, -0.41);
    w.profil(H, weich([[0.02, 0.102], [0.1, 0.086], [0.24, 0.092], [0.365, 0.082], [0.37, -0.042], [0.24, 0.002], [0.12, 0.04], [0.04, 0.05]], 60), 0.034); w.box(M.kunst, 0.038, 0.13, 0.014, 0, 0.02, 0.376);
    const [s, o] = w.gruppe(); o.box(M.stahl, 0.009, 0.005, 0.03, 0, 0.119, 0.03); o.kugel(M.stahl, 0.005, 0, 0.119, 0.046); w.buegel(0.046, -0.01, 0.024); for (const z of [-0.018, 0.0]) w.box(M.stahl, 0.004, 0.018, 0.004, 0, 0.036, z, 0.3);
    return { muendung: [0, 0.1, -0.7], schieber: s, hub: 0.014, huefte: [0.15, -0.21, -0.46], ziel: [0, -0.142, -0.32] };
  },
  trommelflinte(g, w, F) {
    w.klotz(M.metall, 0.046, 0.074, 0.27, 0, 0.082, -0.075, 0.008); w.box(M.kunst, 0.004, 0.026, 0.07, 0.0235, 0.092, -0.09); w.klotz(M.kunst, 0.02, 0.008, 0.24, 0, 0.123, -0.08, 0.002); for (let k = 0; k < 9; k++) w.box(M.grau, 0.021, 0.004, 0.008, 0, 0.127, -0.185 + k * 0.026);
    w.rohr(F ?? M.grau, 0.0245, 0.25, 0, 0.096, -0.33, 0.0245, 20); for (let z = 0; z < 5; z++) kreis(6, (a) => w.stab(M.dunkel, 0.005, [Math.cos(a) * 0.02, 0.096 + Math.sin(a) * 0.02, -0.235 - z * 0.045], [Math.cos(a) * 0.0252, 0.096 + Math.sin(a) * 0.0252, -0.235 - z * 0.045], 0.005, 8)); w.rohr(M.metall, 0.0125, 0.17, 0, 0.096, -0.52); w.klotz(M.stahl, 0.034, 0.03, 0.05, 0, 0.096, -0.6, 0.007); for (const z of [-0.588, -0.604]) w.box(M.dunkel, 0.0345, 0.016, 0.006, 0, 0.096, z); w.rohr(M.schwarz, 0.0095, 0.001, 0, 0.096, -0.6256);
    w.rohr(F ?? M.oliv, 0.066, 0.062, 0, -0.012, -0.12, 0.066, 30); for (const z of [-0.153, -0.087]) { w.rohr(M.metall, 0.06, 0.004, 0, -0.012, z, 0.06, 30); w.rohr(M.messing, 0.012, 0.007, 0, -0.012, z, 0.012, 12); } kreis(8, (a) => w.box(M.dunkel, 0.007, 0.02, 0.067, Math.cos(a) * 0.052, -0.012 + Math.sin(a) * 0.052, -0.12, 0, 0, a - Math.PI / 2)); w.box(M.metall, 0.034, 0.03, 0.05, 0, 0.044, -0.12);
    w.profil(M.kunst, [[0.02, 0.05], [0.05, 0.05], [0.074, -0.03], [0.036, -0.036], [0.012, 0.03]], 0.03); w.klotz(M.kunst, 0.028, 0.075, 0.032, 0, 0.035, -0.31, 0.006); w.buegel(0.044, -0.022, 0.022); w.box(M.grau, 0.005, 0.02, 0.005, 0, 0.034, -0.024, 0.25);
    w.rohr(M.metall, 0.013, 0.2, 0, 0.092, 0.16); w.profil(F ?? M.kunst, [[0.2, 0.112], [0.31, 0.112], [0.318, 0.1], [0.318, -0.01], [0.296, -0.02], [0.27, 0.05], [0.2, 0.07]], 0.032); w.box(M.kunst, 0.038, 0.13, 0.014, 0, 0.046, 0.325);
    const [s, o] = w.gruppe(); o.box(M.stahl, 0.03, 0.008, 0.012, -0.03, 0.104, -0.13); o.kugel(M.stahl, 0.007, -0.046, 0.104, -0.13); w.box(M.metall, 0.004, 0.02, 0.006, 0, 0.135, -0.18); for (const x of [-0.007, 0.007]) w.box(M.metall, 0.005, 0.014, 0.006, x, 0.134, 0.03);
    return { muendung: [0, 0.096, -0.635], schieber: s, hub: 0.07, huefte: [0.155, -0.215, -0.47], ziel: [0, -0.15, -0.34] };
  },
  stummelflinte(g, w, F) {
    w.klotz(M.metall, 0.042, 0.07, 0.2, 0, 0.078, -0.05, 0.008); w.box(M.kunst, 0.004, 0.024, 0.06, 0.0215, 0.088, -0.05); w.rohr(M.metall, 0.0125, 0.24, 0, 0.099, -0.26); w.rohr(M.schwarz, 0.0092, 0.001, 0, 0.099, -0.3806); w.rohr(M.metall, 0.0125, 0.2, 0, 0.062, -0.24); w.rohr(M.stahl, 0.0135, 0.018, 0, 0.062, -0.342); w.box(M.metall, 0.03, 0.052, 0.014, 0, 0.081, -0.325); w.kugel(M.messing, 0.004, 0, 0.115, -0.37);
    const [s, o] = w.gruppe(); o.profil(F ?? holz(), weich([[-0.3, 0.076], [-0.16, 0.08], [-0.15, 0.05], [-0.22, 0.036], [-0.3, 0.046]], 36), 0.044); for (let k = 0; k < 6; k++) o.box(M.dunkel, 0.0485, 0.003, 0.006, 0, 0.046 + (k % 2) * 0.012, -0.18 - k * 0.018); o.box(M.leder, 0.05, 0.006, 0.05, 0, 0.034, -0.225);
    w.profil(F ?? holz(), weich([[0.04, 0.106], [0.09, 0.092], [0.15, 0.052], [0.182, 0.004], [0.166, -0.022], [0.132, -0.006], [0.1, 0.034], [0.044, 0.044]], 48), 0.036); w.ring(M.stahl, 0.011, 0.002, 0, -0.03, 0.17, 0, Math.PI / 2); w.stab(M.stahl, 0.004, [-0.021, 0.07, 0.07], [0.021, 0.07, 0.07]);
    w.klotz(M.leder, 0.008, 0.05, 0.12, -0.024, 0.078, -0.06, 0.003); for (let k = 0; k < 4; k++) { const z = -0.105 + k * 0.03; w.stab(M.rot, 0.0088, [-0.033, 0.052, z], [-0.033, 0.092, z]); w.stab(M.messing, 0.0092, [-0.033, 0.092, z], [-0.033, 0.103, z]); } w.buegel(0.044, -0.004, 0.022); w.box(M.stahl, 0.005, 0.02, 0.005, 0, 0.032, -0.008, 0.3);
    return { muendung: [0, 0.099, -0.39], schieber: s, hub: 0.07, huefte: [0.14, -0.2, -0.44], ziel: [0, -0.134, -0.32] };
  },
  jagdbuechse(g, w, F) {
    const A = F ?? M.messing, H = holz(); w.rohr(M.metall, 0.0125, 0.56, 0, 0.084, -0.5, 0.0085); w.rohr(M.schwarz, 0.0045, 0.001, 0, 0.084, -0.7806); w.ring(A, 0.0088, 0.0024, 0, 0.084, -0.775);
    w.profil(H, weich([[-0.54, 0.08], [-0.2, 0.084], [0.03, 0.09], [0.07, 0.07], [0.12, 0.084], [0.2, 0.108], [0.32, 0.104], [0.372, 0.09], [0.376, -0.036], [0.27, -0.012], [0.16, 0.014], [0.1, -0.006], [0.062, -0.012], [0.044, 0.03], [-0.02, 0.044], [-0.2, 0.05], [-0.44, 0.058]], 110), 0.036); w.rohr(A, 0.0165, 0.05, 0, 0.07, -0.545, 0.011); w.box(M.kunst, 0.038, 0.128, 0.014, 0, 0.028, 0.382); w.box(A, 0.0395, 0.13, 0.006, 0, 0.028, 0.372);
    w.klotz(M.stahl, 0.034, 0.036, 0.19, 0, 0.088, -0.085, 0.008); for (const x of [-0.0206, 0.0206]) { w.platte(A, sternform(0.011, 0.0045, 4), 0.003, x, 0.052, -0.22, 0, Math.PI / 2); w.platte(A, sternform(0.013, 0.005, 4), 0.003, x, 0.045, 0.25, 0, Math.PI / 2); } w.box(A, 0.0395, 0.006, 0.05, 0, 0.03, 0.08, 0.25);
    w.rohr(A, 0.0145, 0.24, 0, 0.145, -0.09, 0.0145, 20); w.rohr(M.metall, 0.0215, 0.055, 0, 0.145, -0.232, 0.0235, 20); w.rohr(M.metall, 0.019, 0.045, 0, 0.145, 0.05, 0.0165, 20); w.rohr(M.glas, 0.02, 0.003, 0, 0.145, -0.2605); w.rohr(M.glas, 0.0165, 0.002, 0, 0.145, 0.0735); for (const z of [-0.15, -0.03]) { w.ring(M.metall, 0.0155, 0.0035, 0, 0.145, z); w.box(M.metall, 0.012, 0.03, 0.014, 0, 0.118, z); } w.rohr(M.metall, 0.008, 0.012, 0, 0.165, -0.09).rotation.x = 0;
    const [s, o] = w.gruppe(); o.stab(M.stahl, 0.0045, [0.014, 0.09, -0.012], [0.05, 0.068, 0.004]); o.kugel(M.stahl, 0.01, 0.054, 0.065, 0.006); w.buegel(0.044, -0.03, 0.022, A); w.box(M.stahl, 0.004, 0.02, 0.004, 0, 0.034, -0.03, 0.25);
    w.schlauch(M.leder, [[0, 0.05, -0.46], [-0.012, -0.01, -0.3], [-0.018, -0.045, -0.08], [-0.012, -0.035, 0.14], [0, -0.002, 0.29]], 0.0055, { ecken: 6 });
    return { muendung: [0, 0.084, -0.79], schieber: s, hub: 0.075, huefte: [0.16, -0.225, -0.5], ziel: [0, -0.145, -0.25] };
  },
  unterhebelbuechse(g, w, F) {
    const H = holz(), B = F ?? M.messing; w.rohr(M.metall, 0.0125, 0.54, 0, 0.1, -0.43, 0.0115, 8); w.rohr(M.schwarz, 0.0055, 0.001, 0, 0.1, -0.7006); w.rohr(M.metall, 0.0095, 0.48, 0, 0.074, -0.4); w.ring(B, 0.013, 0.003, 0, 0.1, -0.56); w.ring(B, 0.0105, 0.003, 0, 0.074, -0.56); w.rohr(B, 0.0105, 0.016, 0, 0.074, -0.645);
    w.profil(B, weich([[-0.16, 0.116], [0.0, 0.118], [0.03, 0.108], [0.034, 0.06], [-0.02, 0.05], [-0.16, 0.054]], 40), 0.036); w.box(M.dunkel, 0.003, 0.014, 0.05, 0.0195, 0.09, -0.07); for (const [y, z] of [[0.104, -0.13], [0.07, -0.13], [0.07, 0.01]]) w.stab(M.stahl, 0.0035, [-0.0215, y, z], [0.0215, y, z]);
    w.profil(H, weich([[-0.36, 0.092], [-0.16, 0.094], [-0.16, 0.056], [-0.35, 0.062]], 30), 0.036); w.box(B, 0.0365, 0.034, 0.014, 0, 0.077, -0.36); w.profil(H, weich([[0.02, 0.104], [0.1, 0.082], [0.24, 0.078], [0.345, 0.082], [0.36, -0.03], [0.24, 0.004], [0.11, 0.034], [0.03, 0.052]], 60), 0.032); w.box(B, 0.036, 0.12, 0.008, 0, 0.025, 0.362, -0.08);
    const [s, o] = w.gruppe(); o.schlauch(M.stahl, [[0, 0.05, -0.05], [0, 0.026, -0.052], [0, 0.012, -0.03], [0, 0.018, 0.0], [0, 0.03, 0.02], [0, 0.012, 0.045], [0, -0.014, 0.085], [0, -0.012, 0.12], [0, 0.012, 0.118], [0, 0.034, 0.08], [0, 0.046, 0.045]], 0.0042, { ecken: 8 }); w.box(M.stahl, 0.004, 0.018, 0.004, 0, 0.038, -0.02, 0.25);
    w.profil(M.stahl, [[0.018, 0.116], [0.036, 0.127], [0.044, 0.122], [0.034, 0.104]], 0.007); w.profil(M.metall, [[-0.692, 0.111], [-0.68, 0.1265], [-0.672, 0.111]], 0.003); w.box(M.leucht, 0.003, 0.003, 0.001, 0, 0.1235, -0.6735); for (const x of [-0.0055, 0.0055]) w.box(M.metall, 0.005, 0.013, 0.005, x, 0.1205, -0.2);
    return { muendung: [0, 0.1, -0.71], schieber: s, hub: 0.045, huefte: [0.15, -0.215, -0.48], ziel: [0, -0.133, -0.33] };
  },
  schweresgewehr(g, w, F) {
    const K = F ?? M.oliv; w.klotz(M.metall, 0.054, 0.072, 0.36, 0, 0.082, -0.12, 0.01); w.klotz(K, 0.06, 0.05, 0.3, 0, 0.074, -0.43, 0.012); for (let k = 0; k < 5; k++) for (const x of [-0.031, 0.031]) w.box(M.dunkel, 0.002, 0.016, 0.034, x, 0.078, -0.33 - k * 0.05); w.klotz(M.kunst, 0.022, 0.009, 0.46, 0, 0.122, -0.33, 0.002);
    w.rohr(M.metall, 0.0165, 0.42, 0, 0.084, -0.75, 0.0145, 20); kreis(6, (a) => w.rohr(M.dunkel, 0.0035, 0.34, Math.cos(a) * 0.0155, 0.084 + Math.sin(a) * 0.0155, -0.74, 0.003, 6)); w.klotz(M.stahl, 0.058, 0.036, 0.1, 0, 0.084, -0.985, 0.01); for (const z of [-0.957, -0.985, -1.013]) w.box(M.dunkel, 0.0585, 0.02, 0.012, 0, 0.084, z, 0, 0.0); w.rohr(M.schwarz, 0.009, 0.001, 0, 0.084, -1.0356);
    w.klotz(M.kunst, 0.034, 0.1, 0.085, 0, 0.006, -0.17, 0.006, 0.08); w.box(M.grau, 0.036, 0.008, 0.09, 0, -0.046, -0.174, 0.08); w.profil(M.kunst, [[0.0, 0.05], [0.036, 0.05], [0.066, -0.035], [0.026, -0.042], [-0.006, 0.03]], 0.032); w.buegel(0.046, -0.045, 0.022); w.box(M.rot, 0.005, 0.02, 0.005, 0, 0.034, -0.045, 0.25);
    w.box(M.metall, 0.018, 0.02, 0.26, 0, 0.1, 0.18); w.rohr(M.stahl, 0.0085, 0.2, 0, 0.062, 0.16); for (let k = 0; k < 11; k++) w.ring(M.grau, 0.0115, 0.0024, 0, 0.062, 0.08 + k * 0.016); w.profil(K, [[0.09, 0.118], [0.25, 0.118], [0.25, 0.134], [0.09, 0.13]], 0.034); w.profil(K, [[0.27, 0.12], [0.33, 0.12], [0.33, -0.03], [0.3, -0.03], [0.27, 0.03]], 0.04); w.box(M.kunst, 0.05, 0.165, 0.024, 0, 0.045, 0.348);
    w.rohr(M.metall, 0.021, 0.28, 0, 0.17, -0.13, 0.021, 22); w.rohr(M.metall, 0.03, 0.1, 0, 0.17, -0.32, 0.034, 22); w.rohr(M.metall, 0.027, 0.06, 0, 0.17, 0.035, 0.023, 22); w.rohr(M.glas, 0.03, 0.003, 0, 0.17, -0.3715); w.rohr(M.glas, 0.023, 0.002, 0, 0.17, 0.066); for (const z of [-0.2, -0.06]) w.klotz(M.kunst, 0.03, 0.05, 0.024, 0, 0.14, z, 0.004); for (const [x, y, r] of [[0, 0.198, 0], [0.028, 0.17, Math.PI / 2]]) w.legen(new THREE.CylinderGeometry(0.0125, 0.0125, 0.014, 14), M.grau, x, y, -0.13, 0, 0, r);
    for (const x of [-1, 1]) { w.stab(M.metall, 0.007, [x * 0.018, 0.05, -0.55], [x * 0.034, 0.006, -0.36], 0.006); w.kugel(M.kunst, 0.01, x * 0.034, 0.006, -0.355); }
    const [s, o] = w.gruppe(); o.stab(M.stahl, 0.006, [0.02, 0.092, 0.0], [0.066, 0.07, 0.006]); o.kugel(M.kunst, 0.013, 0.07, 0.068, 0.007);
    return { muendung: [0, 0.084, -1.045], schieber: s, hub: 0.09, huefte: [0.17, -0.235, -0.5], ziel: [0, -0.17, -0.25] };
  },
  einzelrohr(g, w, F) {
    const H = holz(); w.rohr(F ?? M.oliv, 0.032, 0.33, 0, 0.1, -0.33, 0.032, 24); w.rohr(M.metall, 0.036, 0.026, 0, 0.1, -0.49, 0.036, 24); w.rohr(M.schwarz, 0.027, 0.001, 0, 0.1, -0.5035, 0.027, 24); w.rohr(M.metall, 0.036, 0.04, 0, 0.1, -0.165, 0.036, 24); for (const z of [-0.25, -0.4]) w.ring(M.metall, 0.0325, 0.003, 0, 0.1, z);
    w.profil(M.metall, [[-0.15, 0.13], [-0.03, 0.128], [0.02, 0.108], [0.03, 0.06], [-0.06, 0.044], [-0.15, 0.062]], 0.044); w.stab(M.stahl, 0.009, [-0.026, 0.066, -0.13], [0.026, 0.066, -0.13]); w.profil(H, weich([[-0.4, 0.07], [-0.2, 0.074], [-0.2, 0.046], [-0.38, 0.046]], 30), 0.05);
    w.profil(H, weich([[0.0, 0.106], [0.1, 0.084], [0.24, 0.086], [0.32, 0.08], [0.324, -0.045], [0.22, -0.01], [0.11, 0.016], [0.078, -0.012], [0.046, -0.014], [0.03, 0.05]], 70), 0.036); w.box(M.kunst, 0.042, 0.13, 0.02, 0, 0.018, 0.33); w.box(F ?? M.oliv, 0.0375, 0.02, 0.012, 0, 0.055, 0.2);
    const [s, o] = w.gruppe(); o.box(M.stahl, 0.012, 0.007, 0.034, 0, 0.133, -0.012); o.kugel(M.stahl, 0.0065, 0, 0.134, 0.008); w.buegel(0.05, -0.035, 0.022); w.box(M.stahl, 0.005, 0.02, 0.005, 0, 0.04, -0.035, 0.25);
    for (const x of [-0.013, 0.013]) w.box(M.metall, 0.003, 0.05, 0.004, x, 0.158, -0.2); for (const y of [0.146, 0.1815]) w.box(M.metall, 0.029, 0.003, 0.004, 0, y, -0.2); w.box(M.metall, 0.003, 0.03, 0.005, 0, 0.142, -0.47); w.box(M.leucht, 0.004, 0.004, 0.002, 0, 0.156, -0.467);
    return { muendung: [0, 0.1, -0.515], schieber: s, hub: 0.012, huefte: [0.165, -0.225, -0.46], ziel: [0, -0.166, -0.36] };
  },
  vierling(g, w, F) {
    const K = F ?? M.oliv, R = [[-0.033, 0.133], [0.033, 0.133], [-0.033, 0.067], [0.033, 0.067]]; w.klotz(K, 0.142, 0.142, 0.27, 0, 0.1, -0.33, 0.014); w.klotz(M.metall, 0.15, 0.15, 0.022, 0, 0.1, -0.46, 0.016); w.klotz(M.metall, 0.15, 0.15, 0.03, 0, 0.1, -0.19, 0.016);
    for (const [x, y] of R) { w.rohr(M.stahl, 0.0285, 0.012, x, y, -0.476, 0.0285, 22); w.rohr(M.schwarz, 0.0245, 0.001, x, y, -0.4825, 0.0245, 22); } for (const x of [-0.0725, 0.0725]) { w.box(M.dunkel, 0.003, 0.02, 0.18, x, 0.1, -0.33); for (const z of [-0.26, -0.4]) w.box(M.messing, 0.004, 0.012, 0.012, x, 0.135, z); }
    const [s, o] = w.gruppe(0, 0.1, -0.165); o.rohr(M.grau, 0.052, 0.022, 0, 0, 0, 0.056, 8); kreis(4, (a) => o.rohr(M.messing, 0.012, 0.026, Math.cos(a + 0.785) * 0.03, Math.sin(a + 0.785) * 0.03, 0.002)); o.rohr(M.stahl, 0.009, 0.034, 0, 0, 0.004); // Zündkranz dreht beim Schuss weiter
    w.klotz(M.metall, 0.05, 0.062, 0.17, 0, 0.09, -0.075, 0.008); w.profil(M.kunst, [[-0.01, 0.062], [0.03, 0.062], [0.058, -0.03], [0.018, -0.036], [-0.016, 0.04]], 0.034); w.klotz(M.kunst, 0.03, 0.085, 0.036, 0, -0.004, -0.36, 0.007, -0.1); w.buegel(0.056, -0.045, 0.022); w.box(M.stahl, 0.005, 0.02, 0.005, 0, 0.046, -0.045, 0.25);
    w.rohr(M.metall, 0.013, 0.2, 0, 0.098, 0.1); w.profil(M.kunst, [[0.16, 0.118], [0.27, 0.112], [0.276, -0.02], [0.25, -0.026], [0.22, 0.05], [0.16, 0.07]], 0.036); w.box(M.dunkel, 0.044, 0.14, 0.018, 0, 0.046, 0.286);
    w.rohr(M.metall, 0.013, 0.08, -0.05, 0.185, -0.2, 0.015); w.box(M.metall, 0.02, 0.02, 0.02, -0.05, 0.17, -0.2); w.rohr(M.glas, 0.012, 0.001, -0.05, 0.185, -0.2405); w.box(M.metall, 0.004, 0.02, 0.006, 0, 0.183, -0.45); w.box(M.leucht, 0.004, 0.004, 0.002, 0, 0.19, -0.446); for (const x of [-0.008, 0.008]) w.box(M.metall, 0.005, 0.016, 0.006, x, 0.183, -0.19);
    return { muendung: [0, 0.1, -0.49], schieber: s, hub: 0, dreh: Math.PI / 2, huefte: [0.19, -0.25, -0.48], ziel: [0, -0.2, -0.4] };
  },
  handmoerser(g, w, F) {
    const H = holz(), B = F ?? M.messing; w.drehteil(B, [[-0.31, 0], [-0.31, 0.044], [-0.318, 0.05], [-0.3, 0.054], [-0.28, 0.05], [-0.26, 0.044], [-0.17, 0.042], [-0.16, 0.047], [-0.148, 0.047], [-0.14, 0.04], [-0.1, 0.034], [-0.09, 0.038], [-0.078, 0.038], [-0.07, 0.02], [-0.07, 0]], 0, 0.104, 0); w.rohr(M.schwarz, 0.042, 0.002, 0, 0.104, -0.311, 0.042, 28);
    for (const x of [-0.05, 0.05]) w.stab(B, 0.009, [x * 0.7, 0.104, -0.19], [x * 1.16, 0.104, -0.19]);
    w.profil(H, weich([[-0.25, 0.076], [-0.15, 0.07], [-0.07, 0.09], [0.0, 0.112], [0.05, 0.102], [0.12, 0.07], [0.2, 0.062], [0.26, 0.052], [0.264, -0.06], [0.18, -0.026], [0.1, 0.006], [0.04, 0.03], [-0.1, 0.032], [-0.22, 0.04]], 90), 0.05); w.box(B, 0.054, 0.116, 0.01, 0, -0.004, 0.266, -0.03); w.schlauch(B, [[0, 0.036, -0.09], [0, 0.0, -0.06], [0, 0.0, 0.0], [0, 0.03, 0.03]], 0.004, { ecken: 8 }); w.box(M.stahl, 0.005, 0.022, 0.005, 0, 0.022, -0.03, 0.25);
    for (const x of [-0.028, 0.028]) w.platte(B, weich([[-0.06, 0.0], [-0.02, 0.018], [0.05, 0.012], [0.07, -0.004], [0.01, -0.016]], 30), 0.003, x, 0.084, -0.03, 0, -Math.PI / 2);
    const [s, o] = w.gruppe(); o.profil(M.stahl, weich([[-0.01, 0.1], [0.006, 0.132], [-0.014, 0.146], [-0.004, 0.152], [0.02, 0.136], [0.014, 0.1]], 30), 0.008, 0.034); o.box(M.grau, 0.012, 0.012, 0.012, 0.034, 0.148, -0.014); w.box(M.stahl, 0.012, 0.012, 0.026, 0.034, 0.118, -0.05);
    w.box(M.stahl, 0.004, 0.012, 0.006, 0, 0.162, -0.296);
    return { muendung: [0, 0.104, -0.325], schieber: s, hub: 0.02, huefte: [0.155, -0.22, -0.42], ziel: [0, -0.176, -0.36] };
  },
};

// userData: muendung, schieber (bewegt sich beim Schuss um hub oder dreht um dreh), huefte und ziel = Lage in der Hand,
// leben(zeit, kick, voll) = bewegte Teile, kick ist direkt nach dem Schuss 1, voll der Rest im Magazin von 0 bis 1. Ohne waffe entsteht die Leihwaffe.
export function waffenModell(typ, waffe = null) {
  const eigen = waffe && { ...waffe, typ }, form = eigen ? formVon(eigen) : typ, L = LEGENDEN[form], g = new THREE.Group(), w = werkzeug(g);
  g.userData = L ? L.bau(g, w) : BAU[form](g, w, eigen && designStoff(designVon(eigen)));
  g.userData.muendung = new THREE.Vector3(...g.userData.muendung); altern(g, eigen?.zustand ?? 1);
  g.userData.leben?.(0); return g;
}
// Farben für Leuchtspur, Mündungsfeuer und Funken, dazu der eigene Klang. Nur legendäre Ausführungen haben das.
export const effektVon = (w) => (w && LEGENDEN[formVon(w)]?.effekt) || null;

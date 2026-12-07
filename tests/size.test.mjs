// Node test, Kn33-box v4.2: knee SIZE (js/kneescale.js, one uniform scale of every knee file) and the portals in the pose
// now (js/kneemath.js portalNow: they follow the patellar tendon, so at 90° the patella / tendon come up to the box wall).
// Reads knee.glb, so it needs `cd tools/parts && npm install` first. Run: node tests/size.test.mjs
import { readFileSync } from 'fs';
import { readKnee } from '../tools/parts/kneeglb.mjs';
import { scaleFor, setKneeSize, scaleSDF, scaleMotion, scaleArray, KS, SAWBONE_ALAM_MM } from '../js/kneescale.js';
import { buildPoseModel, solvePose, vertexNormals, pickNormals, poseParams, useShaft, shaftDir, useTable } from '../js/posefit.js';
import { lineWeights, blendLine, apply4, portalWeight, portalNow } from '../js/kneemath.js';
import { boxFrame, kneePlacement, tibPoint, dist } from '../js/boxmath.js';

let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const f1 = x => x.toFixed(1);

// ---- 1. the size setting
const T = 35.1;
ok(Math.abs(scaleFor('sawbone', T) * T - SAWBONE_ALAM_MM) < 1e-9 && SAWBONE_ALAM_MM === 65, `Sawbone size: AL–AM 65 mm (×${scaleFor('sawbone', T).toFixed(3)})`);
ok(Math.abs(scaleFor('box', T, 67) * T - 67) < 1e-9 && Math.abs(scaleFor('box', T, 200) * T - 90) < 1e-9 && Math.abs(scaleFor('box', T, null) * T - 65) < 1e-9,
  'Your holes: AL–AM = the hole spacing (67 mm), at most 90 mm; no box yet = Sawbone size');
ok(scaleFor('true', T, 67) === 1 && setKneeSize('nonsense', T).mode === 'sawbone' && setKneeSize('true', T).s === 1, 'True size = ×1; an unknown setting = Sawbone');

// ---- 2. the files, true size and Sawbone size (s = 65 / 35.1)
const k1 = await readKnee(), k2 = await readKnee(), s = scaleFor('sawbone', k1.man.numbers.alAmMM);
for (const p of Object.values(k2.parts)) scaleArray(p.pos, s);
scaleSDF(k2.sdf, s);
const motion1 = JSON.parse(readFileSync(new URL('../models/knee/motion.json', import.meta.url)));
const motion2 = scaleMotion(JSON.parse(readFileSync(new URL('../models/knee/motion.json', import.meta.url))), s);
let worst = 0;
for (const key of ['femur', 'tibia', 'patella', 'menisci']) for (let i = 0; i < 200; i++) {
  const p = [(Math.random() - 0.5) * 0.12, (Math.random() - 0.5) * 0.16, (Math.random() - 0.5) * 0.12];
  worst = Math.max(worst, Math.abs(k2.sdf.fields[key].dist(p[0] * s, p[1] * s, p[2] * s) - s * k1.sdf.fields[key].dist(...p)));
}
ok(worst < 1e-6, `scaled distance fields: d(s·p) = s·d(p) (worst ${(worst * 1000).toFixed(4)} mm, 800 points)`);
ok(Math.abs(motion2.rows[18].t[2] - s * motion1.rows[18].t[2]) < 1e-12 && motion2.rows[18].q.join() === motion1.rows[18].q.join(), 'motion table: translations × s, turns kept');

// ---- 3. knee positions on the big knee: the same motion, s times larger
function model(k, motion, scale) {
  const P = k.parts, F = k.sdf.fields, tib = { ...k.man.tibia }, n = k.man.numbers;
  const cat = (a, b) => { const o = new Float32Array(a.length + b.length); o.set(a); o.set(b, a.length); return o; };
  const V = P.femoral_cartilage.pos;
  const m = buildPoseModel({ tib, cartV: V, cartN: pickNormals(V, vertexNormals(V, P.femoral_cartilage.idx), tib), femV: P.femur.pos, tibV: P.tibia.pos,
    patV: cat(P.patella.pos, P.patellar_cartilage.pos), patCartV: P.patellar_cartilage.pos, level: false, scale,
    tibDist: (x, y, z) => Math.min(F.tibia.dist(x, y, z), F.menisci.dist(x, y, z)), femDist: (x, y, z) => F.femur.dist(x, y, z) });
  useShaft(m, shaftDir(tib, n.mriFlexionDeg, n.femurCoronalDeg));
  m.motion = motion; m.tibDistCart = (x, y, z) => F.tibia.dist(x, y, z);
  return m;
}
useTable(true);
const m1 = model(k1, motion1, 1), m2 = model(k2, motion2, s);
ok(!m1.error && !m2.error && m2.pat && Math.abs(m2.pat.Lt - s * m1.pat.Lt) < 0.0005, `pose model on the big knee: tendon ${f1(m2.pat.Lt * 1000)} mm = ${s.toFixed(2)} × ${f1(m1.pat.Lt * 1000)} mm`);
const R = {};
for (const flex of [0, 45, 90]) {
  const a = solvePose(m1, poseParams('flex90', { flexDeg: flex }, m1.restFlex)), b = solvePose(m2, poseParams('flex90', { flexDeg: flex }, m2.restFlex));
  const dT = Math.hypot(b.F[12] - s * a.F[12], b.F[13] - s * a.F[13], b.F[14] - s * a.F[14]) * 1000;
  const dR = Math.max(...[0, 1, 2, 4, 5, 6, 8, 9, 10].map(i => Math.abs(b.F[i] - a.F[i])));
  const pR = Math.max(...[0, 1, 2, 4, 5, 6, 8, 9, 10].map(i => Math.abs(b.P[i] - a.P[i])));
  ok(dT < 0.05 && dR < 1e-9 && pR < 0.02 && Math.abs(b.gapMM.med - s * a.gapMM.med) < 0.05,
    `${flex}°: femur moves the same (turn equal, shift ${dT.toFixed(3)} mm off s×), patella turn within ${(Math.asin(Math.min(1, pR)) * 180 / Math.PI).toFixed(1)}°, gap ${f1(b.gapMM.med)} mm`);
  R[flex] = { a, b };
}

// ---- 4. portals in the pose now: 3 mm in front of the tendon at 90° (true size), and s times that on the big knee
function portals(k, r) {
  const pt = k.parts.patellar_tendon.pos, F = k.sdf.fields, w = lineWeights(pt, p => F.tibia.dist(...p) - F.patella.dist(...p));
  const pm = { al: k.man.portalsMM.al.map(x => x * (k === k2 ? s : 1)), am: k.man.portalsMM.am.map(x => x * (k === k2 ? s : 1)) };
  const now = { al: portalNow(pm.al, portalWeight(pm.al, pt, w), r.P), am: portalNow(pm.am, portalWeight(pm.am, pt, w), r.P) };
  const tend = blendLine(pt, w, r.P, new Float32Array(pt.length));
  let front = -1;                                         // the tendon's front at the AL portal height (±1.5 mm)
  for (let i = 0; i < tend.length; i += 3) if (Math.abs(tend[i + 1] * 1000 - pm.al[1]) < 1.5 * (k === k2 ? s : 1)) front = Math.max(front, tend[i + 2] * 1000);
  let pat = -1;                                           // the patella's front
  for (let i = 0; i < k.parts.patella.pos.length; i += 3) pat = Math.max(pat, apply4(r.P, [k.parts.patella.pos[i], k.parts.patella.pos[i + 1], k.parts.patella.pos[i + 2]])[2] * 1000);
  return { pm, now, front, pat };
}
const q0 = portals(k1, R[0].a), q90 = portals(k1, R[90].a), Q90 = portals(k2, R[90].b);
ok(Math.abs(q0.now.al[2] - q0.pm.al[2]) < 1.5 && Math.abs(q0.now.al[0] - q0.pm.al[0]) < 1.5, `0°: AL portal stays where the files put it (z ${f1(q0.now.al[2])} vs ${f1(q0.pm.al[2])} mm)`);
ok(Math.abs(q90.now.al[2] - (q90.front + 3)) < 1.5 && q90.pm.al[2] - q90.now.al[2] > 10,
  `90°: AL portal 3 mm in front of the tendon (z ${f1(q90.now.al[2])}, tendon front ${f1(q90.front)} mm), ${f1(q90.pm.al[2] - q90.now.al[2])} mm further back than the MRI point`);
ok(q90.now.al[1] === q90.pm.al[1] && q90.now.am[1] === q90.pm.am[1], '90°: portals keep their height above the joint line');
ok(q90.now.al[2] - q90.pat < 12, `90°: patella front ${f1(q90.now.al[2] - q90.pat)} mm behind the AL portal (was ${f1(q90.pm.al[2] - q90.pat)} mm with the MRI portal)`);
const off = Math.max(...['al', 'am'].map(key => Math.hypot(...[0, 1, 2].map(i => Q90.now[key][i] - s * q90.now[key][i]))));
ok(off < 0.6, `Sawbone size, 90°: portals = s × the true ones (within ${off.toFixed(2)} mm); AL–AM ${f1(dist(Q90.now.al, Q90.now.am))} mm`);

// ---- 5. in a box with AL–AM 65 mm (AM 5 mm lower, as the portals): both portals on their holes at 90°, the tendon at the wall (3 mm skin × s)
const tib = k2.man.tibia, eye = [0, 1.3, 1];
const fr = boxFrame([-0.0325, 1, 0], [0.0325, 0.9946, 0], [0, 1.08, -0.06], eye);   // AM ~3 mm × s lower than AL (SPEC)
const pl = kneePlacement(fr, tib, Q90.now, 'front', { flexDeg: 90 });
ok(pl.errMM.al < 1e-6 && pl.errMM.am < 3 && !pl.warn, `box AL–AM 65 mm (AM 5 mm lower), 90°: AL portal exactly on AL, AM ${f1(pl.errMM.am)} mm from AM (no warning)`);
const ap = v => [0, 1, 2].map(r => pl.R[3 * r] * v[0] + pl.R[3 * r + 1] * v[1] + pl.R[3 * r + 2] * v[2] + pl.t[r]);
const n = fr.holes.al.n, wallDepth = p => (p[0] - fr.holes.al.p[0]) * n[0] + (p[1] - fr.holes.al.p[1]) * n[1] + (p[2] - fr.holes.al.p[2]) * n[2];
let minT = Infinity;                                       // the tendon's nearest point to the wall (depth behind it, mm)
const pt = k2.parts.patellar_tendon.pos, F2 = k2.sdf.fields, w2 = lineWeights(pt, p => F2.tibia.dist(...p) - F2.patella.dist(...p)), tend = blendLine(pt, w2, R[90].b.P, new Float32Array(pt.length));
for (let i = 0; i < tend.length; i += 3) minT = Math.min(minT, wallDepth(ap([tend[i], tend[i + 1], tend[i + 2]])) * 1000);
let minP = Infinity;
for (let i = 0; i < k2.parts.patella.pos.length; i += 3) minP = Math.min(minP, wallDepth(ap(apply4(R[90].b.P, [k2.parts.patella.pos[i], k2.parts.patella.pos[i + 1], k2.parts.patella.pos[i + 2]]))) * 1000);
ok(minT > -2 && minT < 4 * s, `90°: the tendon reaches the wall (${f1(minT)} mm behind it; skin 3 mm × ${s.toFixed(2)})`);
ok(minP < 25, `90°: patella front ${f1(minP)} mm behind the wall (true-size MRI portals: ${f1((q90.pm.al[2] - q90.pat) * s)} mm)`);
KS.s = 1;
console.log(fails ? `\n${fails} FAILED` : '\nall passed');
process.exit(fails ? 1 : 0);

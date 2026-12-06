// TRUE knee for Kn33-box: Open Knee(s) specimen oks003 (LEFT knee, female, 25 y) at real size and shape. No fit, no warp.
// Steps: read the STLs (mm, MRI frame: +x medial, +y anterior, +z proximal) -> lighter meshes (meshopt, ~135k triangles)
// -> MIRROR to a RIGHT knee (x -> -x, triangle winding fixed) -> ONE rigid move into the app frame -> portal points
// -> models/knee/knee.glb (Draco) + knee_sdf.bin (signed distance fields) + manifest.json. Prints numbers only.
// App frame (metres): origin J = joint centre (middle of the two tibial plateau centres), +x medial, +y up the tibia
// (tibial long axis), +z front. The MRI pose is the rest pose (the femur keeps its MRI flexion).
// Run: bash ../atlas/fetch.sh (once), then cd tools/parts && npm install && node trueknee.mjs   (~2–4 min)
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';
import { Document, NodeIO } from '@gltf-transform/core';
import { KHRDracoMeshCompression } from '@gltf-transform/extensions';
import draco3d from 'draco3dgltf';
import { MeshoptSimplifier } from 'meshoptimizer';
import { readSTL } from './stl.mjs';
import { edgeStats } from './close.mjs';
import { makeDistance, buildField, packSDF, boxOf } from './sdfbuild.mjs';
import { parseSDF } from '../../js/sdf.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SRC = path.join(ROOT, 'tools/atlas/oks003'), OUT = path.join(ROOT, process.env.KNEE_OUT || 'models/knee');
const t0 = Date.now(), log = s => console.log(s);

// part name -> [STL file, target triangles]. Total ~135k.
const PARTS = {
  femur: ['FMB_EMK_01', 30000], femoral_cartilage: ['FMC_EMK_02', 24000],
  tibia: ['TBB_EMK_01', 24000], tibial_cartilage_m: ['TBC-M_EMK_03', 8000], tibial_cartilage_l: ['TBC-L_EMK_01', 8000],
  patella: ['PTB_EMK_01', 10000], patellar_cartilage: ['PTC_EMK_01', 8000],
  meniscus_m: ['MNS-M_EMK_03', 7000], meniscus_l: ['MNS-L_EMK_03', 7000],
  acl: ['ACL_EMK_03', 2400], pcl: ['PCL_EMK_02', 2400], patellar_tendon: ['PTL_EMK_02', 4000],
  mcl: ['MCL_EMK_01', 3000], lcl: ['LCL_EMK_02', 1500],   // phase 2b: collateral ligaments (fixed on their footprints)
};
// SDF fields (hard surfaces that stop an instrument). Each moves with its bone later (phase 2 positions).
const FIELDS = { femur: ['femur', 'femoral_cartilage'], tibia: ['tibia', 'tibial_cartilage_m', 'tibial_cartilage_l'],
  patella: ['patella', 'patellar_cartilage'], menisci: ['meniscus_m', 'meniscus_l'] };
const AXIS_MM = { tibia: 20, femur: 45 };   // shaft lengths used for the axes (tibia: below the tubercle; the scan is short)
const PORTAL = { aboveMM: 10, amMedialMM: 10, skinMM: 3 };   // AL / AM rule (SPEC.md); skin over the tendon front

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => mul(a, 1 / Math.hypot(...a));
const vtx = (V, i) => [V[3 * i], V[3 * i + 1], V[3 * i + 2]];

// ---------- 1. read, mirror (left -> right), lighter meshes ----------
await MeshoptSimplifier.ready;
const M = {};
for (const [name, [file, target]] of Object.entries(PARTS)) {
  const f = path.join(SRC, file + '.stl');
  if (!fs.existsSync(f)) throw new Error(`missing ${file}.stl: run tools/atlas/fetch.sh`);
  const { pos, idx } = readSTL(f);
  for (let i = 0; i < pos.length; i += 3) pos[i] = -pos[i];                               // mirror: x -> -x
  for (let t = 0; t < idx.length; t += 3) { const b = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = b; }   // fix winding
  let I = idx;
  if (idx.length / 3 > target) [I] = MeshoptSimplifier.simplify(idx, pos, 3, target * 3, 0.01, ['LockBorder']);
  const used = new Int32Array(pos.length / 3).fill(-1), V = [];
  const T = new Uint32Array(I.length);
  for (let k = 0; k < I.length; k++) {
    const v = I[k];
    if (used[v] < 0) { used[v] = V.length / 3; V.push(pos[3 * v], pos[3 * v + 1], pos[3 * v + 2]); }
    T[k] = used[v];
  }
  M[name] = { V: Float64Array.from(V), T, rawTris: idx.length / 3 };
}

// ---------- 2. app frame (from the mirrored MRI frame: medial = -x, anterior = +y, proximal = +z) ----------
/** Area-weighted centre of the faces whose normal points along `dir` (cos > 0.5): the articular top of a cartilage. */
function faceCentre(m, dir) {
  let A = 0, c = [0, 0, 0];
  for (let t = 0; t < m.T.length; t += 3) {
    const a = vtx(m.V, m.T[t]), b = vtx(m.V, m.T[t + 1]), d = vtx(m.V, m.T[t + 2]), n = cross(sub(b, a), sub(d, a)), L = Math.hypot(...n);
    if (L === 0 || dot(n, dir) / L < 0.5) continue;
    A += L / 2; c = add(c, mul(add(add(a, b), d), L / 6));
  }
  return mul(c, 1 / A);
}
/** Middle of the bone's cross-section at height h along axis a (cut the surface; length-weighted middle of the cut lines). */
function sliceCentre(m, a, h) {
  let c = [0, 0, 0], L = 0;
  for (let t = 0; t < m.T.length; t += 3) {
    const q = [];
    for (let k = 0; k < 3; k++) {
      const p = vtx(m.V, m.T[t + k]), r = vtx(m.V, m.T[t + (k + 1) % 3]);
      if ((p[a] - h) * (r[a] - h) < 0) q.push(add(p, mul(sub(r, p), (h - p[a]) / (r[a] - p[a]))));
    }
    if (q.length === 2) { const l = Math.hypot(...sub(q[1], q[0])); c = add(c, mul(add(q[0], q[1]), l / 2)); L += l; }
  }
  return mul(c, 1 / L);
}
/** Shaft axis: straight line (least squares) through the slice middles from h0 to h1 along axis a (1 mm apart). Unit, pointing up a. */
function shaftAxis(m, a, h0, h1) {
  const P = []; for (let h = h0; h <= h1; h += 1) P.push(sliceCentre(m, a, h));
  const hm = P.reduce((s, p) => s + p[a], 0) / P.length, d = [0, 0, 0];
  for (const b of [0, 1, 2]) {
    if (b === a) { d[b] = 1; continue; }
    const bm = P.reduce((s, p) => s + p[b], 0) / P.length;
    d[b] = P.reduce((s, p) => s + (p[a] - hm) * (p[b] - bm), 0) / P.reduce((s, p) => s + (p[a] - hm) ** 2, 0);
  }
  return unit(d);
}
const range = (m, a) => { let lo = Infinity, hi = -Infinity; for (let i = a; i < m.V.length; i += 3) { lo = Math.min(lo, m.V[i]); hi = Math.max(hi, m.V[i]); } return [lo, hi]; };

const upMRI = [0, 0, 1];
const cM = faceCentre(M.tibial_cartilage_m, upMRI), cL = faceCentre(M.tibial_cartilage_l, upMRI);
const J = mul(add(cM, cL), 0.5);                                             // joint centre (mm, mirrored MRI frame)
const [tz0] = range(M.tibia, 2);
const Y = shaftAxis(M.tibia, 2, tz0 + 3, tz0 + 3 + AXIS_MM.tibia);          // up the tibia: shaft below the tubercle
let X = sub(cM, cL); X = unit(sub(X, mul(Y, dot(X, Y))));                    // medial, square to Y
const Z = cross(X, Y);                                                       // front (right knee: medial × up = front)
const toApp = p => { const v = sub(p, J); return [dot(v, X) / 1000, dot(v, Y) / 1000, dot(v, Z) / 1000]; };   // mm -> m
const patFront = toApp(faceCentre(M.patella, [0, 1, 0]))[2];
if (!(patFront > 0)) throw new Error('mirror check failed: the patella is not in front');
for (const m of Object.values(M)) for (let i = 0; i < m.V.length; i += 3) { const q = toApp([m.V[i], m.V[i + 1], m.V[i + 2]]); m.V[i] = q[0]; m.V[i + 1] = q[1]; m.V[i + 2] = q[2]; }

// ---------- 3. numbers (app frame, mm) ----------
const mmOf = m => Array.from(m.V, v => v * 1000);
function verts(m, keep) { const P = []; for (let i = 0; i < m.V.length; i += 3) { const p = [m.V[i] * 1000, m.V[i + 1] * 1000, m.V[i + 2] * 1000]; if (keep(p)) P.push(p); } return P; }
const span = (P, a) => Math.max(...P.map(p => p[a])) - Math.min(...P.map(p => p[a]));
// joint lines: mean height of the articular top of each tibial cartilage
const jlM = faceCentre({ V: Float64Array.from(mmOf(M.tibial_cartilage_m)), T: M.tibial_cartilage_m.T }, [0, 1, 0])[1];
const jlL = faceCentre({ V: Float64Array.from(mmOf(M.tibial_cartilage_l)), T: M.tibial_cartilage_l.T }, [0, 1, 0])[1];
const condyleW = span(verts(M.femur, p => p[1] < 45), 0);                    // widest across the condyles (up to 45 mm above J)
const plat = verts(M.tibia, p => p[1] > -10);                                // top 10 mm of the tibia (above the tubercle)
const plateauW = span(plat, 0), plateauD = span(plat, 2);
// femoral shaft axis (top of the scan, above the condyles); flexion = its tilt back in the sagittal plane
const fm = { V: Float64Array.from(mmOf(M.femur)), T: M.femur.T }, [, fy1] = range(fm, 1);
const fAx = shaftAxis(fm, 1, fy1 - 3 - AXIS_MM.femur, fy1 - 3);
const flexDeg = Math.atan2(-fAx[2], fAx[1]) * 180 / Math.PI;                 // 0 = straight, + = flexed (femur shaft tilts back)
const varusDeg = Math.atan2(-fAx[0], fAx[1]) * 180 / Math.PI;                // coronal tilt of the femoral shaft (+ = toward lateral)

// ---------- 4. portal points (app frame, mm): patellar tendon cut at each height ----------
function tendonAt(h) {                                                       // tendon section at height h: x range + front z
  const m = M.patellar_tendon, P = [];
  for (let t = 0; t < m.T.length; t += 3) {
    const c = [0, 1, 2].map(k => vtx(m.V, m.T[t + k]).map(v => v * 1000));
    for (let k = 0; k < 3; k++) {
      const a = c[k], b = c[(k + 1) % 3];
      if ((a[1] - h) * (b[1] - h) < 0) { const s = (h - a[1]) / (b[1] - a[1]); P.push(add(a, mul(sub(b, a), s))); }
    }
  }
  if (!P.length) throw new Error(`patellar tendon does not reach ${h.toFixed(1)} mm`);
  return { lat: Math.min(...P.map(p => p[0])), med: Math.max(...P.map(p => p[0])), front: Math.max(...P.map(p => p[2])) };
}
const hAL = jlL + PORTAL.aboveMM, hAM = jlM + PORTAL.aboveMM, tAL = tendonAt(hAL), tAM = tendonAt(hAM);
const r1 = v => +v.toFixed(1);
const portals = { al: [tAL.lat, hAL, tAL.front + PORTAL.skinMM].map(r1), am: [tAM.med + PORTAL.amMedialMM, hAM, tAM.front + PORTAL.skinMM].map(r1) };
const alAm = Math.hypot(...sub(portals.al, portals.am));

// ---------- 5. GLB (Draco) ----------
fs.mkdirSync(OUT, { recursive: true });
const doc = new Document(), buf = doc.createBuffer(), scene = doc.createScene('knee');
doc.createExtension(KHRDracoMeshCompression).setRequired(true).setEncoderOptions({ method: KHRDracoMeshCompression.EncoderMethod.EDGEBREAKER, quantizationBits: { POSITION: 16 } });
for (const [name, m] of Object.entries(M)) {
  const prim = doc.createPrimitive()
    .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(Float32Array.from(m.V)).setBuffer(buf))
    .setIndices(doc.createAccessor().setType('SCALAR').setArray(Uint32Array.from(m.T)).setBuffer(buf));
  scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(prim)));
}
const io = new NodeIO().registerExtensions([KHRDracoMeshCompression]).registerDependencies({
  'draco3d.encoder': await draco3d.createEncoderModule(), 'draco3d.decoder': await draco3d.createDecoderModule() });
const glb = await io.writeBinary(doc);
fs.writeFileSync(path.join(OUT, 'knee.glb'), glb);

// ---------- 6. SDF fields (same code as Kn33-arthos sdf.mjs / bonesdf.mjs: tools/parts/sdfbuild.mjs) ----------
const dist = {};
for (const k of Object.values(FIELDS).flat()) dist[k] = makeDistance(Float32Array.from(M[k].V), M[k].T);
const fields = [];
for (const [key, parts] of Object.entries(FIELDS)) {
  const box = boxOf(parts.map(k => M[k].V), 0.01);
  fields.push({ key, parts, box, ...buildField(parts.map(k => dist[k]), box) });
}
const raw = packSDF(fields, { date: new Date().toISOString().slice(0, 10), source: 'oks003 right (trueknee.mjs)' });
const sdf = parseSDF(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
let seed = 9; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const errs = []; let sideOK = 0, sideN = 0;
for (const [key, parts] of Object.entries(FIELDS)) {
  const exact = (x, y, z) => Math.min(...parts.map(k => dist[k](x, y, z)));
  for (const k of parts) for (let s = 0; s < 400; s++) {
    const V = M[k].V, i = Math.floor(rnd() * V.length / 3), off = (rnd() * 2 - 1) * 0.003;
    const p = [V[3 * i] + off * (rnd() - 0.5), V[3 * i + 1] + off * (rnd() - 0.5), V[3 * i + 2] + off];
    const ex = exact(...p), st = sdf.fields[key].dist(...p);
    errs.push(Math.abs(ex - st) * 1000);
    if (Math.abs(ex) > 0.0003) { sideN++; if (Math.sign(ex) === Math.sign(st)) sideOK++; }
  }
}
errs.sort((a, b) => a - b);
const meanErr = errs.reduce((s, e) => s + e, 0) / errs.length, p99 = errs[Math.floor(errs.length * 0.99)];
const gz = zlib.gzipSync(raw, { level: 9 });
fs.writeFileSync(path.join(OUT, 'knee_sdf.bin'), gz);

// ---------- 7. manifest ----------
const tris = Object.fromEntries(Object.entries(M).map(([k, m]) => [k, m.T.length / 3]));
const closed = Object.fromEntries(Object.entries(M).map(([k, m]) => { const T = []; for (let t = 0; t < m.T.length; t += 3) T.push([m.T[t], m.T[t + 1], m.T[t + 2]]); return [k, edgeStats(T).open]; }));
const numbers = { condyleWidthMM: r1(condyleW), plateauWidthMM: r1(plateauW), plateauDepthMM: r1(plateauD), mriFlexionDeg: r1(flexDeg),
  femurCoronalDeg: r1(varusDeg), alAmMM: r1(alAm), jointLineMM: { medial: r1(jlM), lateral: r1(jlL) } };
const man = {
  source: 'Open Knee(s) oks003 (left knee, female, 25 y), MRC_*_LVTIT surfaces, simtk.org/projects/openknee, CC BY-SA 3.0',
  side: 'right (mirrored from the left oks003; the app mirrors it back for a left knee)',
  frame: 'metres; origin = joint centre (middle of the two tibial plateau centres); +x medial, +y up the tibia, +z front; MRI pose = rest pose',
  tibia: { J: [0, 0, 0], e2: [1, 0, 0], u: [0, 1, 0], e1: [0, 0, 1] },
  // MRI (mm, left knee) -> app: mirror x, then p_app = [X·(p−J), Y·(p−J), Z·(p−J)] / 1000 (tools/motion uses it)
  mriFrame: { mirrorX: true, J: J.map(v => +v.toFixed(6)), X: X.map(v => +v.toFixed(9)), Y: Y.map(v => +v.toFixed(9)), Z: Z.map(v => +v.toFixed(9)) },
  portalsMM: portals, portalRule: PORTAL, numbers, tris, openEdges: closed,
  glb: { file: 'knee.glb', bytes: glb.length, parts: Object.keys(PARTS) },
  sdf: { file: 'knee_sdf.bin', bytes: gz.length, fields: fields.map(f => ({ key: f.key, parts: f.parts })),
    meanErrMM: +meanErr.toFixed(3), p99ErrMM: +p99.toFixed(3), sideRightPct: +(100 * sideOK / sideN).toFixed(1) },
};
fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(man, null, 2));

// ---------- numbers only ----------
const total = Object.values(tris).reduce((s, n) => s + n, 0);
log(`triangles ${total} (${Object.entries(tris).map(([k, n]) => `${k} ${n}`).join(', ')})`);
log(`condyle width ${r1(condyleW)} mm · plateau width ${r1(plateauW)} mm, depth ${r1(plateauD)} mm`);
log(`MRI flexion ${r1(flexDeg)}° (femur coronal tilt ${r1(varusDeg)}°) · joint line medial ${r1(jlM)} mm, lateral ${r1(jlL)} mm`);
log(`portals (mm, x medial, y up, z front): AL ${portals.al.join(', ')} · AM ${portals.am.join(', ')} · AL–AM ${r1(alAm)} mm`);
log(`SDF: mean error ${meanErr.toFixed(3)} mm, 99 % ≤ ${p99.toFixed(3)} mm, side right ${(100 * sideOK / sideN).toFixed(1)} %`);
log(`wrote knee.glb ${(glb.length / 1e6).toFixed(2)} MB, knee_sdf.bin ${(gz.length / 1e6).toFixed(2)} MB · ${((Date.now() - t0) / 1000).toFixed(0)} s`);

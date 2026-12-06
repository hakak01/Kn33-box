// Kn33-box adapter for the knee positions (plain JS, no three.js: Node tests import it). posemath.js (copied from
// Kn33-arthos) was made for a Sawbones scan lying at ~90° flexion. THIS knee (oks003 MRI) rests in extension (0.7°), so:
// - poseParams: 90° flexion = turn the femur to 90° (not "as scanned"); extension = as scanned (the MRI pose, exact).
// - pickNormals: posemath finds the flexion axis from the femoral cartilage that FACES THE TIBIA (at 90° = the posterior
//   condyles, the flexion facets). In extension those face backwards, so we hand it normals that mark only the outer
//   posterior condyle surface: it then fits its circles there (only used to choose the points; no point is moved).
// - vertexNormals: smooth normals of a mesh (flat arrays), as three.js computeVertexNormals.
// js/kneepose.js imports from here instead of ./posemath.js (that is the only change to it).
export * from './posemath.js';
import { dir4, rotLine } from './posemath.js';

/** Target of a position for a knee whose rest pose is extension: { flex (°), open (mm, + = medial opens), turn (0..1) }. */
export function poseParams(id, cfg, restFlex) {
  if (id === 'ext') return { flex: restFlex, open: 0, turn: 0 };   // the MRI pose, exactly
  if (id === 'valgus') return { flex: cfg.valgusFlexDeg, open: cfg.valgusMM, turn: 0 };
  if (id === 'fig4') return { flex: 90, open: -cfg.varusMM, turn: 1 };
  return { flex: 90, open: 0, turn: 0 };                            // flex90
}

/** Smooth vertex normals (unit, flat x,y,z array) of an indexed mesh. */
export function vertexNormals(pos, idx) {
  const n = new Float32Array(pos.length);
  for (let t = 0; t < idx.length; t += 3) {
    const a = 3 * idx[t], b = 3 * idx[t + 1], c = 3 * idx[t + 2];
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
    const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;   // area weighted
    for (const i of [a, b, c]) { n[i] += nx; n[i + 1] += ny; n[i + 2] += nz; }
  }
  for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; }
  return n;
}

/** Normals that make posemath pick the POSTERIOR CONDYLES (flexion facets) of a knee at rest in extension: a femoral
 *  cartilage point behind the joint centre whose normal is between 70° below and 20° above "straight back" (the outer
 *  surface from the distal-posterior corner to the top of the posterior condyle) gets "facing the tibia" (−u); every other
 *  point (distal + front surfaces, the inner bone-side surface of the cartilage shell) gets +u and is not used. */
export function pickNormals(V, N, tib, loDeg = -70, hiDeg = 20) {
  const { J, u, e1 } = tib, o = new Float32Array(N.length);
  for (let i = 0; i < N.length; i += 3) {
    const ap = (V[i] - J[0]) * e1[0] + (V[i + 1] - J[1]) * e1[1] + (V[i + 2] - J[2]) * e1[2];
    const nu = N[i] * u[0] + N[i + 1] * u[1] + N[i + 2] * u[2], na = N[i] * e1[0] + N[i + 1] * e1[1] + N[i + 2] * e1[2];
    const a = Math.atan2(nu, -na) * 180 / Math.PI;   // 0 = facing straight back, −90 = facing down
    const k = ap < 0 && a >= loDeg && a <= hiDeg ? -1 : 1;
    for (let c = 0; c < 3; c++) o[i + c] = k * u[c];
  }
  return o;
}

/** Femoral shaft direction (toward the hip, knee frame) from the knee numbers: MRI flexion + coronal tilt (degrees). */
export function shaftDir(tib, flexDeg, coronalDeg) {
  const a = -Math.tan(coronalDeg * Math.PI / 180), c = -Math.tan(flexDeg * Math.PI / 180);
  const d = [0, 1, 2].map(k => a * tib.e2[k] + tib.u[k] + c * tib.e1[k]), l = Math.hypot(...d);
  return d.map(x => x / l);
}

/** posemath takes the hip direction from the farthest femur points; this MRI femur is short (its top is still near the
 *  axis), which reads as 10° of hyperextension. Use the real shaft axis instead: sets m.hip, m.restFlex, m.sgn. */
export function useShaft(m, hip) {
  const { axis, tib } = m, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const flexOf = h => { const k = dot(h, axis.d), hs = [0, 1, 2].map(i => h[i] - axis.d[i] * k); return Math.atan2(-dot(hs, tib.e1), dot(hs, tib.u)) * 180 / Math.PI; };
  m.hip = hip.slice();
  m.restFlex = flexOf(hip);
  m.sgn = flexOf(dir4(rotLine(axis.p, axis.d, Math.PI / 180), hip)) > m.restFlex ? 1 : -1;
  m.shaft = true;
  return m;
}

// Kn33-box: plain maths for the true knee (no three.js, so Node tests can use it).
// The knee files hold a RIGHT knee (oks003 mirrored, tools/parts/trueknee.mjs). A LEFT knee is the same mesh drawn
// through a mirror: mirrorPlace() turns a right-knee placement (js/boxmath.js kneePlacement) into a left-knee one.

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
const rot = (R, v) => [R[0] * v[0] + R[1] * v[1] + R[2] * v[2], R[3] * v[0] + R[4] * v[1] + R[5] * v[2], R[6] * v[0] + R[7] * v[1] + R[8] * v[2]];
const dist = (a, b) => Math.hypot(...sub(a, b));
const NAMES = { al: 'AL', am: 'AM', top: 'TOP', low: 'LOW', tam: 'TOP-AM' };

/**
 * Left knee from a right-knee placement. R gets one mirrored column (det −1):
 *  front site: kneePlacement fixes up = proximal, so the MEDIAL column flips (medial then points AL -> AM for a left knee);
 *  top / low sites: kneePlacement takes medial from the holes, so the PROXIMAL column flips.
 * t is set again so the portal midpoint sits on the hole midpoint. frame = box frame (hole points for the errors).
 * Returns a new placement with the same fields (R, t, portals, errMM, handedOK, warn, text, site, ids, scan), side 'left'.
 */
export function mirrorPlace(place, frame) {
  if (!place) return place;
  const R = place.R.slice(), c = place.site === 'front' ? 0 : 1;
  for (let r = 0; r < 3; r++) R[3 * r + c] = -R[3 * r + c];
  const midS = mid(place.scan.al, place.scan.am), midR = mid(place.portals.al, place.portals.am);
  const t = sub(midR, rot(R, midS));
  const al = add(rot(R, place.scan.al), t), am = add(rot(R, place.scan.am), t);
  const hAL = frame.holes[place.ids.al].p, hAM = frame.holes[place.ids.am].p;
  const errMM = { al: dist(al, hAL) * 1000, am: dist(am, hAM) * 1000 }, worst = Math.max(errMM.al, errMM.am);
  const handedOK = place.site === 'front' ? !place.handedOK : place.handedOK;
  const warn = !handedOK || worst > 8;
  const text = !handedOK ? 'Knee NOT placed right: AL and AM are on the wrong sides for a LEFT knee. Seen from the front, AL must be on the RIGHT. Calibrate again.'
    : `Left knee in the box (${place.site === 'front' ? 'tibia fixed' : `AL portal in ${NAMES[place.ids.al]}, AM portal in ${NAMES[place.ids.am]}`}). ` +
      `Portal points vs holes: AL ${errMM.al.toFixed(1)} mm, AM ${errMM.am.toFixed(1)} mm` +
      (worst > 8 ? `. WARNING: the box holes are not spaced like the knee portals (box ${(dist(hAL, hAM) * 1000).toFixed(0)} mm, knee ${(dist(place.scan.al, place.scan.am) * 1000).toFixed(0)} mm).` : '.');
  return { ...place, R, t, portals: { al, am }, errMM, handedOK, warn, text, side: 'left' };
}

/** Row-major 3×3 determinant (+1 = right knee drawn as is, −1 = mirrored left knee). */
export function det3(R) {
  return R[0] * (R[4] * R[8] - R[5] * R[7]) - R[1] * (R[3] * R[8] - R[5] * R[6]) + R[2] * (R[3] * R[7] - R[4] * R[6]);
}

/** Room point -> knee frame (R is orthogonal, so its inverse is its transpose, mirror or not). */
export function toKnee(place, p) {
  const R = place.R, v = sub(p, place.t);
  return [R[0] * v[0] + R[3] * v[1] + R[6] * v[2], R[1] * v[0] + R[4] * v[1] + R[7] * v[2], R[2] * v[0] + R[5] * v[1] + R[8] * v[2]];
}

// ---------- phase 2: ligaments / tendon between a bone that stays and one that moves (knee positions) ----------
/** Main axis (unit) and centre of a flat x,y,z point array (power iteration on the covariance). */
export function mainAxisOf(V) {
  const n = V.length / 3, c = [0, 0, 0];
  for (let i = 0; i < V.length; i += 3) { c[0] += V[i] / n; c[1] += V[i + 1] / n; c[2] += V[i + 2] / n; }
  const C = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  for (let i = 0; i < V.length; i += 3) {
    const d = [V[i] - c[0], V[i + 1] - c[1], V[i + 2] - c[2]];
    for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) C[3 * r + k] += d[r] * d[k];
  }
  let a = [1, 1, 1];
  for (let it = 0; it < 60; it++) { const b = rot(C, a), l = Math.hypot(...b) || 1; a = b.map(x => x / l); }
  return { c, ax: a };
}
/** Follow weights along a band (ACL, PCL, patellar tendon): 0 at the end that stays, 1 at the end that moves.
 *  stayOf(p) = smaller at the staying end (e.g. distance to the tibia minus distance to the femur). */
export function lineWeights(V, stayOf) {
  const { c, ax } = mainAxisOf(V), n = V.length / 3, t = new Float32Array(n);
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < n; i++) { t[i] = (V[3 * i] - c[0]) * ax[0] + (V[3 * i + 1] - c[1]) * ax[1] + (V[3 * i + 2] - c[2]) * ax[2]; lo = Math.min(lo, t[i]); hi = Math.max(hi, t[i]); }
  const end = k => [c[0] + ax[0] * k, c[1] + ax[1] * k, c[2] + ax[2] * k];
  const flip = stayOf(end(hi)) < stayOf(end(lo));   // the hi end stays: weights run the other way
  for (let i = 0; i < n; i++) { const s = (t[i] - lo) / Math.max(1e-9, hi - lo); t[i] = flip ? 1 - s : s; }
  return t;
}
/** Straight blend of each point between where it is (weight 0) and where the moving bone's matrix M takes it (weight 1).
 *  base, out: flat x,y,z arrays; M: column-major 4×4 (null = put the base back). */
export function blendLine(base, w, M, out) {
  if (!M) { out.set(base); return out; }
  for (let i = 0; i < w.length; i++) {
    const k = w[i], x = base[3 * i], y = base[3 * i + 1], z = base[3 * i + 2];
    out[3 * i] = x + (M[0] * x + M[4] * y + M[8] * z + M[12] - x) * k;
    out[3 * i + 1] = y + (M[1] * x + M[5] * y + M[9] * z + M[13] - y) * k;
    out[3 * i + 2] = z + (M[2] * x + M[6] * y + M[10] * z + M[14] - z) * k;
  }
  return out;
}
/** Column-major 4×4 rigid matrix applied to a point. */
export const apply4 = (M, p) => [M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12], M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13], M[2] * p[0] + M[6] * p[1] + M[10] * p[2] + M[14]];

// Kn33-box v4.2: knee SIZE (plain JS, no three.js: Node tests import it).
// The knee keeps the TRUE SHAPE of oks003. It may be drawn bigger, the same in every direction (a uniform scale), like the
// Kn33-arthos Sawbones knee (AL–AM about 65 mm), so the box holes are cut as there and the instruments have room.
// One number, KS.s, is set before the knee loads (js/main.js); every knee file is scaled by it while it loads (meshes,
// distance fields, motion table, soft tissue + cavity, portal points; tour / drill targets where they are read), so the rest
// of the code simply sees a bigger knee, in metres. The instruments (scope, probe) stay real size.
// Changing the size needs a page reload (Knee page / web page button).

export const SIZES = ['sawbone', 'box', 'true'];       // the setting settings.box.kneeSize
export const SAWBONE_ALAM_MM = 65;                       // Kn33-arthos Sawbones knee: AL–AM ~65 mm
export const BOX_MIN_MM = 30, BOX_MAX_MM = 90;           // 'box' size: the AL–AM hole spacing, kept in this range
export const KS = { s: 1, mode: 'true', alAmMM: 35.1 };  // size in use (set once, before the knee loads)

/** Scale for a size setting. trueMM = this knee's own AL–AM (mm); boxMM = your AL–AM hole spacing (mm) or null.
 *  sawbone: AL–AM 65 mm; box: AL–AM = your holes (30–90 mm; no box yet: sawbone); true: 1. */
export function scaleFor(mode, trueMM, boxMM = null) {
  if (!(trueMM > 0) || mode === 'true') return 1;
  if (mode === 'box' && boxMM > 0) return Math.min(BOX_MAX_MM, Math.max(BOX_MIN_MM, boxMM)) / trueMM;
  return SAWBONE_ALAM_MM / trueMM;
}

/** Set the size in use. Returns KS. */
export function setKneeSize(mode, trueMM, boxMM = null) {
  KS.mode = SIZES.includes(mode) ? mode : 'sawbone';
  KS.s = scaleFor(KS.mode, trueMM, boxMM);
  KS.alAmMM = trueMM * KS.s;
  return KS;
}

/** Words for the Knee page / web page, e.g. "Sawbone size: AL–AM 65 mm (×1.85)". */
export function sizeText(mode = KS.mode, s = KS.s, trueMM = KS.alAmMM / KS.s) {
  const name = { sawbone: 'Sawbone size', box: 'Your holes', true: 'True size' }[mode] || 'Size';
  return `${name}: AL–AM ${(trueMM * s).toFixed(0)} mm (×${s.toFixed(2)})`;
}

/** Scale every field of a parsed SDF (js/sdf.js parseSDF result) by s, in place: grid origin and cells grow, distances grow. */
export function scaleSDF(sdf, s) {
  if (!sdf || s === 1) return sdf;
  for (const f of Object.values(sdf.fields)) {
    f.o = f.o.map(x => x * s);
    f.invC /= s; f.invF /= s;          // cells s times bigger
    f.qC *= s; f.qF *= s; f.sat *= s;  // stored steps are s times longer
  }
  return sdf;
}

/** Scale the motion table (models/knee/motion.json) in place: translations and contact centres (metres). */
export function scaleMotion(m, s) {
  if (!m || s === 1) return m;
  const sc = a => (Array.isArray(a) ? a.map(x => x * s) : a);
  for (const r of m.rows || []) { r.t = sc(r.t); r.cM = sc(r.cM); r.cL = sc(r.cL); }
  if (m.ffc) { m.ffc.med = sc(m.ffc.med); m.ffc.lat = sc(m.ffc.lat); }
  return m;
}

/** Scale a flat x,y,z array in place. */
export function scaleArray(a, s) { if (s !== 1) for (let i = 0; i < a.length; i++) a[i] *= s; return a; }

// Node test, Kn33-box phase 1: the knee files (manifest numbers, SDF) and the left-knee mirror (js/kneemath.js).
// Run: node tests/knee.test.mjs
import fs from 'fs';
import zlib from 'zlib';
import { boxFrame, kneePlacement, tibPoint, dist } from '../js/boxmath.js';
import { mirrorPlace, det3, toKnee } from '../js/kneemath.js';
import { parseSDF } from '../js/sdf.js';

let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const man = JSON.parse(fs.readFileSync(new URL('../models/knee/manifest.json', import.meta.url), 'utf8'));
const n = man.numbers, P = man.portalsMM;

// ---- knee files: real-size numbers in the normal range for an adult female knee
ok(n.condyleWidthMM > 65 && n.condyleWidthMM < 90, `condyle width ${n.condyleWidthMM} mm`);
ok(n.plateauWidthMM > 60 && n.plateauWidthMM < 85 && n.plateauDepthMM > 40 && n.plateauDepthMM < 60, `plateau ${n.plateauWidthMM} × ${n.plateauDepthMM} mm`);
ok(Math.abs(n.mriFlexionDeg) < 20, `MRI flexion ${n.mriFlexionDeg}°`);
ok(P.al[0] < 0 && P.am[0] > 0 && P.al[1] > 0 && P.am[1] > 0 && P.al[2] > 25 && P.am[2] > 25, 'AL lateral, AM medial, both above the joint line and in front');
ok(n.alAmMM > 20 && n.alAmMM < 50, `AL–AM ${n.alAmMM} mm`);
const total = Object.values(man.tris).reduce((s, x) => s + x, 0);
ok(total > 120000 && total < 150000 && Object.keys(man.tris).length === 14, `${total} triangles in 14 parts (MCL + LCL since phase 2b)`);
const raw = zlib.gunzipSync(fs.readFileSync(new URL('../models/knee/knee_sdf.bin', import.meta.url)));
const sdf = parseSDF(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
ok(sdf.fields.femur.dist(0, 0.06, 0.02) < -0.01 && sdf.fields.femur.dist(0, 0.06, 0) > 0 && sdf.fields.tibia.dist(0.018, -0.02, 0) < 0, 'femoral shaft 60 mm up sits 20 mm in front of J (behind it: outside); tibia field inside below the medial plateau');
ok(man.sdf.meanErrMM < 0.05 && man.sdf.sideRightPct > 99, `SDF error ${man.sdf.meanErrMM} mm, side right ${man.sdf.sideRightPct} %`);

// ---- right knee box (AL on the user's left; user at z = +1 looking to -z) and left knee box (AL on the right)
const tib = man.tibia, sp = n.alAmMM / 1000, eye = [0, 1.3, 1];
const fR = boxFrame([-sp / 2, 1, 0], [sp / 2, 1, 0], [0, 1.08, -0.06], eye);
const fL = boxFrame([sp / 2, 1, 0], [-sp / 2, 1, 0], [0, 1.08, -0.06], eye);
const pR = kneePlacement(fR, tib, P);
ok(pR.handedOK && det3(pR.R) > 0.999, 'right knee in a right box: placed, det +1');
const wrong = mirrorPlace(pR, fR);
ok(!wrong.handedOK && /LEFT knee/.test(wrong.text), 'left knee in a right box: wrong-sides warning');
const pL = mirrorPlace(kneePlacement(fL, tib, P), fL);
ok(pL.handedOK && !pL.warn && Math.abs(det3(pL.R) + 1) < 1e-9, 'left knee in a left box: placed, det −1 (mirror)');
const ap = (p, v) => [0, 1, 2].map(r => p.R[3 * r] * v[0] + p.R[3 * r + 1] * v[1] + p.R[3 * r + 2] * v[2] + p.t[r]);
const al = ap(pL, tibPoint(tib, P.al)), am = ap(pL, tibPoint(tib, P.am));
ok(dist(al, fL.holes.al.p) < 0.0025 && dist(am, fL.holes.am.p) < 0.0025, `left knee portals on its holes (${pL.errMM.al.toFixed(1)}, ${pL.errMM.am.toFixed(1)} mm)`);
ok(Math.abs(pL.errMM.al - pR.errMM.al) < 0.05, 'same portal error as the right knee in its mirrored box');
const med = [pL.R[0], pL.R[3], pL.R[6]];
ok(med[0] < -0.99, 'left knee: medial points to the user\'s left (toward AM)');
const q = toKnee(pL, al);
ok(dist(q, tibPoint(tib, P.al)) < 1e-9, 'toKnee undoes the mirrored placement');
console.log(fails ? `\n${fails} FAILED` : '\nall passed'); process.exit(fails ? 1 : 0);

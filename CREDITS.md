# Credits

## Knee (models/knee/)
The knee is made from **Open Knee(s)**, specimen **oks003** (left knee, female, 25 years), surfaces
`oks003_MRC_{FMB_EMK_01,FMC_EMK_02,TBB_EMK_01,TBC-M_EMK_03,TBC-L_EMK_01,PTB_EMK_01,PTC_EMK_01,MNS-M_EMK_03,MNS-L_EMK_03,ACL_EMK_03,PCL_EMK_02,PTL_EMK_02,MCL_EMK_01,LCL_EMK_02}_LVTIT.stl`
(MCL, LCL since v2.1) and the MRI fiducial spheres `oks003_MRG_{FMR,TBR}-{L,M,P}_EMK.stl` (registration only, not in the app)
from the public Open Knee(s) source repository (https://simtk.org/svn/openknee/oks/oks003/Geometry, project page
https://simtk.org/projects/openknee).

- Copyright: Open Knee(s) Development Team.
- Licence: Creative Commons Attribution-ShareAlike 3.0 Unported (CC BY-SA 3.0),
  https://creativecommons.org/licenses/by-sa/3.0/
- Reference: Erdemir A. Open Knee: open source modeling and simulation in knee biomechanics.
  Journal of Knee Surgery 2016;29:107–116 (as cited by the Open Knee(s) project page).
- Changes made here (tools/parts/trueknee.mjs): fewer triangles (meshoptimizer), mm -> metres, mirrored to a right knee
  (triangle winding fixed), one rigid move into the app frame, saved as a Draco-compressed glTF, plus signed distance
  fields and portal points. Size and shape are NOT changed (no fit, no warp).

**Knee motion (models/knee/motion.json, v2.1)** is derived from the Open Knee(s) oks003 joint mechanics data
(joint_mechanics-oks003, TibiofemoralJoint, run 003 optimized passive flexion 0–90°, simVITRO robot; the laxity limits from
oks/DataSummary/Envelope/oks003_VV.svg), registered to the MRI with the fiducial spheres (tools/motion/oksmotion.py), same
copyright and licence as above. Methods / numbers used: Grood ES, Suntay WJ, J Biomech Eng 1983;105:136–144 (joint
coordinate system); Iwaki H, Pinskerova V, Freeman MAR, J Bone Joint Surg Br 2000;82:1189–1195 (flexion facet centres);
Vedi V et al., J Bone Joint Surg Br 1999;81:37–41 (meniscal movement, non-weight-bearing).

**Soft tissue (models/knee/soft.glb, soft.json, soft_cavity.bin, v3.0)** is built by tools/parts/soft.mjs around the oks003
bone, cartilage and meniscus surfaces above (synovium, suprapatellar pouch, infrapatellar fat pad, medial plica,
ligamentum mucosum, fronds are modelled shapes, not scanned), so it is a derived work under the same licence. Check of
how the fat pad moves: Okita Y et al., The Knee 2020;27:71–80 (https://doi.org/10.1016/j.knee.2019.10.019).

Because of the ShareAlike term, **`models/knee/` (knee.glb, knee_sdf.bin, manifest.json, motion.json, soft.glb, soft.json, soft_cavity.bin) is shared under CC BY-SA 3.0**
too. This does not change the licence of the rest of the app. The original STL files are not in this repository:
`tools/atlas/fetch.sh` downloads them.

## Code from Kn33-arthos
These files are copied from **Kn33-arthos** (https://github.com/hakak01/Kn33-arthos, same author), unchanged unless noted:
js/xr.js, panel.js, settings.js (own storage key, box mode on by default), track.js, oneeuro.js, trackguard.js, calibmath.js,
calibration.js, rod.js, boxmath.js, boxmode.js, posemath.js, sdf.js, regmath.js, debug.js, scope.js, optics.js, look.js,
contact.js, contactmath.js, kneepose.js (its import now points to js/posefit.js, the adapter for this knee), soft.js (file
folder only), probe.js, probemath.js, shaftcal.js, tri.js, tour.js (panel texts), trimath.js and tourmath.js (target and stop
lists rebuilt for this knee), hands.js (v4.0: scope / probe hand swap, needed no extra file); boxmath.js + boxmode.js knee
placement rewritten in v4.0 (AL portal exact, leg holder, figure-of-4 medial side up); tools/parts/stl.mjs, close.mjs, sdfbuild.mjs, isosurf.mjs, soft.mjs (rebuilt around this knee:
its shapes, plica and mucosum paths); tests/box.test.mjs (reads this knee), calibmath.test.mjs, track.test.mjs, sdf.test.mjs; tools/atlas/fetch.sh
(pattern). Kn33-arthos in turn took js/xr.js and js/panel.js from hakak01/hip-fracture-vr.

## Software
- three.js 0.176.0 (MIT): loaded from jsDelivr (Draco decoder from the same three.js version).
- three-mesh-bvh 0.9.1 (MIT): loaded from jsDelivr (cartilage or bone at a contact, js/kneeparts.js).
- Dev tools only (tools/motion, Python): numpy, scipy, trimesh, rtree, npTDMS.
- Dev tools only (tools/parts, not used by the app): glTF Transform 4.5.1 (MIT), draco3dgltf 1.5.7 (Apache-2.0),
  meshoptimizer 0.22.0 (MIT), three-mesh-bvh 0.9.1 (MIT).
- Tests only: Playwright, IWER 2.8.0 (Immersive Web Emulation Runtime, MIT).

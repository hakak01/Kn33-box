# SPEC — Kn33-box: knee arthroscopy box trainer (Meta Quest 3)

## Goal
A cardboard box with real holes (portals) is the practice box. Inside it sits a virtual knee with TRUE anatomy: Open Knee(s)
oks003 (left knee, female, 25 y, young and healthy), at real size and shape. No size fit, no warp, no reshaping.
It is mirrored to a right knee; a right/left setting draws either.

## Fixed setup (all phases)
- Meta Quest 3, Quest Browser, WebXR immersive-ar (passthrough), GitHub Pages. Scope rod on the RIGHT controller.
- Box (as in Kn33-arthos): front wall with AL (high, near the top edge) and AM holes; TOP hole on the top surface near the
  front edge; optional LOW (front wall, straight below AL) and TOP-AM (top, beside TOP). Holes covered with slit rubber.
- Cut AL and AM **35 mm apart** (the knee's AL–AM distance); AM may sit ~3 mm lower than AL. For a RIGHT knee, AL is on the
  LEFT as seen from the front; for a LEFT knee AL is on the RIGHT.

## Knee (tools/parts/trueknee.mjs) — BUILT session 1
- Source: oks003 MRC_*_LVTIT surfaces (the files of the official Open Knee(s) model, Geometry/Connectivity.xml; medial
  meniscus EMK_04 is not on the server, EMK_03 used): femur, femoral cartilage, tibia, medial + lateral tibial cartilage,
  patella, patellar cartilage, medial + lateral meniscus, ACL, PCL, + patellar tendon (portal points).
- Lighter meshes (meshoptimizer, 134,800 triangles), metres, mirrored (x -> -x, winding fixed), one rigid move:
  origin J = middle of the medial and lateral tibial plateau centres (area centres of the cartilage tops); +y = tibial shaft
  axis (least-squares line through 1 mm slices of the 20 mm of shaft below the tubercle); +x = medial (lateral -> medial
  plateau centre, square to y); +z = front. MRI pose = rest pose.
- Portals (patellar tendon cut at the height; joint line = mean height of that side's tibial cartilage top):
  AL = 10 mm above the lateral joint line at the lateral edge of the tendon; AM = 10 mm above the medial joint line, 10 mm
  medial to the tendon's medial edge; both 3 mm in front of the tendon front (skin). Fixed to the tibia frame, so they
  stay when the femur moves (positions, phase 2).
- Numbers: condyle width 77.1 mm, plateau width 70.7 mm, depth 52.7 mm (top 10 mm of the tibia), MRI flexion 0.7°,
  AL–AM 35.1 mm. SDF fields (KSDF, js/sdf.js): femur (+ cartilage), tibia (+ both cartilages), patella (+ cartilage),
  menisci; mean error 0.018 mm.

## PLAN — one phase per session
### Phase 1 — knee + headset skeleton + calibrations + fulcrum lock: BUILT (v1.0)
- Knee files (above). Headset: Enter/Exit MR, panel (Rod / Box / Knee pages), smoothing + tracking guard (track.js).
- Rod calibration (calibration.js: tip pivot, rod direction, wander test). Box calibration (boxmode.js: swing or touch;
  AL, AM, TOP, optional LOW, TOP-AM; Quest anchor; re-touch checks ≤ 2 mm). Fulcrum lock (rod forced through its hole,
  depth readout, leaves at < 3 mm).
- The knee sits in the box at its MRI pose (tibia vertical, front toward the user), portal points on AL / AM
  (boxmath kneePlacement, site 'front'). Left knee: kneemath mirrorPlace. Knee page: side, look (solid / see-through /
  hidden), numbers, rod-tip distance to bone / cartilage (SDF).

### Phase 2 — scope view, contact stop, 4 positions: BUILT (v2.0)
- Copied scope.js, optics.js, look.js, contact.js, contactmath.js, kneepose.js. js/kneeparts.js = this knee with the
  Kn33-arthos "parts" interface (scope copy with wet looks, SDF fields + 'bones', cartilage BVH, no soft tissue yet).
- OR monitor: X/left grip grabs it; "Monitor here"; saved in the BOX frame (comes back with the box), else the room.
- Contact stop: boxmode kneeSDF() = { toScan (room -> knee frame), hard, men, tissue }; scope sheath scuffs (contact.js).
- Positions (INTERIM, replaced by phase 2b): posemath hinge about the flexion-facet axis (posefit.js pickNormals: outer
  posterior condyles, circles 20.7 / 19.4 mm, fit 0.3 mm), real femoral shaft axis (useShaft), level OFF (MRI contact
  kept). 90° = flexion 89°; valgus 25° medial opens 4 mm; figure-of-4 lateral opens 4 mm; extension = MRI pose.
  ACL / PCL / tendon: straight blend along the band (kneemath lineWeights / blendLine). Left-knee mirror on TOP / LOW =
  exact mirror image of the right knee (emulator test).

### Phase 2b — knee motion from oks003's own robot data (user request, 6 Dec 2026) — WAITING FOR THE FILE
- Data: NOT in the public SVN (oks/oks003 has only Geometry, Model, PressureAnalysis, segmentation, metadata.xml). It is in
  the login download joint_mechanics-oks003.zip (266 MB, SimTK Open Knee(s) downloads, package oks003; no smaller file).
- PUBLIC summary (no login): svn oks/DataSummary/PassiveFlexion/oks003_{rotations,translations}.svg (17 points, 4–84°:
  V/V, I/E; M/L, P/A, S/I) and oks/DataSummary/Envelope/oks003_{IER,PA,VV}.svg (laxity at 0/30/60/90°, max / min force).
  matplotlib SVGs: line vertices + tick labels give the exact numbers (e.g. at 84°: I/E −3.5°, P/A −13.6, S/I −11.4).
  They lack the registration (where the robot's joint coordinate system sits on the MRI bones): translations depend on it.
- 1. Femur–tibia from the passive flexion 0–90° and laxity tests (0/30/60/90°). 2. Registration markers -> MRI bone frame;
  check every angle: both compartments in cartilage contact, overlap ≤ 0.5 mm, gap ≤ 1 mm. If it fails: tell the user, use
  the fallback (medial condyle stays, lateral rolls back, tibia rotates internally with flexion).
- 3. Table of the tibia pose every 5° + laxity (valgus / varus) at 0/30/60/90°; the app blends rows; any angle 0–90°
  (thumbstick or slider). 4. Patella: tendon length fixed, seated in the trochlea (posemath). 5. Menisci move with the
  tibia and slide back over 0–90° (Vedi 1999, non-weight-bearing: medial anterior horn 5.4 mm, posterior 3.8 mm; lateral
  anterior 6.3 mm, posterior 4.0 mm), never into cartilage. 6. ACL, PCL, MCL, LCL fixed on their footprints, sag when
  slack (MCL / LCL: add oks003_MRC_MCL_EMK_01 / LCL_EMK_02 STLs, public SVN). 7. Print every 10°: tibial rotation (°),
  medial + lateral condyle AP (mm), ACL + PCL length (mm), worst cartilage overlap (mm) for the user to check.

### Phase 3 — soft tissue, probe, drill, tour
- Soft tissue built around THIS knee (copy tools/parts/isosurf.mjs, soft.mjs, js/soft.js): synovium, suprapatellar pouch,
  infrapatellar fat pad, medial plica, ligamentum mucosum.
- Probe hook on the left controller (probe.js, probemath.js, shaftcal.js), triangulation drill (tri.js, trimath.js),
  diagnostic tour (tour.js, tourmath.js: stops rebuilt for this knee).

### Phase 4 — headset test list, then fixes
### Later — meniscal tears, ACL cases

## Box mode reference (from Kn33-arthos SPEC "Box mode", unchanged)
- Box frame: origin = AL; x = AL->AM flattened to horizontal; y = up; z = x × y. Front holes' inward direction = horizontal,
  away from the user; TOP = down. Calibration saved in localStorage; Quest anchor at AL brings the box back next session.
- Swing method (default): scope through the hole, trigger, swing the handle 3 s; hole = point closest to all rod lines
  (swing ≥ 5°, lines meet ≤ 2 mm). Touch method: tip on the hole centre, trigger.
- Fulcrum: in a hole when the rod passes within 1 cm of it and the tip is 8 mm past the wall; leaves at depth < 3 mm.
  tip = hole + unit(hole − handle) × depth; roll still from the controller.
- Checks: depth in cm per instrument; re-touch a hole (≤ 2 mm); overlay (rings, rod lines, box outline, magenta knee portals).

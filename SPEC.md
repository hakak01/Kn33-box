# SPEC — Kn33-box: knee arthroscopy box trainer (Meta Quest 3)

## Goal
A cardboard box with real holes (portals) is the practice box. Inside it sits a virtual knee with TRUE anatomy: Open Knee(s)
oks003 (left knee, female, 25 y, young and healthy), TRUE shape: no fit, no warp, no reshaping. v4.3: TRUE size
(js/kneescale.js): 'true' (default, ×1 = average adult woman, Mahfouz 2012 CORR 470:172) or 'man' (×1.12 = average man). It is mirrored to a right knee; a right/left setting draws either.

## Fixed setup (all phases)
- Meta Quest 3, Quest Browser, WebXR immersive-ar (passthrough), GitHub Pages. Scope rod on the RIGHT controller, probe on
  the LEFT (v4.0: Probe page "Probe hand" swaps them; each controller keeps its own rod calibration).
- Box (v4.4): front wall with AL (high, near the top edge), AM, and LOW (straight below AL); optional LOW-AM (straight below
  AM) and TOP + TOP-AM (top surface). Holes covered with slit rubber. Names are for a RIGHT knee seen from the front.
- Cut AL and AM **45 mm apart** (true size; average man: 50 mm); AM may sit ~3 mm lower than AL; LOW 45 mm straight below AL,
  LOW-AM 45 mm straight below AM (a square). AL is on the LEFT as seen from the front. One box serves both knees: a LEFT knee
  uses the holes mirrored (AL portal in AM, AM portal in AL; figure-of-4 on LOW-AM + AM).

## Knee (tools/parts/trueknee.mjs) — BUILT session 1
- Source: oks003 MRC_*_LVTIT surfaces (the files of the official Open Knee(s) model, Geometry/Connectivity.xml; medial
  meniscus EMK_04 is not on the server, EMK_03 used): femur, femoral cartilage, tibia, medial + lateral tibial cartilage,
  patella, patellar cartilage, medial + lateral meniscus, ACL, PCL, + patellar tendon (portal points).
- Lighter meshes (meshoptimizer, 139,300 triangles; MCL + LCL added in v2.1), metres, mirrored (x -> -x, winding fixed), one rigid move:
  origin J = middle of the medial and lateral tibial plateau centres (area centres of the cartilage tops); +y = tibial shaft
  axis (least-squares line through 1 mm slices of the 20 mm of shaft below the tubercle); +x = medial (lateral -> medial
  plateau centre, square to y); +z = front. MRI pose = rest pose.
- Portals (patellar tendon cut at the height; joint line = mean height of that side's tibial cartilage top):
  v4.3 (tools/parts/portalrule.mjs, `node portals.mjs`): AL = 10 mm above the lateral joint line, 10 mm lateral to the
  tendon's lateral edge; AM = 10 mm above the medial joint line, 10 mm medial to its medial edge; both 2 mm behind the
  tendon's back surface (as at surgery: just behind the tendon). AL -17.8/11.5/50, AM 27.1/8.6/47.5 mm. Fixed to the tibia frame, so they
  stay when the femur moves (positions, phase 2).
- Numbers: condyle width 77.1 mm, plateau width 70.7 mm, depth 52.7 mm (top 10 mm of the tibia), MRI flexion 0.7°,
  AL–AM 45.1 mm. SDF fields (KSDF, js/sdf.js): femur (+ cartilage), tibia (+ both cartilages), patella (+ cartilage),
  menisci; mean error 0.018 mm.

## PLAN — one phase per session
### Phase 1 — knee + headset skeleton + calibrations + fulcrum lock: BUILT (v1.0)
- Knee files (above). Headset: Enter/Exit MR, panel (Rod / Box / Knee pages), smoothing + tracking guard (track.js).
- Rod calibration (calibration.js: tip pivot, rod direction, wander test). Box calibration (boxmode.js: swing or touch;
  v4.4: AL, AM, LOW, optional LOW-AM; TOP + TOP-AM from the Box page; Quest anchor; re-touch checks ≤ 2 mm). Fulcrum lock (rod forced through its hole,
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
  exact mirror image of the right knee (emulator test; v4.4: in the same box, on TOP-AM / LOW-AM).

### Phase 2b — knee motion from oks003's own robot data: BUILT (v2.1)
- Data (user upload, login file joint_mechanics-oks003.zip): TibiofemoralJoint run 003 optimized passive flexion 0–90°
  (processed tdms: femur / tibia sensor poses, robot + lab 'Knee JCS' channels) + its Project.sVprj (State.cfg: MRI fiducial
  sphere digitization, Knee JCS landmarks). Laxity: public DataSummary/Envelope/oks003_VV.svg (laxity runs not uploaded).
- tools/motion/oksmotion.py (Python: numpy scipy trimesh rtree nptdms): sphere registration (residual 0.2–0.9 mm; the
  lab's own Knee JCS angles reproduced within 0.05°), app frame via manifest.mriFrame, rows every 5° of bone flexion (mean of
  loading + unloading; 90° = robot end 89.0° + 1.4° more of the last turn). Contact (user's option 1): robot rotations +
  AP / ML translations kept; per row only height (+1.6..+4.4 mm) and coronal tilt (≤ 1°) set so both compartments just
  touch (target 0.1 mm overlap; registration alone overlapped 1.0–2.4 mm: ~50 N robot load + segmentation). Output
  models/knee/motion.json + docs/motion-report.md (10° table: rotation, FFC + contact AP, ACL / PCL / MCL / LCL, overlap).
- App: js/kneemotion.js (slerp rows, laxity, stress = turn about the AP axis through the closed side's contact);
  js/posefit.js solvePose uses the table (m.motion), patella = posemath's tendon + trochlea solver (copied; denser samples,
  starts from the last shift); positions: Flexion (any 0–90°: buttons 0/30/60/90, ±5°, left stick up / down), Extension =
  robot 0°, Valgus stress at 15–30° (50/75/100 % of laxity), Figure-of-4 = 90° + varus. Menisci slide (Vedi 1999) keeping
  their height over the tibia, pushed out of the femur when the knee stops; menisci SDF read with the slide undone.
  ACL / PCL / MCL / LCL: femoral end follows, sag when shorter than in the MRI (string: √(3L(L0−L)/8), ≤ 10 % of L).
- Result (this specimen): tibial rotation 0 to −2° (slight EXTERNAL) 0–90°; medial FFC 2.8 mm back, lateral 4.5 mm back;
  ACL 33.7 -> 32.1 mm, PCL 34.8 -> 40.2 mm, LCL slackens 49 -> 44 mm. Classic data (Iwaki 2000): ~20° internal by 110°,
  lateral rolls back, medial stays. Laxity valgus / varus: 3.0/3.2, 5.5/3.6, 6.2/5.1, 7.7/7.4° at 0/30/60/90°.
- Open: laxity from the real laxity runs (006, 008/009, 012, 014) if the user uploads them.

### Phase 3 — soft tissue, probe, drill, tour: BUILT (v3.0)
- Soft tissue (tools/parts/soft.mjs, copied from Kn33-arthos and rebuilt around THIS knee in its MRI pose; isosurf.mjs
  copied): one implicit surface = bones grown by a standoff (femur 7–9 mm, attached above the posterior condyles and at
  the pouch top; tibia 6 mm, attached 13–22 mm below the joint; patella at its equator; menisci 3 mm), front compartment,
  minus a lobulated infrapatellar fat pad; surface nets 1 mm, smoothed, 40,000 triangles. Suprapatellar pouch to 40 mm
  above the patella. Medial plica (81 mm, ≤ 7 mm wide, 1.9 mm off the condyle), ligamentum mucosum (31 mm, ACL tibial end
  to the fat pad, 3 mm clear of the cruciates), 18 fronds. models/knee/soft.glb + soft.json + soft_cavity.bin (cavity and
  fat pad fields, 2 mm grid). js/soft.js copied (scope layer only, scope / probe push tissue aside, red-out).
- Bending (js/softfollow.js, js/kneeparts.js): weights tibia / femur / patella = 1 / distance (inside a bone: that bone;
  menisci = tibia); moved = partial(F, wF + wP) · partial(Q, wP / (wF + wP)), Q = femur -> patella; tables of 128 steps
  about the flexion axis point. Synovium weights smoothed (80 rounds, bone-attached points fixed), fronds whole, mucosum
  along its band. When the knee stops: free points inside bone go out to 0.3 mm (gradient, else back toward the tibia
  position). restPoint (posed -> as built) is corrected until followPoint(restPoint(q)) = q. Direction check: the fat pad
  moves up and back with flexion (Okita 2020: it moves antero-inferiorly from 30° to 0°).
- Probe hook on the LEFT controller (probe.js, probemath.js, shaftcal.js copied; Probe page): tip calibration, hook
  direction, in-scope drawing, contact counts, AM hole fulcrum.
- Drill (tri.js, trimath.js copied; DRILL rebuilt): lateral femoral condyle, medial femoral condyle, MM anterior horn,
  lateral wall of the notch, lateral meniscus body (all at 90°; scope AL, probe AM; reach 3 mm).
- Tour (tour.js, tourmath.js copied; STOPS rebuilt with tools/parts/targets.mjs = scored scope placements through the
  site's AL hole): extension (PF joint, trochlea), valgus (medial condyle + plateau, MM horns), 90° (notch + ACL, PCL),
  figure-of-4 (lateral condyle + plateau, LM body, LM back part). The popliteus hiatus is not seen from AL in this rigid
  model, so the last stop is named "Lateral meniscus, back part".
- Tests: tests/soft.test.mjs, tests/phase3.test.cjs (9 of 9 stops, 5 of 5 targets, 0 tissue points in bone at 90°).

### Phase 4 — headset test list, then fixes
v4.0 BUILT (first headset test, user's box: AL–AM 67 mm, LOW 176 mm from AL, no TOP-AM):
- Placement (js/boxmath.js kneePlacement): the AL portal sits EXACTLY on its hole (scope); the AM portal lies toward the AM
  hole and misses by the spacing difference (true anatomy, never stretched); warning > 10 mm with the spacing to cut.
- Leg holder (front holes): femur level into the box; tibia tilted by (90° − flexion) about the medial-lateral axis, so
  0° = flat on its back, patella up, foot toward the user (supine). Flexion slider, extension and valgus all use it.
  TOP + TOP-AM still take extension / valgus when TOP-AM is cut (instruments from above).
- Figure-of-4: the knee turned 90° about the femur (horizontal, into the box), MEDIAL side up, lateral down, foot to the
  user's right (right knee) / left (left knee). Pivot = LOW hole when it is within 25 mm of (knee AL–AM) straight below AL
  (lowOK; then the AM portal falls on the AL hole), else the AL hole (Pos page: cut LOW).
- Left knee: the side goes into kneePlacement (R det −1); kneemath mirrorPlace removed. blendPlacement blends mirrored R.
- Hand swap: js/hands.js (Kn33-arthos, unchanged), xr.setSwap, panel words (side words in small letters stay).
- Probe hook turn: probe-hand stick x (180°/s, hookDeg saved on release); controller roll also turns it (fulcrum keeps roll).
- Tests: tests/v4.test.cjs (25 checks), knee.test.mjs (leg holder, left knee), box / phase1 / phase2 limits (AL exact).
v4.1 BUILT (second headset photo: right knee drawn OUTSIDE the box, femur pointing away; holes on the long side wall,
user standing at the short end):
- Inside of the box (boxmath boxFrame, f.inBy): 1. the TOP hole side (TOP is on the lid, so over the inside; used when it
  is >= 10 mm level behind the AL–AM wall), 2. the rod direction handle -> tip at AL + AM while calibrating (boxmode dirs),
  3. away from the head (old rule, wrong when the head is level with the box inside). Saved boxes are fixed too (TOP).
- Exit MR button at the bottom of every panel page (press twice within 3 s). Panel 0.57 m tall (H 1020 px).
- Tests: box.test (inside rules), v4.test (+3: inBy top, exit 1st / 2nd press); test boxes now have TOP inside the box.
v4.2 BUILT (third headset photos: knee far behind the holes; wish: Sawbone size, probe must reach the joint):
- Portals follow the patellar tendon (kneemath portalWeight / portalNow, knee.portalsNow): x, z blended toward the patella
  move with the tendon's follow weight (20 nearest tendon points); height kept. 90°: tendon ~5 mm, patella ~12 mm behind the
  wall (was ~40 mm). boxmode uses the portals of the pose now (kneeT key, kneePlacement, LOW spacing = AL–AM now).
- Knee size (js/kneescale.js KS.s, settings.box.kneeSize 'sawbone' | 'box' | 'true'): set before the knee loads; scales the
  meshes, SDF (scaleSDF), motion table, soft tissue + cavity, MEN_SLIDE, tour / drill targets and their distance limits,
  posemath anatomy thresholds (inp.scale). Instruments stay real size. Change = page reload (Knee page / web button).
- Probe to joint (settings.box.contact.passFront, default ON; Scope page button): the probe passes everything until its tip
  is in the joint fluid (soft cavity < −0.5 mm, not in bone or meniscus) with the hook clear; then the normal stop. Out
  again when the tip is outside the joint (cavity > 2 mm) or the probe leaves its hole. Contact: no buzz while passing.
- Tests: size.test.mjs (Node), v42.test.cjs (browser; v4.3: v43). Older browser tests use KNEE_SIZE (default 'true').
v4.3 BUILT (fourth headset photos: knee too big, AL too near the tendon, portals in front of the tendon, rods jump off the
controllers, knee not at the wall):
- Size 'true' (default) / 'man' (×1.12); 'sawbone' and 'box' removed (old settings -> 'true', settings fixOld).
- Portal rule above (portalrule.mjs; trueknee.mjs uses it). 90°: tendon ~6 mm into the wall, patella ~2 mm, tibia ~1 mm.
- Rods stay on the controllers: boxmode _stop keeps cur.back; rod / probe setSlide(back) draw the shaft from the
  controller to the stopped tip (rod.lenM, probe.baseL = true geometry); xray() faint copies without depth test.
- targets.mjs uses the posed portals; tour STOPS + DRILL re-made (drill 1 = lateral tibial plateau, 5 = LM anterior horn).
- Tests: size.test.mjs (rewritten), v43.test.cjs (was v42: true size, wall touch, rods on controllers, size button).
v4.4 BUILT (user: calibrate on LOW instead of TOP; a 2nd LOW below AM for the left knee's figure-of-4):
- "Calibrate box" = AL, AM, LOW (required, front wall), then LOW-AM (optional, A = skip). TOP + TOP-AM optional, Box page
  "Add TOP+TOP-AM" (TOP then TOP-AM). Optional holes in box coordinates (cal.extra lam / top / tam). Check AL / AM / LOW.
- Inside of the box (boxFrame inBy): the mean rod direction at AL, AM, LOW while calibrating, else away from the head.
- Saved room points al, am, low (+ anchor rel.low); cal.lowCal marks them. An older (TOP) calibration is cleared on load.
- One box for both knees (boxmath swapOf: the knee's lateral side on the AM hole's side): SITES_SWAP = front AM + AL,
  top TOP-AM + TOP, low LOW-AM + AM. lowOK / siteFor take swap. handedOK and the "wrong sides" warning are gone.
- Box page distances in mm: AL–AM, AL–LOW, AM–LOW-AM, TOP–TOP-AM (warn > 10 mm off AL–AM), and LOW / LOW-AM more than
  10 mm off the line straight below AL / AM.
- Fix (posefit patellaFor, old bug, now and then by frame timing): the patella could settle on a 2nd solution (radial shift
  ~−80 mm through the femur, or turn ~80° too far = flipped) and stay there, putting the portals ~4 cm off (AM 8–10 mm off
  its hole in the tests). Now: shift = first root met coming in from outside (step out, step in ≤ 5 mm, regula falsi);
  turn = the root nearest 0.7 × flexion (the last frame's turn only within 20° of that). +0.3 ms per solve.
- Tests: box (frame, swap, sites, old-settings clear), knee, size, motion (+2 patella), phase1–3, v4, v43 updated.
v4.5 BUILT (fifth headset photos: knee turned outward, tibia oblique to the wall, extension: portals too high, no
patellofemoral gap):
- Wall touch (boxmath wallFix, WALL): the hole touches fix the wall's turn poorly (a few mm depth error at AL / AM = up to
  ~10°). Calibrate box: after LOW, steps w1 / w2 = scope tip on the OUTSIDE of the front wall, >= 60 mm apart, line within
  35° of AL -> AM. x = the touched line (flat), n = x × up; AL, AM, LOW (+ extras, re-stored in box coords) are projected
  onto the plane (refused if one is > 30 mm off). cal.wallDeg / wallDate; Box page "wall touched (X°)". A = skip.
  Box page "Touch wall" = w1 + w2 alone on a saved box (wallOnly; A = cancel).
- Leg holder holds the tibial SHAFT: kneemath shaftLean (centroids of 2 slices near the tibia's cut end) = 6.8° forward
  of the plateau normal (posterior slope); boxmath legFrame turns the frame about e2 (u = shaft); knee.leg(); main.js
  tibia(). tibPoint reads knee mm in the plateau frame (legFrame.plateau). 90° / figure-of-4: shaft 0.0° to the wall;
  at 90° patella 0.2, tibia −4.5, tendon −6.9 mm (− = in front of the wall plane), femur 21 mm behind.
- Fluid distension (kneemath FLUID gapMM 6, fadeDeg 60; extFade): posefit patellaFor(lift): the patella's gap to the
  femur = g0 + lift, tendon length kept; lift fades to 0 at 60°. kneepose fluidMM (settings.box.pose.fluidMM), Pos page
  "PF gap" 0 / 3 / 6 / 9 / 12. Literature: arthroscopic knee volume ~90–130 mL (Visuri 1986, Dragoo 2010, Matziolis 2015),
  falls with flexion (Funk 1991); no paper gives a patella lift in mm: 6 mm is an estimate (scope sheath 4–5.5 mm).
- Portals in extension (kneemath PORTAL_EXT, portalDropMM = (3.5 + 0.6 × gap) × extFade): knee.portalsNow drops them
  (knee z) by 7.1 mm at 0° with gap 6; net ~3.3 mm lower than v4.4 (the lifted tendon carries them up). targets.mjs uses
  them; all tour STOPS / DRILL targets still seen.
- Tests: box (wallFix, legFrame, portal read in the plateau frame), size (shaft, lift, portals, scope clearance),
  v45.test.cjs (new); phase1–3, v4, v43: "Calibrate box" A skips the wall.
v4.6 BUILT: scope LOOK (js/scopemodel.js, drawing only; rod line, contact, scope view unchanged). Generic camera head
(no brand) in the hand (rod.aim frame: body centre on the grip point's projection on the rod line, buttons up = grip +Y):
black body + blue 4-way pad + strain relief + cable stub, faceted coupler ring + screw; turning with the light post
(settings.scope.postDeg, as scope.js setLens): eyepiece, steel light post, steel sheath hub (ends HUB_END_M 94 mm in front
of the grip), inflow stopcock 180° from the post with a blue lever. Steel shaft + tip (yellow tip only when not
calibrated; red when tracking lost). Faint x-ray copy and the box guide line start at the hub (not over the camera head).
Scope page "Look: real / simple" (settings.scope.look; simple = old cyan rod).
Next: headset test of v4.5 + v4.6 (PROGRESS.md list); probe calibration, drill, tour on the headset. Maybe: femur ~6°
lateral at 90° (its valgus + rotation).
### Later — meniscal tears, ACL cases

## Box mode reference (from Kn33-arthos SPEC "Box mode", unchanged)
- Box frame: origin = AL; x = AL->AM flattened to horizontal; y = up; z = x × y. Front holes' inward direction = horizontal,
  away from the user (v4.4: from the rod direction while calibrating); TOP = down. Calibration saved in localStorage; Quest anchor at AL brings the box back next session.
- Swing method (default): scope through the hole, trigger, swing the handle 3 s; hole = point closest to all rod lines
  (swing ≥ 5°, lines meet ≤ 2 mm). Touch method: tip on the hole centre, trigger.
- Fulcrum: in a hole when the rod passes within 1 cm of it and the tip is 8 mm past the wall; leaves at depth < 3 mm.
  tip = hole + unit(hole − handle) × depth; roll still from the controller.
- Checks: depth in cm per instrument; re-touch a hole (≤ 2 mm); overlay (rings, rod lines, box outline, magenta knee portals).

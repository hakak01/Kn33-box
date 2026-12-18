# Archive (old notes; read only when the user asks)


## From PROGRESS.md (moved 6 Dec 2026, session 2)
## Phase 1 — v1.0 (6 Dec 2026)
Works (tested in the headless Quest emulator, not yet on the real headset):
- Knee files from oks003: 12 parts, 134,800 triangles, true size, mirrored to a right knee, SDF fields. Numbers: condyle
  width 77.1 mm, plateau 70.7 × 52.7 mm, MRI flexion 0.7°, AL–AM 35.1 mm.
- Web page: desktop view of the knee with AL / AM marks, Knee side RIGHT / LEFT, Export / Import settings.
- Headset: Rod / Box / Knee pages. Rod calibration, box calibration (swing or touch), saved box + Quest anchor, re-touch
  checks, fulcrum lock with depth, overlay. Knee in the box at its MRI pose, portals on AL / AM (~2 mm: AM is 3 mm lower).
  Left knee = mirrored placement. Rod-tip distance to bone / cartilage on the Box and Knee pages.
- Tests: knee.test.mjs, box.test.mjs, track.test.mjs, sdf.test.mjs, calibmath.test.mjs, phase1.test.cjs: all pass.

Next: Phase 2 (SPEC.md): scope view on the virtual monitor, contact stop, 4 positions.

Try on the headset (optional, before phase 2):
1. Rod page: calibrate the rod (tip, then direction). 2. Box page: Calibrate box (AL, AM, TOP; A skips LOW / TOP-AM).
3. Overlay ON: rings on the real holes? Magenta balls (knee portals) in the AL / AM rings? 4. Push the rod in AL:
"in AL, depth … cm" and the tip distance changes. 5. Knee page: switch LEFT (needs a box with AL on the right).


## (moved from PROGRESS.md, 6 Dec 2026) Phase 2 — v2.0 (6 Dec 2026)
Works (headless Quest emulator; not yet on the real headset):
- Scope: 30° lens at the rod tip, light post on the right stick, picture on a virtual OR monitor (wet tissue look,
  auto-exposure, saline). Lens never enters bone. Monitor: left grip on it = move; "Monitor here"; saved next to the box.
- Contact stop: the drawn rod stops on bone / cartilage / menisci; buzz, red picture edge, "CARTILAGE HIT" after 3 mm push.
- 4 positions (Position page, or LEFT stick press): 90°, extension, valgus, figure-of-4 on AL+AM / TOP+TOP-AM / LOW+AL.
  INTERIM motion (a hinge about the posterior-condyle axis); the user asked for oks003's robot data instead (phase 2b).
- Left knee: mirror image on all 3 hole pairs. Tests: knee, box, track, sdf, calibmath, phase1, phase2: all pass.



# From PROGRESS.md (moved at v3.0)

## Phase 2b — v2.1 (6 Dec 2026): knee motion from oks003's own robot data
Works (Node tests + headless Quest emulator; not yet on the real headset):
- Phase 2 (scope, OR monitor, contact stop, positions, left-knee mirror) as in v2.0.
- Femur moves along the robot's passive flexion path (registered to the MRI with the fiducial spheres; contact adjusted
  per 5° row: height + tilt ≤ 1°): both compartments touch at every angle (overlap ≤ 0.15 mm). Any angle 0–90°.
- Position page: Flexion (0/30/60/90, ±5°, LEFT stick up / down), Extension (robot 0°), Valgus stress, Figure-of-4 (laxity
  from the robot laxity envelope). Patella follows (tendon length kept, on the trochlea). Menisci slide back (Vedi 1999)
  and stay out of the femur. ACL, PCL, MCL (new), LCL (new) stay on their footprints, sag when slack.
- Tests: knee, box, track, sdf, calibmath, pose, motion (new), phase1, phase2: all pass. docs/motion-report.md = the
  numbers every 5° / 10°.

Next: Phase 3 (soft tissue, probe, drill, tour). Optional: laxity runs (006, 008/009, 012, 014) for measured laxity.

Try on the headset:
1. Box page: Use saved box. 2. Position page: tap Flexion, then push the LEFT stick up / down: the knee bends 0–90°.
3. Tap 0° / 30° / 60° / 90°, Valgus, Figure-of-4: the femur, patella and menisci move; look in the scope on the monitor.
4. Watch the panel line: tibial rotation, ligament lengths ("slack" = sagging).


## Phase 3 — v3.0 (6 Dec 2026): soft tissue, probe, drill, tour
Works (Node tests + headless Quest emulator; not yet on the real headset):
- Soft tissue built around THIS knee in its MRI (straight) pose (tools/parts/soft.mjs -> models/knee/soft.glb, 45,244
  triangles): synovium with suprapatellar pouch (40 mm above the patella) and infrapatellar fat pad (one surface), medial
  plica (81 mm long, up to 7 mm wide), ligamentum mucosum (31 mm, 3 mm clear of the cruciates), 18 synovial fronds.
  Scope picture only. Red-out: pink in the wall, yellow haze in the fat pad (soft_cavity.bin).
- Bending: every tissue point follows tibia / femur / patella by its distance to each (js/softfollow.js); the pouch
  stretches at 90°, the fat pad goes up and back with flexion. Free tissue pushed out of bone (0 points left inside at 90°).
- Probe hook on the LEFT controller (Probe page: calibrate, hook direction, In scope); it pushes soft tissue aside.
- Drill page: 5 targets (see with the scope, bring the probe tip into view, touch). Tour page: 9 stops, each in its
  position (extension / valgus: knee on its back, TOP hole; 90°: AL; figure-of-4: on its side, LOW).
- Tests: knee, box, track, sdf, calibmath, pose, motion, soft (new), phase1, phase2, phase3 (new): all pass. The test
  reaches 9 of 9 tour stops and touches 5 of 5 drill targets.

Next: Phase 4 — headset test list, then fixes.

Try on the headset:
1. Box page: Use saved box. Knee page: Soft tissue ON.
2. Probe page: hold the probe on the LEFT controller. Right trigger = start the probe calibration; follow the panel
   (left trigger = record a step), as for the rod.
3. Drill page: right trigger = start. Find the yellow ball with the scope, bring the probe tip into the picture, touch the
   ball (green on the touch step). A = skip.
4. Tour page: right trigger = start. Put the knee in the position the hint names (Position page), find the stop and hold
   it in the middle of the picture for 1 s (Marker ON shows a green ball). A = skip.


## v4.0 (6 Dec 2026): fixes from the first headset test
Works (Node tests + headless Quest emulator; not yet on the real headset):
- AL portal EXACTLY on the AL hole (the scope's hole). The knee is true size, so when the holes are spaced unlike its
  portals (user's box: AL–AM 67 mm, knee 35 mm) the AM portal misses by the difference; the Box page says how far to cut.
- Leg holder: the femur stays level, pointing into the box; the tibia swings with the flexion. 0°, extension and valgus
  lie flat on their back (patella up, foot toward you) on AL + AM (TOP + TOP-AM only when TOP-AM is cut).
- Figure-of-4: MEDIAL side up (turned about the femur), right and left knee. Scope in AL; with a LOW hole 35 mm straight
  below AL (within 25 mm): scope in LOW, probe in AL. A LOW hole far from that place is ignored (the Pos page says so).
- Hand swap (Probe page, "Probe hand"): scope and probe change controllers; each controller keeps its own rod calibration
  (js/hands.js from Kn33-arthos); buttons, sticks and panel words follow the scope / probe.
- Probe rotation: probe-hand thumbstick left / right turns the hook (180°/s, saved); turning the controller about the
  shaft also turns it (test: 60° in the AM hole = 60°).
- Tests: knee, box, track, sdf, calibmath, pose, motion, soft, phase1, phase2, phase3, v4 (new, 25 checks): all pass.

Next: Phase 4 — headset test of v4.1 (list below), then fixes. Still untested on the headset: probe calibration, drill, tour.

Try on the headset:
1. Box page: Use saved box. If it says "Cut a new AM hole 35 mm from AL": cut it, tape the old AM, calibrate the box again.
2. Pos page: Extension = flat, patella up, foot toward you. Figure-of-4 = medial side up. 45° = half way.
3. Figure-of-4 with the probe: cut LOW 35 mm straight below AL; Box page: Add LOW (your LOW now is 176 mm from AL).
4. Probe page: "Probe hand" = scope on the LEFT controller, probe on the RIGHT. Calibrate both once (Rod, Probe pages).
5. Probe in a hole: probe-hand thumbstick left / right turns the hook; or turn the controller.

## v4.1 (7 Dec 2026): knee outside the box + Exit MR button
Works (Node tests + headless Quest emulator, all pass; not yet on the headset):
- The knee was drawn OUTSIDE the box (photo: femur pointing away from the box). Cause: the app guessed the inside of the
  hole wall from where the head was ("away from the user"); standing at the end of the box fooled it. Now the inside =
  the TOP hole side (TOP is on the lid); if TOP is right at the wall edge: the way the rod went into AL / AM; head last.
  Saved boxes are fixed too (they have TOP).
- Exit MR button at the bottom of every panel page: press once ("Press again to exit"), press again within 3 s.
Next: headset test: Use saved box (or Calibrate box): knee inside, femur into the box; Exit MR works.

## v4.2 (7 Dec 2026, older): knee at the wall, Sawbone size, probe reaches the joint
Works (Node tests + headless Quest emulator, all pass; not yet on the headset):
- Knee at the wall: the portal points now move with the patellar tendon as the knee bends. At 90° the tendon is ~5 mm and
  the patella ~12 mm behind the holes (was ~40 mm, the gap in your photos).
- Knee size: default "Sawbone": the same true shape, drawn 1.85× bigger, so AL–AM = 65 mm like the Kn33-arthos Sawbones
  knee. Other choices: "Your holes" (AL–AM = your box holes) or "True". Knee page or web page button; it reloads the page.
- Probe to joint (Scope page, default ON): the probe goes through anything in front of the knee until its tip is in the
  joint fluid; then it stops on bone, cartilage and menisci as before. Pull it back out of the joint to start again.
  Test: from AM, 548 of 577 directions reach the joint fluid before touching bone; 4 of 5 drill spots reached.
- Tests: all Node tests + phase1–3, v4, v42 (new) pass.


# (moved from PROGRESS.md, 8 Dec 2026)
## v4.3 (7 Dec 2026, older): true knee size, portals behind the tendon, rods stay on the controllers
Works (Node tests + headless Quest emulator, all pass; not yet on the headset):
- Knee size: default "True" = real adult size (the Open Knee(s) knee = average woman: femur 77 mm wide, tibia 71 mm;
  Mahfouz 2012). Choice "Average man" = ×1.12. The 1.85× "Sawbone" size is gone (old setting -> True).
- Portals (tools/parts/portalrule.mjs): 1 cm above the joint line, AL 1 cm lateral / AM 1 cm medial to the tendon edge,
  2 mm behind the back of the tendon. AL–AM = 45 mm (man 50 mm). AL was 2–3 mm from the tendon, now 10 mm.
- Knee at the wall: at 90° the tendon is ~6 mm into the wall (skin), patella ~2 mm, tibia ~1 mm from it (were 5–12 mm off).
- Rods / probe: when the virtual tip hits bone, the shaft is drawn shorter from the controller (it stays on it) and the
  part inside the knee shows as a faint "x-ray" copy. Before, the whole rod jumped off the controller.
- Tour stops and drill spots re-made for the new portals: drill spot 1 = lateral tibial plateau, spot 5 = LM anterior horn.
- Tests: all Node tests + phase1–3, v4, v43 (was v42) pass.

Next: headset test of v4.3 (you must cut new holes 45 mm apart), then fixes. Still untested on the headset: probe
calibration, drill, tour.

Try on the headset:
1. Cut AL and AM holes 45 mm apart (AM ~3 mm lower is fine). "Average man" size: 50 mm apart.
2. Box page: Calibrate box (new holes). Knee page: Knee size "true (woman)" or "average man".
3. Look at 90°: tendon / patella touch the inside of the front wall; side view: portals just behind the tendon.
4. Put the rods in the holes and touch bone: the rods must stay on the controllers (faint part inside the knee).
5. Pos page: Extension, 45°, figure-of-4 still sit right in the box. Then try Drill and Tour.

## v4.4 (8 Dec 2026, older): box calibrated on AL, AM, LOW; LOW-AM for the left knee; patella fix
Works (Node tests + headless Quest emulator, all pass; not yet on the headset):
- Calibrate box = AL, AM, LOW (LOW = straight below AL, 45 mm). No TOP hole needed. The inside of the box comes from the
  direction the scope goes in. Then LOW-AM (straight below AM): optional, A = skip.
- One box for both knees. Holes are named for a RIGHT knee. LEFT knee: AL portal in the AM hole, AM portal in the AL hole;
  figure-of-4 (medial side up) on LOW-AM (AL portal) + AM. Right knee figure-of-4: LOW + AL. No re-calibration when you
  change the knee side.
- TOP + TOP-AM still work for extension / valgus from above, but are optional (Box page: Add TOP+TOP-AM).
- Box page: distances in mm (AL–AM, AL–LOW, AM–LOW-AM); warning if LOW / LOW-AM is > 10 mm off the line below AL / AM.
- Fixed an old bug: now and then the patella settled flipped or pushed through the femur, and the portals moved ~4 cm
  (knee not on the holes). Now it always finds the right place.
- An old saved box (with TOP) is cleared: calibrate again.

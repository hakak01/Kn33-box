# PROGRESS (short; older notes go to docs/archive.md)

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

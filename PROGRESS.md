# PROGRESS (short; older notes go to docs/archive.md)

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

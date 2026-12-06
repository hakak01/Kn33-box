# PROGRESS (short; older notes go to docs/archive.md)

## Phase 2 — v2.0 (6 Dec 2026)
Works (headless Quest emulator; not yet on the real headset):
- Scope: 30° lens at the rod tip, light post on the right stick, picture on a virtual OR monitor (wet tissue look,
  auto-exposure, saline). Lens never enters bone. Monitor: left grip on it = move; "Monitor here"; saved next to the box.
- Contact stop: the drawn rod stops on bone / cartilage / menisci; buzz, red picture edge, "CARTILAGE HIT" after 3 mm push.
- 4 positions (Position page, or LEFT stick press): 90°, extension, valgus, figure-of-4 on AL+AM / TOP+TOP-AM / LOW+AL.
  INTERIM motion (a hinge about the posterior-condyle axis); the user asked for oks003's robot data instead (phase 2b).
- Left knee: mirror image on all 3 hole pairs. Tests: knee, box, track, sdf, calibmath, phase1, phase2: all pass.

Next: Phase 2b (SPEC.md) — joint_mechanics-oks003.zip (login, 266 MB, slow) or, if the user agrees, the public oks003
summary plots (SVN oks/DataSummary) with the coordinate system placed on the MRI bones from landmarks (less exact).
Then Phase 3 (soft tissue, probe, drill, tour).

Try on the headset:
1. Box page: Use saved box (or calibrate). 2. Scope page: picture on the monitor? Turn the right stick: the view sweeps.
3. Left grip with the laser on the monitor: move it. 4. Push the rod onto the condyle: it stops, red edge, buzz.
5. Position page: tap the 4 positions (or press the left stick). Holes TOP-AM / LOW: add them on the Box page.

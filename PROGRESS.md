# PROGRESS (short; older notes go to docs/archive.md)

## v4.1 (7 Dec 2026): knee outside the box + Exit MR button
Works (Node tests + headless Quest emulator, all pass; not yet on the headset):
- The knee was drawn OUTSIDE the box (photo: femur pointing away from the box). Cause: the app guessed the inside of the
  hole wall from where the head was ("away from the user"); standing at the end of the box fooled it. Now the inside =
  the TOP hole side (TOP is on the lid); if TOP is right at the wall edge: the way the rod went into AL / AM; head last.
  Saved boxes are fixed too (they have TOP).
- Exit MR button at the bottom of every panel page: press once ("Press again to exit"), press again within 3 s.
Next: headset test: Use saved box (or Calibrate box): knee inside, femur into the box; Exit MR works.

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

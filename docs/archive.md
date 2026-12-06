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

# PROGRESS (short; older notes go to docs/archive.md)

## v4.5 (8 Dec 2026): knee flat on the front wall; fluid gap; lower portals in extension
Works (Node tests + headless Quest emulator, all pass; not yet on the headset). From your 4 headset photos:
- Knee turned outward (photos 1-2): the box was turned up to ~10° because a hole touch a few mm too deep turns the
  wall. New: after LOW, touch the OUTSIDE of the front wall twice (WALL 1 left of AL, WALL 2 right of AM). The box turns
  onto that wall and the holes move onto it. Box page "Touch wall" does just these 2 touches for a saved box.
- Tibia oblique to the wall (photo 4): the leg holder held the tibial PLATEAU, but the shaft leans 6.8° forward of it
  (posterior slope). Now it holds the SHAFT: at 90° and in figure-of-4 the shaft lies along the wall (0.0°). At 90°:
  patella 0.2 mm, tibia 4.5 mm, tendon 6.9 mm through the wall plane (like skin over them).
- Extension (photo 3): the patella floats 6 mm off the trochlea (fluid distension; less with flexion, none from 60°).
  Pos page button "PF gap": 0 / 3 / 6 / 9 / 12 mm. The portals sit ~3.3 mm lower than in v4.4.
- Bug found by the tests and fixed: with the shaft frame the portals were read in the wrong frame (knee ~5 mm off its
  AL hole). New checks in box.test and v45.test.
- Tests: all Node tests + phase1-3, v4, v43, v45 (new) pass.

Next: headset test of v4.5, then fixes. Still untested on the headset: probe calibration, drill, tour. Open question:
at 90° the femur enters the box ~6° lateral (its own valgus + rotation); can be straightened if wanted.

Try on the headset:
1. Box page: Calibrate box: AL, AM, LOW, then WALL 1 + WALL 2 (scope tip flat on the outside of the front wall, ~5 cm
   left of AL, then ~5 cm right of AM), then LOW-AM (or A). Or keep your box and press "Touch wall".
2. Box page line should say "wall touched (X°)".
3. Pos page: 90° and figure-of-4: patella and front of the tibia flat on the front wall, shaft parallel to it.
4. Pos page: Extension: gap between patella and femur; portals lower. Try "PF gap" 0-12 mm.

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

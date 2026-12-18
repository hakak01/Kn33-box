# PROGRESS (short; older notes go to docs/archive.md)

## v4.6 (18 Dec 2026): the scope looks like a real arthroscope
Works (Node tests + headless Quest emulator v43, v45, v4, phase2: all pass; not yet on the headset). From your 3 pictures:
- In the room the scope is now drawn as a real arthroscope in your hand: black camera head with a blue 4-way button
  pad (no brand or logo), cable tail, black coupler ring with a screw, the scope's steel light post, a steel sheath hub
  with the blue inflow stopcock, a steel shaft. The camera head sits around the controller handle (buttons up).
- The light post and the sheath (with the stopcock) turn when you turn the light post with the right thumbstick; the
  camera head stays still, as in real life.
- Drawing only: tracking, the box holes, the contact stop and the arthroscope picture are unchanged.
- Scope page: new button "Look: real / simple" (simple = the old see-through cyan rod).
- The faint "see-through" copy of the shaft and the box guide line now start at the sheath hub (not over the camera head).
- Note: the camera head is solid, so it hides your real hand and the controller under it in passthrough.

Next: headset test of v4.5 + v4.6, then fixes. Still untested on the headset: probe calibration, drill, tour. Open
question: at 90° the femur enters the box ~6° lateral (its own valgus + rotation); can be straightened if wanted.

Try on the headset (v4.6):
1. Enter MR: the scope in your right hand should look like an arthroscope (camera head in the hand).
2. Turn the right thumbstick left / right: the light post and the blue stopcock turn round the shaft.
3. Scope page: "Look" switches real / simple.

## v4.5 (8 Dec 2026, older): knee flat on the front wall; fluid gap; lower portals in extension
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

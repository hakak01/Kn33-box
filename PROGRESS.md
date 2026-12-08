# PROGRESS (short; older notes go to docs/archive.md)

## v4.4 (8 Dec 2026): box calibrated on AL, AM, LOW; LOW-AM for the left knee; patella fix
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

Next: headset test of v4.4, then fixes. Still untested on the headset: probe calibration, drill, tour.

Try on the headset:
1. Cut LOW 45 mm straight below AL, and LOW-AM 45 mm straight below AM (the 4 holes make a square).
2. Box page: Calibrate box: AL, AM, LOW, then LOW-AM (or A to skip). Check the distances line.
3. Pos page, right knee: figure-of-4 = scope in LOW, probe in AL.
4. Knee page: Side = Left (no new calibration): 90° = scope in AM; figure-of-4 = scope in LOW-AM, probe in AM.
5. Then the v4.3 list below (wall touch, rods stay on the controllers).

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

# PROGRESS (short; older notes go to docs/archive.md)

## v4.3 (7 Dec 2026): true knee size, portals behind the tendon, rods stay on the controllers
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

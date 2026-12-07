# PROGRESS (short; older notes go to docs/archive.md)

## v4.2 (7 Dec 2026): knee at the wall, Sawbone size, probe reaches the joint
Works (Node tests + headless Quest emulator, all pass; not yet on the headset):
- Knee at the wall: the portal points now move with the patellar tendon as the knee bends. At 90° the tendon is ~5 mm and
  the patella ~12 mm behind the holes (was ~40 mm, the gap in your photos).
- Knee size: default "Sawbone": the same true shape, drawn 1.85× bigger, so AL–AM = 65 mm like the Kn33-arthos Sawbones
  knee. Other choices: "Your holes" (AL–AM = your box holes) or "True". Knee page or web page button; it reloads the page.
- Probe to joint (Scope page, default ON): the probe goes through anything in front of the knee until its tip is in the
  joint fluid; then it stops on bone, cartilage and menisci as before. Pull it back out of the joint to start again.
  Test: from AM, 548 of 577 directions reach the joint fluid before touching bone; 4 of 5 drill spots reached.
- Tests: all Node tests + phase1–3, v4, v42 (new) pass.

## v4.1 (7 Dec 2026): knee outside the box + Exit MR button
Works (Node tests + headless Quest emulator, all pass; not yet on the headset):
- The knee was drawn OUTSIDE the box (photo: femur pointing away from the box). Cause: the app guessed the inside of the
  hole wall from where the head was ("away from the user"); standing at the end of the box fooled it. Now the inside =
  the TOP hole side (TOP is on the lid); if TOP is right at the wall edge: the way the rod went into AL / AM; head last.
  Saved boxes are fixed too (they have TOP).
- Exit MR button at the bottom of every panel page: press once ("Press again to exit"), press again within 3 s.
Next: headset test: Use saved box (or Calibrate box): knee inside, femur into the box; Exit MR works.

Next: headset test of v4.2, then fixes. Still untested on the headset: probe calibration, drill, tour.

Try on the headset:
1. Box page: Use saved box (your holes are 67 mm apart: Sawbone 65 mm fits; or Knee page: Knee size "Your holes").
2. Look: at 90° the patella / tendon should touch the inside of the front wall, AL and AM portals on the holes.
3. Scope page: "Probe to joint: ON". Put the probe through AM toward the joint: it should pass the front and reach the
   joint; inside it stops on bone and cartilage (triangulate with the scope).
4. Pos page: Extension, 45°, figure-of-4 still sit right in the box.
5. Probe page: calibrate the probe once; try the Drill and Tour pages.

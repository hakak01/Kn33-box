# Kn33-box — knee arthroscopy box trainer (Meta Quest 3)
The user is a surgeon with no coding experience. Use simple English. Anything they must do: short numbered steps.
Save tokens: read only what you need. Plan + per-phase details: SPEC.md (read only the current phase). PROGRESS.md: short
"works / next". docs/archive.md: old notes, NEVER read unless the user asks.

## Stack (same as Kn33-arthos)
- index.html + small ES-module JS in /js. No build step, no bundler (npm only in tools/parts, dev only).
- Three.js from jsDelivr, import map (three@0.176.0, three-mesh-bvh@0.9.1); Draco decoder of the same three.
- WebXR `immersive-ar` (passthrough) in the Meta Quest 3 Browser. GitHub Pages (main branch, root): https://hakak01.github.io/Kn33-box/

## Hard rules
- NEVER open, read or print files in /models (.glb .bin). Load them by path. models/knee/manifest.json is small JSON:
  read it only when needed. Tools print numbers only.
- Code in metres. Show mm (and degrees) to the user, in the UI and in messages.
- Settings + calibration in localStorage via js/settings.js (KEY 'kn33-box-settings-v1'; Kn33-arthos uses another key on
  the same origin), with Export/Import JSON buttons.
- Short, commented code. Keep the debug lines (FPS, controller position) working.
- No walking/snap-turn in MR: objects stay locked to the room.
- Copy tested parts from Kn33-arthos (github.com/hakak01/Kn33-arthos, public) as they are; fix imports only; say which
  extra files needed. Never read Kn33-arthos PROGRESS.md or its /models.
- End of every session: update CLAUDE.md (< 6 KB), PROGRESS.md (< 8 KB; older notes -> docs/archive.md), SPEC.md, bump
  APP_VERSION in js/main.js, push (branch + main), then tell the user to /clear.

## Knee = TRUE shape (no fit, no warp, no reshaping); v4.3: TRUE size (real adult)
js/kneescale.js KS.s from settings.box.kneeSize: 'true' (default, ×1 = average woman, Mahfouz 2012) | 'man' (×1.12).
Scales at load: meshes, SDF, motion, soft + cavity, targets, posemath.
Open Knee(s) oks003 (left, female, 25 y). tools/atlas/fetch.sh: STLs + MRI markers (needs simtk.org). `cd tools/parts &&
npm install && node trueknee.mjs` -> models/knee/knee.glb (Draco, 139,300 tris, 14 parts), knee_sdf.bin (femur, tibia,
patella, menisci), manifest.json. tools/motion/oksmotion.py -> models/knee/motion.json (SPEC 2b). Mirrored to a RIGHT knee; frame: origin J = middle of
the two plateau centres, +x medial, +y up the tibial shaft, +z front. MRI pose = rest pose (0.7°). Portals v4.3
(tools/parts/portalrule.mjs; `node portals.mjs` rewrites the manifest): 1 cm above the joint line, AL 1 cm lateral / AM 1 cm
medial to the tendon, 2 mm behind its back: AL -17.8/11.5/50, AM 27.1/8.6/47.5 (45.1 apart); they follow the tendon
(knee.portalsNow). LEFT knee = mirror (kneePlacement opt.side 'left', det −1).

## Files
- index.html: page, import map, Enter/Exit MR, Knee side, Knee size, Export/Import, knee numbers, debug box.
- js/main.js: renderer, desktop view, XR, rod + probe mounts ('right' = scope ROLE, 'left' = probe ROLE; swap: js/hands.js,
  xr.setSwap), calibrations, box mode, scope + monitor, contact, positions, hook twirl, drill, tour. window.__app.
- js/menu.js: pages Rod, Box, Scope, Pos, Knee, Probe, Drill, Tour; Exit MR (2 presses) on all. Knee page: size button.
- js/knee.js: loads models/knee (+ motion.json, scaled), apply, setPose (ligaments follow + sag; menisci slide),
  hardDist / menDist / menField, portalsNow.
- js/kneemotion.js (plain): motion table blend (motionAt, laxityAt, stressedAt).
- js/kneeparts.js: Kn33-arthos "parts" interface (scope copy, sdf, cartilage BVH, soft tissue, followPoint, inCavity).
- Probe to joint (boxmode _passFront): passes until the tip is in joint fluid, hook clear.
- v4.3 rods stay on the controllers: contact stop slides the mount back (box.cur[name].back); rod / probe setSlide draw the
  shaft from the controller to the stopped tip (rod.lenM, probe.baseL = true geometry); xray() faint copies, no depth test.
- Soft tissue: tools/parts/soft.mjs -> models/knee/soft.glb, soft.json, soft_cavity.bin (MRI pose). js/softfollow.js
  bends it with tibia / femur / patella weights. tools/parts/targets.mjs: tour stops / drill targets (tourmath
  STOPS, trimath DRILL; v4.3: portals of each position). js/posefit.js (plain): posemath + solvePose (motion table).
  js/kneemath.js (plain): det3, toKnee, lineWeights, blendLine, portalWeight, portalNow.
- Copied from Kn33-arthos: see CREDITS.md (posemath edited: inp.scale).
- v4.4 box: calibrate AL, AM, LOW (front wall; LOW below AL); optional LOW-AM (below AM), TOP + TOP-AM (box coords).
  Inside (boxFrame inBy) = rod direction while calibrating, else head. Names for a RIGHT knee; a LEFT knee uses them
  mirrored (swapOf, SITES_SWAP: AM + AL, fig-4 LOW-AM + AM, top TOP-AM + TOP). Old TOP calibrations cleared (cal.lowCal).
- kneePlacement: AL portal EXACTLY on its hole (AM misses by the gap; warn > 10 mm). Leg holder: femur level into the
  box, tibia tilts with flexion (0° = flat, patella up, foot to the user); figure-of-4 = turned about the femur, MEDIAL
  up, on LOW + AL if LOW is within 25 mm of (knee AL–AM) straight below AL (lowOK); ext / valgus on TOP + TOP-AM if cut.
- posefit patellaFor v4.4: shift = root met from outside; turn = root nearest 0.7 × flexion (no flipped patella).

## Testing
- Node: `node tests/<name>.test.mjs` for knee, box, track, sdf, pose, motion, soft, size (+ portal rule, wall touch), and
  `node tests/calibmath.test.mjs "$PWD/js/calibmath.js"`. pose, motion, soft need `npm install` in tools/parts.
- Browser (IWER emulator): `npm pack three@0.176.0 iwer@2.8.0 three-mesh-bvh@0.9.1` into `<dir>/pkgs/<name>-<version>/package`,
  `python3 -m http.server 8123`, `node tests/phase1.test.cjs <dir> http://localhost:8123/index.html [shots dir]`; same for
  phase2, phase3 (~4 min), v4 (67 mm box, left knee + LOW-AM, hand swap, hook), v43 (true size, wall touch, rods on the
  controllers, probe to joint). Env KNEE_SIZE (default 'true'). Run browser tests ONE AT A TIME.
  Playwright routes jsDelivr to the packs (the container cannot reach jsDelivr).

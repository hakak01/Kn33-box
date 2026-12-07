# Kn33-box — knee arthroscopy box trainer (Meta Quest 3)
The user is a surgeon with no coding experience. Use simple English. Anything they must do: short numbered steps.
Save tokens: read only what you need. Plan + per-phase details: SPEC.md (read only the current phase). PROGRESS.md: short
"works / next". docs/archive.md: old notes, NEVER read unless the user asks.

## Stack (same as Kn33-arthos)
- index.html + small ES-module JS files in /js. No build step, no npm, no bundler (npm only in tools/parts, dev only).
- Three.js from jsDelivr via the import map in index.html (pinned three@0.176.0; three-mesh-bvh@0.9.1). Draco decoder from
  the same three version.
- WebXR `immersive-ar` (passthrough) in the Meta Quest 3 Browser. GitHub Pages (main branch, root): https://hakak01.github.io/Kn33-box/

## Hard rules
- NEVER open, read or print files in /models (.glb .bin). Load them by path. models/knee/manifest.json is small JSON:
  read it only when needed. Tools print numbers only.
- Code in metres. Show mm (and degrees) to the user, in the UI and in messages.
- Settings + calibration in localStorage via js/settings.js (KEY 'kn33-box-settings-v1': Kn33-arthos uses another key on the
  same github.io origin), with Export/Import JSON buttons.
- Short, commented code. Keep the debug lines (FPS, controller position) working.
- No walking/snap-turn in MR: virtual objects stay locked to the real room.
- Copy tested parts from Kn33-arthos (github.com/hakak01/Kn33-arthos, public) as they are; fix imports only; say which
  extra files a copy needed. Never read Kn33-arthos PROGRESS.md or its /models.
- End of every session: update CLAUDE.md (< 6 KB), PROGRESS.md (< 8 KB; older notes -> docs/archive.md), SPEC.md, bump
  APP_VERSION in js/main.js, push (branch + main), then tell the user to /clear.

## Knee = TRUE anatomy (no fit, no warp, no reshaping)
Open Knee(s) oks003 (left, female, 25 y). tools/atlas/fetch.sh downloads the 14 STLs + 6 MRI marker spheres (not committed;
needs simtk.org in the environment's network). `cd tools/parts && npm install && node trueknee.mjs` (~2 min) ->
models/knee/knee.glb (Draco, 139,300 triangles, 14 parts incl. MCL, LCL), knee_sdf.bin (gzip KSDF: femur, tibia, patella,
menisci), manifest.json (frame, tibia, mriFrame, portalsMM, numbers, tris). Motion: tools/motion/oksmotion.py (Python,
needs the user's joint_mechanics run files) -> models/knee/motion.json + docs/motion-report.md (SPEC phase 2b). Mirrored to a RIGHT knee; knee frame: origin J = middle of the two tibial plateau centres, +x medial, +y up the
tibial shaft axis, +z front. MRI pose = rest pose (MRI flexion 0.7°). Portals (mm): AL -7.8/11.5/60.2, AM 27.1/8.6/58.2,
AL–AM 35.1 mm. LEFT knee = same mesh through a mirror: boxmath kneePlacement opt.side 'left' (det −1; three.js flips culling).

## Files
- index.html: page, import map, Enter/Exit MR, Knee side, Export/Import, knee numbers, debug box.
- js/main.js: renderer, desktop view, XR, rod + probe mounts ('right' = scope ROLE, 'left' = probe ROLE; Probe page swaps the
  controllers: js/hands.js, xr.setSwap, panel words), calibrations, box mode (poseNow = flexion + fig-4 turn), scope + OR
  monitor, contact, positions + hook twirl (probeStick: probe-hand stick y = flexion, x = hookDeg), drill, tour. window.__app.
- js/menu.js: pages Rod, Box, Scope, Pos, Knee, Probe, Drill, Tour; Exit MR (2 presses) on all.
- js/knee.js: loads models/knee (+ motion.json), apply(place, look), setPose(F, P, settle) (ligaments follow + sag; menisci
  slide), hardDist / menDist / menField.
- js/kneemotion.js (plain): motion table blend (motionAt, laxityAt, stressedAt).
- js/kneeparts.js: the Kn33-arthos "parts" interface for this knee (scope copy, sdf, cartilage BVH, kneepose inputs, soft
  tissue: loadSoft, deformSoft, outOfBone, restPoint, followPoint).
- Soft tissue: tools/parts/soft.mjs (reads knee.glb via kneeglb.mjs) -> models/knee/soft.glb, soft.json, soft_cavity.bin,
  built in the MRI pose. js/softfollow.js (plain): bends it with tibia / femur / patella weights. tools/parts/targets.mjs
  scores scope views for tour stops / drill targets (tourmath STOPS, trimath DRILL). js/posefit.js (plain): posemath for this
  knee (poseParams, useShaft) + solvePose from the motion table with the patella solver; kneepose.js imports it. js/kneemath.js (plain): det3, toKnee, lineWeights, blendLine.
- Copied (CREDITS.md): xr, panel, settings, track, oneeuro, trackguard, calibmath, calibration, rod, boxmath, boxmode,
  posemath, sdf, regmath, debug, scope, optics, look, contact, contactmath, kneepose, soft, probe, probemath, shaftcal,
  tri, trimath, tour, tourmath, hands; tools/parts stl, close, sdfbuild, isosurf, soft.
- Box inside (v4.1 boxFrame inBy): TOP side, else rod direction at AL/AM, else head.
- Knee in the box (v4.0, boxmath kneePlacement): AL portal EXACTLY on its hole (AM misses by the spacing difference; warning
  > 10 mm). Leg holder: femur level into the box, tibia tilts with flexion (0° = flat, patella up, foot toward the user);
  figure-of-4 = turned about the femur, MEDIAL side up. Holes: AL + AM for all; TOP + TOP-AM for ext / valgus if TOP-AM is
  cut; LOW + AL for fig-4 if LOW is within 25 mm of 35 mm straight below AL (lowOK).

## Testing
- Node: `node tests/<name>.test.mjs` for knee, box, track, sdf, pose, motion, soft, and
  `node tests/calibmath.test.mjs "$PWD/js/calibmath.js"`. pose, motion, soft need `npm install` in tools/parts.
- Browser (IWER emulator): `npm pack three@0.176.0 iwer@2.8.0 three-mesh-bvh@0.9.1` into `<dir>/pkgs/<name>-<version>/package`,
  serve the repo (`python3 -m http.server 8123`), `node tests/phase1.test.cjs <dir> http://localhost:8123/index.html
  [shots dir]`, same for phase2 (scope, contact, positions, mirror, monitor) and phase3 (soft tissue, tour 9 stops,
  probe + drill 5 targets; ~4 min) and v4 (the user's 67 mm box, hand swap, hook turn).
  Playwright routes jsDelivr to those packs (the container cannot reach jsDelivr).

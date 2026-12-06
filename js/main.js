// Kn33-box: knee arthroscopy box trainer (Meta Quest 3, WebXR passthrough). Phase 1: true knee (oks003) + headset
// skeleton + rod calibration + box calibration + fulcrum lock; the knee sits in the box at its MRI pose, portals on AL / AM.
// Borrowed, tested parts from Kn33-arthos (see CREDITS.md): xr, panel, settings, track, calibration, boxmode, boxmath, sdf.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import * as S from './settings.js';
import { XRSystem, arSupported } from './xr.js';
import { Rod } from './rod.js';
import { InstrumentTrack } from './track.js';
import { Calibrator } from './calibration.js';
import { BoxMode } from './boxmode.js';
import { Debug, mm } from './debug.js';
import { Knee } from './knee.js';
import { mirrorPlace } from './kneemath.js';
import { createMenu } from './menu.js';

export const APP_VERSION = '1.0';
const $ = id => document.getElementById(id);
const status = t => { $('status').textContent = t; };
S.load();
S.settings.box.on = true;                      // box mode is the only mode here

// ---------- renderer, scene, desktop view ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.xr.enabled = true;
$('view').appendChild(renderer.domElement);
const scene = new THREE.Scene(), BG = new THREE.Color(0x0f1a20);
scene.background = BG;
const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.01, 20);
camera.position.set(0.22, 0.12, 0.34);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0.01, 0.01); controls.update();
scene.add(new THREE.HemisphereLight(0xffffff, 0x445055, 1.6));
const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(0.5, 1, 0.8); scene.add(sun);
addEventListener('resize', () => { if (renderer.xr.isPresenting) return; camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

// ---------- the knee ----------
const knee = new Knee();
scene.add(knee.group);
const portalMarks = new THREE.Group();          // desktop view: AL / AM portal points (magenta)
for (let i = 0; i < 2; i++) portalMarks.add(new THREE.Mesh(new THREE.SphereGeometry(0.003, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff40d0, depthTest: false })));
portalMarks.children.forEach(m => { m.renderOrder = 11; });
scene.add(portalMarks);
/** Desktop placement: the knee frame as is (right) or mirrored (left), so the viewer shows the chosen side. */
const deskPlace = () => ({ R: S.settings.box.side === 'left' ? [-1, 0, 0, 0, 1, 0, 0, 0, 1] : [1, 0, 0, 0, 1, 0, 0, 0, 1], t: [0, 0, 0] });

// ---------- XR, instruments ----------
const xr = new XRSystem(renderer, scene, () => [menu.panel]);
const rod = new Rod();
const rodMount = new THREE.Group(); rodMount.visible = false; rodMount.add(rod.group); scene.add(rodMount);
const probeMount = new THREE.Group(); probeMount.visible = false;   // phase 3 (probe hook): stays hidden now
const rodTrack = new InstrumentTrack('Scope', rodMount);
const trustedGrip = () => { const s = xr.right; return s && rodTrack.src === s ? rodTrack.trusted(S.settings.track.guard) : null; };
const calib = new Calibrator({
  rawGrip: trustedGrip, tipWorld: v => rod.tipWorld(v), dirWorld: v => rod.dirWorld(v),
  haptic: (k, ms) => xr.pulse('right', k, ms), onChange: () => {},
});
const box = new BoxMode({ scene, rod, probe: null, rodMount, probeMount,
  scopeTip: () => { const g = trustedGrip(); return g ? rod.tipLocal(new THREE.Vector3()).applyQuaternion(g.quaternion).add(g.position) : null; },
  scopeLine: () => {                             // swing calibration: raw rod line (handle a, direction d, length L)
    const g = trustedGrip(); if (!g) return null;
    rod.apply();
    const a = rod.aim.position.clone().applyQuaternion(g.quaternion).add(g.position);
    const d = new THREE.Vector3(0, 0, -1).applyQuaternion(rod.aim.quaternion).applyQuaternion(g.quaternion).normalize();
    return { a: a.toArray(), d: d.toArray(), L: rod.shaft.scale.z };
  },
  headPos: () => camera.getWorldPosition(new THREE.Vector3()).toArray(),
  tibia: () => knee.tibia(),
  kneeSDF: () => null,                           // phase 2: contact stop
  frozen: () => rodTrack.frozen,
  pulse: (role, k, ms) => xr.pulse(role, k, ms), changed: () => {} });
// left knee: the same placement through a mirror (js/kneemath.js). Wraps box.kneeT so the overlay, texts and checks use it too.
const rightKneeT = box.kneeT.bind(box);
box.kneeT = () => { const p = rightKneeT(); return p && S.settings.box.side === 'left' ? mirrorPlace(p, box.frame) : p; };

// ---------- panel ----------
const debug = new Debug($('debug'));
const tipText = () => {
  if (!rodMount.visible) return 'Rod tip: not tracked';
  const d = knee.hardDist(rod.tipWorld(new THREE.Vector3()).toArray());
  return d === null ? 'Rod tip: knee not placed yet' : d >= 0 ? `Rod tip to bone / cartilage: ${(d * 1000).toFixed(1)} mm` : `Rod tip INSIDE bone by ${(-d * 1000).toFixed(1)} mm`;
};
const menu = createMenu({ S, calib, box, knee, tipText, debugLines: () => debug.text().slice(0, 3),
  setSide: side => { S.settings.box.side = side; S.changed(); refreshPage(); },
  cycleLook: () => { const L = ['solid', 'see', 'off']; S.settings.kneeLook = L[(L.indexOf(S.settings.kneeLook) + 1) % 3]; S.changed(); } });
menu.panel.mesh.visible = false;
scene.add(menu.panel.mesh);
xr.onXButton = () => placeInFront(menu.panel.mesh, 0.55, 0.28, 0.12);
xr.onRightTrigger = () => { if (menu.tab() === 'rod') calib.trigger(); else if (menu.tab() === 'box') box.trigger(); };
xr.onAButton = () => { if (menu.tab() === 'rod') calib.next(); else if (menu.tab() === 'box') box.aButton(); };

/** Put an object in front of the headset (metres: forward, to the left, down), upright and facing me. */
function placeInFront(obj, fwd, left, down) {
  const p = camera.getWorldPosition(new THREE.Vector3()), f = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.getWorldQuaternion(new THREE.Quaternion()));
  f.y = 0; f.normalize();
  const l = new THREE.Vector3(0, 1, 0).cross(f);
  obj.position.copy(p).addScaledVector(f, fwd).addScaledVector(l, left); obj.position.y -= down;
  obj.lookAt(p.x, obj.position.y, p.z);
}

// ---------- web page ----------
function refreshPage() {
  const side = S.settings.box.side === 'left' ? 'left' : 'right', m = knee.man;
  $('btnSide').textContent = `Knee side: ${side.toUpperCase()} (tap to change)`;
  if (m) {
    const n = m.numbers;
    $('numbers').textContent = `Condyle width ${n.condyleWidthMM} mm · plateau ${n.plateauWidthMM} × ${n.plateauDepthMM} mm (width × depth) · ` +
      `MRI flexion ${n.mriFlexionDeg}° · AL–AM ${n.alAmMM} mm (cut your AL and AM holes this far apart)`;
  }
  if (!renderer.xr.isPresenting) showDesk();
}
function showDesk() {
  const pl = deskPlace();
  knee.apply(knee.man ? pl : null, 'solid');
  const p = knee.portalsMM();
  portalMarks.visible = !!p;
  if (p) ['al', 'am'].forEach((k, i) => portalMarks.children[i].position.set(pl.R[0] * p[k][0] / 1000, p[k][1] / 1000, p[k][2] / 1000));
}
$('btnSide').onclick = () => { S.settings.box.side = S.settings.box.side === 'left' ? 'right' : 'left'; S.changed(); refreshPage(); };
$('btnExport').onclick = () => S.exportJSON();
$('btnImport').onclick = () => $('fileImport').click();
$('fileImport').onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  try { await S.importJSON(f); S.settings.box.on = true; calib.reset(); refreshPage(); status('Settings imported.'); } catch (err) { status('Import failed: ' + err.message); }
  e.target.value = '';
};
$('btnExit').onclick = () => xr.exit();
$('version').textContent = `v${APP_VERSION}`;
S.onChange(() => { xr.showModels(S.settings.showControllers); });

knee.load(status).then(man => {
  S.settings.box.portals = { al: [...man.portalsMM.al], am: [...man.portalsMM.am] };   // the true knee's portals (not a setting)
  refreshPage();
  knee.sdfPromise.then(s => status(s ? 'Ready. Put on the headset and press Enter MR.' : 'Knee loaded (distance fields failed: tip distance off).'));
  $('loading').hidden = true;
}).catch(e => { console.error(e); status('Could not load the knee: ' + e.message); });

arSupported().then(ok => {
  const b = $('btnEnter');
  b.disabled = !ok;
  if (!ok) { status('Enter MR needs the Meta Quest Browser (https). Here you can only look at the knee.'); return; }
  b.onclick = async () => { try { await xr.enter(); } catch (err) { console.error(err); status('Could not start MR: ' + err.message); } };
});

// ---------- MR session ----------
let placeFrames = 0, saved = null;
renderer.xr.addEventListener('sessionstart', () => {
  saved = { pos: camera.position.clone(), quat: camera.quaternion.clone() };
  scene.background = null;                       // passthrough: the real room shows behind
  controls.enabled = false;
  box.sessionStart(renderer.xr.getSession());    // the saved box comes back by its Quest anchor
  rodTrack.reset();
  debug.lines.delete('mode');
  portalMarks.visible = false;
  knee.apply(null);
  menu.panel.mesh.visible = true;
  menu.setTab(calib.store().hasTip && calib.store().hasAxis ? 'box' : 'rod');
  placeFrames = 10;                              // wait until the headset pose is known, then place the panel
  xr.showModels(S.settings.showControllers);
  $('btnEnter').hidden = true; $('btnExit').hidden = false;
});
renderer.xr.addEventListener('sessionend', () => {
  scene.background = BG;
  menu.panel.mesh.visible = false;
  rodMount.visible = false;
  if (calib.isRecording()) calib.stop();
  box.sessionEnd();
  if (saved) { camera.position.copy(saved.pos); camera.quaternion.copy(saved.quat); }
  controls.enabled = true;
  refreshPage();
  $('btnEnter').hidden = false; $('btnExit').hidden = true;
});

// ---------- frame loop ----------
const clock = new THREE.Clock(), tmp = new THREE.Vector3();
renderer.setAnimationLoop(time => {
  const dt = Math.min(clock.getDelta(), 0.1), t = time / 1000;
  if (renderer.xr.isPresenting) {
    xr.update();                                 // buttons, laser to the panel
    rod.apply();
    rodTrack.update(xr.right, { emulated: false, tipLocal: rod.tipLocal(tmp), filter: S.settings.filter, guard: S.settings.track.guard, show: true, dt, t });
    if (rodTrack.change === 'lost') xr.pulse('right', 0.8, 120); else if (rodTrack.change === 'back') xr.pulse('right', 0.3, 40);
    box.update(t);                               // calibration samples + fulcrum lock (rod forced through its hole)
    rod.setLost(rodTrack.frozen);
    calib.update(t);                             // records the raw grip while a rod calibration step runs
    box.updateAnchor(renderer.xr.getFrame(), renderer.xr.getReferenceSpace());
    knee.apply(box.kneeT(), S.settings.kneeLook); // knee in the box at its MRI pose (null until the box is calibrated)
    box.afterKnee(dt);                           // overlay (contact stop comes in phase 2)
    if (placeFrames > 0 && --placeFrames === 0) placeInFront(menu.panel.mesh, 0.55, 0.28, 0.12);
    if (debug.tick(dt)) {
      debug.set('rod', rodMount.visible ? `Rod tip ${mm(rod.tipWorld(tmp))} · ${rodTrack.stateText()}` : `Rod: ${rodTrack.stateText()}`);
      debug.set('box', box.depthLine('scope'));
    }
    menu.panel.draw();
  } else if (debug.tick(dt)) { debug.set('mode', 'Desktop view (drag to turn the knee)'); debug.show(); }
  renderer.render(scene, camera);
});

window.__app = { THREE, S, settings: S.settings, scene, camera, renderer, xr, rod, rodMount, rodTrack, calib, box, knee, menu, debug, APP_VERSION };

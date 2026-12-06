// Kn33-box headset panel: 5 pages (Rod, Box, Scope, Position, Knee) on one canvas panel (js/panel.js). Short on purpose.
// Buttons on a page call the app (main.js passes `a`). Right trigger / A act on the Rod / Box page shown (main.js).
import { Panel } from './panel.js';
import { COLORS, calibSummary } from './calibration.js';
import { postClock } from './scope.js';
import { POSE_IDS, POSE_SHORT } from './posefit.js';
import { HIT_STEPS } from './boxmode.js';

const W = 600, H = 980, PX_PER_M = 1800;   // 0.33 m × 0.54 m in the room
const T = (x, y, w, h, label, o = {}) => ({ type: 'label', x, y, w, h, label, ...o });
const B = (x, y, w, h, label, onPress, o = {}) => ({ type: 'button', x, y, w, h, label, onPress, size: 22, ...o });

/** a = { S, calib, box, knee, tipText(), setSide(s), cycleLook(), debugLines(), scope, kneePose, contact, monitorHere(), monitorText(),
 *  applyScope() } */
const next = (list, x) => list[(list.indexOf(x) + 1) % list.length];   // next value of a button's list
export function createMenu(a) {
  const { S, calib, box } = a;
  let tab = 'box';
  const tabs = () => [['rod', 'Rod'], ['box', 'Box'], ['scope', 'Scope'], ['pose', 'Position'], ['knee', 'Knee']].map(([id, name], i) =>
    B(20 + i * 114, 16, 108, 52, name, () => setTab(id), { active: () => tab === id, size: 22 }));
  const common = () => [
    T(20, 880, 560, 30, 'X = panel here · hold B / Y = leave MR', { size: 20, color: '#8fb0b8' }),
    T(20, 905, 560, 70, () => a.debugLines().join('\n'), { size: 18, wrap: true, color: '#8fb0b8', lineHeight: 22 }),
  ];
  const cv = () => calib.view();
  const rod = [
    T(20, 84, 560, 40, () => cv().title, { size: 30, weight: 700, color: '#ffffff' }),
    T(20, 130, 560, 250, () => cv().text, { size: 23, wrap: true }),
    T(20, 385, 560, 34, () => cv().live, { size: 24, color: () => cv().liveColor }),
    T(20, 420, 560, 100, () => cv().result, { size: 23, wrap: true, color: () => cv().resultColor }),
    B(20, 530, 275, 60, () => cv().trig || '—', () => calib.trigger(), { disabled: () => !cv().trig }),
    B(305, 530, 275, 60, () => cv().a || '—', () => calib.next(), { disabled: () => !cv().a }),
    B(20, 600, 275, 54, 'Recalibrate', () => calib.recalibrate()),
    B(305, 600, 275, 54, 'Wander test', () => calib.wanderTest()),
    B(20, 664, 275, 54, () => `Smoothing: ${S.settings.filter.on ? 'ON' : 'off'}`, () => { S.settings.filter.on = !S.settings.filter.on; S.changed(); }),
    B(305, 664, 275, 54, () => `Controllers: ${S.settings.showControllers ? 'shown' : 'hidden'}`, () => { S.settings.showControllers = !S.settings.showControllers; S.changed(); }),
    T(20, 730, 560, 60, () => calibSummary(), { size: 20, wrap: true, color: COLORS.info }),
  ];
  const bv = () => box.view();
  const boxPage = [
    T(20, 84, 560, 40, () => bv().title, { size: 30, weight: 700, color: '#ffffff' }),
    T(20, 128, 560, 150, () => bv().msg, { size: 22, wrap: true, color: '#ffe08a' }),
    T(20, 280, 560, 56, () => bv().dist, { size: 21, wrap: true, color: () => (bv().warn ? COLORS.bad : COLORS.text) }),
    T(20, 338, 560, 30, () => bv().saved, { size: 19, color: '#8fb0b8' }),
    T(20, 366, 560, 30, () => bv().results, { size: 19, color: '#8fb0b8' }),
    B(20, 404, 275, 56, () => (box.step === 'idle' ? 'Calibrate box' : 'Cancel (A)'), () => (box.step === 'idle' ? box.startCalibrate() : box.cancel())),
    B(305, 404, 275, 56, 'Use saved box', () => box.useSaved(), { disabled: () => !box.saved.has }),
    B(20, 468, 275, 50, () => `Method: ${box.method === 'swing' ? 'SWING' : 'TOUCH'}`, () => box.toggleMethod()),
    B(305, 468, 275, 50, () => `Overlay: ${S.settings.box.overlay ? 'ON' : 'off'}`, () => { S.settings.box.overlay = !S.settings.box.overlay; S.changed(); }),
    ...['al', 'am', 'top'].map((id, i) => B(20 + i * 190, 526, 180, 50, `Check ${id.toUpperCase()}`, () => box.retouch(id), { disabled: () => !box.frame })),
    B(20, 584, 180, 50, 'Add LOW', () => box.setHole('low'), { disabled: () => !box.frame }),
    B(210, 584, 180, 50, 'Add TOP-AM', () => box.setHole('tam'), { disabled: () => !box.frame }),
    B(400, 584, 180, 50, 'Forget extra', () => box.forgetExtras(), { disabled: () => !box.frame }),
    T(20, 646, 560, 110, () => bv().knee, { size: 21, wrap: true, color: () => (bv().kneeWarn ? COLORS.bad : COLORS.good) }),
    T(20, 760, 560, 30, () => box.depthLine('scope'), { size: 21 }),
    T(20, 792, 560, 30, () => a.tipText(), { size: 21, color: COLORS.info }),
  ];
  const n = () => (a.knee.man ? a.knee.man.numbers : null);
  const knee = [
    T(20, 84, 560, 40, 'Knee: Open Knee(s) oks003', { size: 30, weight: 700, color: '#ffffff' }),
    T(20, 128, 560, 60, 'Female, 25 y, healthy. True size and shape (MRI). Position: see the Position page.', { size: 21, wrap: true }),
    B(20, 196, 275, 60, () => `Side: ${S.settings.box.side === 'left' ? 'LEFT' : 'RIGHT'} knee`, () => a.setSide(S.settings.box.side === 'left' ? 'right' : 'left'), { size: 24 }),
    B(305, 196, 275, 60, () => `Look: ${{ solid: 'SOLID', see: 'SEE-THROUGH', off: 'HIDDEN' }[S.settings.kneeLook] || 'SOLID'}`, () => a.cycleLook(), { size: 24 }),
    T(20, 270, 560, 230, () => {
      const m = n(), p = a.knee.portalsMM();
      if (!m) return 'Loading the knee…';
      return `Condyle width ${m.condyleWidthMM} mm\nPlateau width ${m.plateauWidthMM} mm, depth ${m.plateauDepthMM} mm\n` +
        `MRI flexion ${m.mriFlexionDeg}°\nAL–AM portals ${m.alAmMM} mm apart (cut the box holes this far apart)\n` +
        `AL ${p.al.join(' / ')} mm · AM ${p.am.join(' / ')} mm (medial / up / front from the joint centre)`;
    }, { size: 21, wrap: true }),
    T(20, 510, 560, 110, () => bv().knee, { size: 21, wrap: true, color: () => (bv().kneeWarn ? COLORS.bad : COLORS.good) }),
    T(20, 630, 560, 30, () => a.tipText(), { size: 22, color: COLORS.info }),
  ];
  // ---- Scope: lens, light post, picture, monitor; contact stop ----
  const sc = () => S.settings.scope, bc = () => S.settings.box.contact, set = f => () => { f(); a.applyScope(); };
  const onOff = x => (x ? 'ON' : 'off');
  const scopePage = [
    T(20, 84, 560, 40, 'Scope + contact stop', { size: 30, weight: 700, color: '#ffffff' }),
    T(20, 126, 560, 56, 'Right stick left / right = turn the light post. Left grip with the laser on the monitor = move it.', { size: 20, wrap: true, color: '#8fb0b8' }),
    B(20, 186, 275, 52, () => `Scope view: ${onOff(sc().on)}`, set(() => { sc().on = !sc().on; })),
    B(305, 186, 275, 52, () => `Lens ${sc().lensDeg}°`, set(() => { sc().lensDeg = next([30, 70, 0], sc().lensDeg); })),
    B(20, 246, 275, 52, () => `Post ${postClock(sc().postDeg)} (reset)`, set(() => { sc().postDeg = 0; })),
    B(305, 246, 275, 52, () => `Lens looks ${sc().lensAway ? 'AWAY from' : 'TOWARD'} post`, set(() => { sc().lensAway = !sc().lensAway; }), { size: 19 }),
    B(20, 306, 180, 52, () => `View ${sc().fovDeg}°`, set(() => { sc().fovDeg = next([85, 100, 115], sc().fovDeg); })),
    B(210, 306, 180, 52, () => `Light ${sc().lightPct} %`, set(() => { sc().lightPct = next([50, 75, 100, 150, 200], sc().lightPct); })),
    B(400, 306, 180, 52, () => `Picture ${S.settings.optics.res}`, set(() => { S.settings.optics.res = next([1024, 768, 512], S.settings.optics.res); })),
    B(20, 366, 180, 52, 'Monitor here', () => a.monitorHere()),
    B(210, 366, 180, 52, () => `Size ${Math.round(sc().monitor.widthM * 1000)} mm`, set(() => { sc().monitor.widthM = next([0.4, 0.6, 0.8, 1.0], sc().monitor.widthM); })),
    B(400, 366, 180, 52, () => `Debug: ${onOff(sc().debug)}`, set(() => { sc().debug = !sc().debug; })),
    T(20, 424, 560, 30, () => a.monitorText(), { size: 19, color: '#8fb0b8' }),
    T(20, 456, 560, 30, () => { const s = a.scope; return s.lensMM === null ? 'Lens: not in the knee' : `Lens to surface ${s.lensMM.toFixed(1)} mm${s.clamped ? ' · TOUCHING (held off)' : ''}${s.outside ? ' · outside the joint' : ''}`; }, { size: 21, color: COLORS.info }),
    T(20, 500, 560, 30, 'Contact stop (the drawn rod stops on the knee)', { size: 22, weight: 700, color: '#ffffff' }),
    B(20, 536, 180, 52, () => `Stop: ${onOff(bc().on)}`, () => { bc().on = !bc().on; S.changed(); }),
    B(210, 536, 180, 52, () => `Hit at ${bc().hitMM} mm`, () => { bc().hitMM = next(HIT_STEPS, bc().hitMM); S.changed(); }),
    B(400, 536, 180, 52, () => `Menisci stop: ${onOff(sc().menisciStop)}`, () => { sc().menisciStop = !sc().menisciStop; S.changed(); }, { size: 19 }),
    B(20, 596, 180, 52, () => `Buzz: ${onOff(bc().buzz)}`, () => { bc().buzz = !bc().buzz; S.changed(); }),
    B(210, 596, 180, 52, () => `Red edge: ${onOff(bc().red)}`, () => { bc().red = !bc().red; S.changed(); }),
    B(400, 596, 180, 52, 'Reset counts', () => { a.box.resetCounts(); a.contact.reset(); }),
    T(20, 656, 560, 210, () => { const v = a.box.contactView(); return [...v.lines, v.hits, `Scope sheath scuffs on cartilage: ${a.contact.total()}`, v.other, v.last].filter(Boolean).join('\n'); },
      { size: 20, wrap: true, lineHeight: 27 }),
  ];
  // ---- Position: flexion (any angle 0–90°), extension, valgus stress, figure-of-4 ----
  const pc = () => S.settings.box.pose;
  const setFlex = f => { pc().flexDeg = Math.min(90, Math.max(0, Math.round(f))); pc().id = 'flex90'; S.changed(); };
  const motionText = () => {   // phase 2b: what the robot motion says at this angle (js/posefit.js solvePose)
    const r = a.kneePose.res, b = a.knee.bandInfo, L = k => (b[k] ? `${k.toUpperCase()} ${b[k].LMM.toFixed(0)} mm${b[k].sagMM > 0.3 ? ' (slack)' : ''}` : '');
    if (!r || r.rotDeg === undefined) return a.knee.motion ? '' : 'Motion table models/knee/motion.json not loaded: flexion about the condyle axis only.';
    return `Tibial rotation ${r.rotDeg >= 0 ? '+' : ''}${r.rotDeg.toFixed(1)}° (+ = internal, vs 0°)` +
      (Math.abs(r.laxDeg) > 0.05 ? ` · ${r.laxDeg > 0 ? 'valgus' : 'varus'} ${Math.abs(r.laxDeg).toFixed(1)}°` : '') +
      ` · menisci back ${(a.knee.menK * 100).toFixed(0)} %\n` + ['acl', 'pcl', 'mcl', 'lcl'].map(L).filter(Boolean).join(' · ');
  };
  const posePage = [
    T(20, 84, 560, 40, 'Knee position', { size: 30, weight: 700, color: '#ffffff' }),
    T(20, 126, 560, 56, 'Left stick UP / DOWN = flexion 0–90°. Left stick PRESS = next position. Femur + patella move; tibia stays.', { size: 20, wrap: true, color: '#8fb0b8' }),
    ...POSE_IDS.map((id, i) => B(20 + i * 142, 186, 134, 60, POSE_SHORT[id], () => a.kneePose.set(id), { active: () => pc().id === id, size: 21 })),
    ...[0, 30, 60, 90].map((f, i) => B(20 + i * 94, 256, 86, 52, `${f}°`, () => setFlex(f), { active: () => pc().id === 'flex90' && Math.round(pc().flexDeg) === f, size: 21 })),
    B(396, 256, 88, 52, '−5°', () => setFlex(pc().flexDeg - 5), { size: 21 }),
    B(492, 256, 88, 52, '+5°', () => setFlex(pc().flexDeg + 5), { size: 21 }),
    B(20, 316, 270, 52, () => `Valgus at ${pc().valgusFlexDeg}° flexion`, () => { pc().valgusFlexDeg = next([15, 20, 25, 30], pc().valgusFlexDeg); S.changed(); }, { size: 20 }),
    B(310, 316, 270, 52, () => `Stress ${pc().stressPct} % of laxity`, () => { pc().stressPct = next([50, 75, 100], pc().stressPct); S.changed(); }, { size: 20 }),
    T(20, 376, 560, 60, () => a.kneePose.text(), { size: 20, wrap: true, color: COLORS.good }),
    T(20, 438, 560, 64, () => motionText(), { size: 18, wrap: true, color: COLORS.info, lineHeight: 24 }),
    T(20, 506, 560, 130, () => a.box.placeText() || 'Calibrate the box first (Box page).', { size: 20, wrap: true }),
    T(20, 640, 560, 96, 'Motion = this knee\'s own robot data (Open Knee(s) oks003). Holes: flexion = AL + AM; extension + valgus on their back on TOP + TOP-AM; figure-of-4 on its lateral side on LOW + AL.',
      { size: 18, wrap: true, color: '#8fb0b8' }),
    T(20, 740, 560, 30, () => a.tipText(), { size: 21, color: COLORS.info }),
  ];
  const pages = { rod: [...tabs(), ...rod, ...common()], box: [...tabs(), ...boxPage, ...common()], scope: [...tabs(), ...scopePage, ...common()],
    pose: [...tabs(), ...posePage, ...common()], knee: [...tabs(), ...knee, ...common()] };
  const panel = new Panel({ width: W / PX_PER_M, height: H / PX_PER_M, pxPerM: PX_PER_M, items: pages[tab] });
  function setTab(name) { tab = name; panel.setItems(pages[name]); }
  return { panel, setTab, tab: () => tab, pages };
}

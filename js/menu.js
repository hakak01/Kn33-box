// Kn33-box headset panel: 3 pages (Rod, Box, Knee) on one canvas panel (js/panel.js). Short on purpose.
// Buttons on a page call the app (main.js passes `a`). Right trigger / A act on the page shown (main.js).
import { Panel } from './panel.js';
import { COLORS, calibSummary } from './calibration.js';

const W = 600, H = 980, PX_PER_M = 1800;   // 0.33 m × 0.54 m in the room
const T = (x, y, w, h, label, o = {}) => ({ type: 'label', x, y, w, h, label, ...o });
const B = (x, y, w, h, label, onPress, o = {}) => ({ type: 'button', x, y, w, h, label, onPress, size: 22, ...o });

/** a = { S, calib, box, knee, tipText(), setSide(s), cycleLook(), debugLines() } */
export function createMenu(a) {
  const { S, calib, box } = a;
  let tab = 'box';
  const tabs = () => [['rod', 'Rod'], ['box', 'Box'], ['knee', 'Knee']].map(([id, name], i) =>
    B(20 + i * 190, 16, 180, 52, name, () => setTab(id), { active: () => tab === id, size: 26 }));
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
    T(20, 128, 560, 60, 'Female, 25 y, healthy. True size and shape (MRI). Drawn at its MRI pose.', { size: 21, wrap: true }),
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
  const pages = { rod: [...tabs(), ...rod, ...common()], box: [...tabs(), ...boxPage, ...common()], knee: [...tabs(), ...knee, ...common()] };
  const panel = new Panel({ width: W / PX_PER_M, height: H / PX_PER_M, pxPerM: PX_PER_M, items: pages[tab] });
  function setTab(name) { tab = name; panel.setItems(pages[name]); }
  return { panel, setTab, tab: () => tab, pages };
}

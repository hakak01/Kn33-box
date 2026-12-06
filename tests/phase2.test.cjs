// Browser test (IWER Quest emulator), Kn33-box phase 2: scope picture on the OR monitor, light post (right stick), contact
// stop (drawn rod stops on the knee: push, red edge, cartilage hit), 4 knee positions (90°, extension, valgus, figure-of-4)
// on their hole pairs (AL + AM, TOP + TOP-AM, LOW + AL), the left-knee mirror on the TOP / LOW sites, the monitor place.
// Run: python3 -m http.server 8123 &  node tests/phase2.test.cjs <dir with pkgs/...> http://localhost:8123/index.html [shots dir]
// (pkgs: three-0.176.0, iwer-2.8.0, three-mesh-bvh-0.9.1, each from `npm pack`, unpacked in <dir>/pkgs/<name>-<version>/package)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const S = process.argv[2], PAGE = process.argv[3], SHOTS = process.argv[4] || null;
const IWER = fs.readFileSync(path.join(S, 'pkgs/iwer-2.8.0/package/build/iwer.min.js'), 'utf8');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 900, height: 700 } });
  await ctx.route('https://cdn.jsdelivr.net/npm/**', r => {
    const m = new URL(r.request().url()).pathname.match(/^\/npm\/([^@]+)@([^/]+)\/(.*)$/);
    const dir = m && path.join(S, 'pkgs', `${m[1]}-${m[2]}`, 'package');
    if (!dir || !fs.existsSync(dir)) return r.continue();
    const f = path.join(dir, m[3]);
    r.fulfill({ path: f, contentType: f.endsWith('.wasm') ? 'application/wasm' : 'application/javascript' });
  });
  await ctx.addInitScript(IWER + `;window.__dev = new IWER.XRDevice(IWER.metaQuest3); __dev.installRuntime({ forceInstall: true });`);
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/ERR_TUNNEL_CONNECTION_FAILED/.test(m.text())) errors.push(m.text()); });
  await page.goto(PAGE);
  await page.waitForFunction(() => window.__app && document.getElementById('loading').hidden, null, { timeout: 60000 });
  await page.waitForFunction(() => __app.knee.sdf, null, { timeout: 60000 });
  ok(await page.evaluate(() => Object.keys(__app.parts.copies).length === 12 && Object.keys(__app.parts.bvh).length === 4 && __app.parts.group.parent),
    'scope copy of the 12 knee parts + 4 cartilage BVHs');

  // ---- MR, calibrated rod, controllers driven by target poses (helpers from tests/phase1.test.cjs)
  await page.click('#btnEnter');
  await page.waitForFunction(() => __app.renderer.xr.isPresenting && __app.xr.right && __app.xr.left, null, { timeout: 20000 });
  ok(await page.evaluate(() => __app.monitor.visible), 'OR monitor shown in MR');
  await page.evaluate(() => { const c = __app.settings.calib; c.hasTip = c.hasAxis = true; c.tipM = [0, -0.02, -0.2]; c.axis = [0, -0.0995, -0.995]; c.tipRmsMM = 0.4; __app.calib.reset(); __app.rod.apply(); });
  await page.evaluate(() => {
    const T = __app.THREE, V = (...a) => new T.Vector3(...a); window.V = V; window.__tgt = {};
    for (const h of ['left', 'right']) { const c0 = __dev.controllers[h]; c0.position.set(0, 0, 0); c0.quaternion.set(0, 0, 0, 1); }
  });
  await sleep(500);
  await page.evaluate(() => {
    const T = __app.THREE; window.__G = {};
    for (const h of ['left', 'right']) { const g = __app.xr[h].grip; __G[h] = { p: g.position.clone(), q: g.quaternion.clone() }; }
    const loop = () => {
      for (const hand of ['left', 'right']) {
        const t = __tgt[hand]; if (!t) continue;
        const G = __G[hand], qc = t.q.clone().multiply(G.q.clone().invert()), pc = t.p.clone().sub(G.p.clone().applyQuaternion(qc));
        const c = __dev.controllers[hand]; c.position.set(pc.x, pc.y, pc.z); c.quaternion.set(qc.x, qc.y, qc.z, qc.w);
      }
      requestAnimationFrame(loop);
    };
    loop();
    window.__rodPose = (hand, tipW, dirW) => {
      const g = __app.box._geo('scope'), q = new T.Quaternion().setFromUnitVectors(g.dir, V(...dirW).normalize());
      const tipL = g.H.clone().addScaledVector(g.dir, g.L);
      __tgt[hand] = { p: V(...tipW).sub(tipL.applyQuaternion(q)), q };
      return g.L;
    };
  });
  const pose = (tip, dir) => page.evaluate(([t, d]) => __rodPose('right', t, d), [tip, dir]);
  const press = async (btn, hand = 'right') => {
    await page.evaluate(([b, h]) => __dev.controllers[h].updateButtonValue(b, 1), [btn, hand]); await sleep(150);
    await page.evaluate(([b, h]) => __dev.controllers[h].updateButtonValue(b, 0), [btn, hand]); await sleep(150);
  };
  /** Touch-calibrate all 5 holes (AL, AM, TOP, LOW, TOP-AM). User at z = 0 looking to -z: front wall at z = -0.5. */
  const calibrate = async pts => {
    await page.evaluate(() => { __app.menu.setTab('box'); __app.settings.box.method = 'touch'; __app.box.startCalibrate(); });
    for (const p of pts) { await pose(p, [0, -0.2, -1]); await sleep(900); await press('trigger'); await sleep(1500); }
    return page.evaluate(() => !!(__app.box.frame && __app.box.step === 'idle' && __app.box.frame.holes.low && __app.box.frame.holes.tam));
  };
  const sp = await page.evaluate(() => __app.knee.man.numbers.alAmMM / 1000);   // holes spaced like the knee portals
  const boxR = [[-sp / 2, 1.2, -0.5], [sp / 2, 1.2, -0.5], [-sp / 2, 1.3, -0.44], [-sp / 2, 1.2 - sp, -0.5], [sp / 2, 1.3, -0.44]];
  ok(await calibrate(boxR), 'box calibrated with all 5 holes (AL, AM, TOP, LOW, TOP-AM)');
  await page.waitForFunction(() => __app.kneePose.model && !__app.kneePose.moving(), null, { timeout: 10000 });

  // ---- 90° flexion (default): femur shaft goes into the box
  const f90 = await page.evaluate(() => {
    const T = __app.THREE, k = __app.knee, p = __app.box.kneeT(), d = new T.Vector3(0, 1, 0).transformDirection(k.femMat).transformDirection(k.group.matrix);
    return { text: __app.kneePose.text(), site: p.site, d: d.toArray(), posed: k.posed, men: k.parts.meniscus_m.matrix.equals(new T.Matrix4()), tib: k.parts.tibia.matrix.equals(new T.Matrix4()) };
  });
  ok(f90.site === 'front' && f90.posed && /90° flexion: flexion (89|90)°/.test(f90.text), `90° flexion on AL + AM: "${f90.text}"`);
  ok(f90.d[2] < -0.95, `femur shaft points into the box (room direction ${f90.d.map(x => x.toFixed(2)).join(', ')})`);
  ok(f90.men && f90.tib, 'tibia and menisci stay (not moved)');

  // ---- scope view: rod in AL, aimed at the medial femoral condyle
  const hole = await page.evaluate(() => __app.box.frame.holes.al.p), aim = [0.42, -0.02, -0.9], an = Math.hypot(...aim), dir = aim.map(x => x / an);
  const tipAt = depth => hole.map((x, i) => x + dir[i] * depth);
  await pose(tipAt(0.03), dir); await sleep(1500);
  const sv = await page.evaluate(() => {
    const b = __app.scope.snapshot(128); let sum = 0, lit = 0, n = 0;
    for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { if ((x - 64) ** 2 + (y - 64) ** 2 > 50 ** 2) continue; const i = 4 * (y * 128 + x), l = (b[i] + b[i + 1] + b[i + 2]) / 3; sum += l; n++; if (l > 30) lit++; }
    return { id: __app.box.cur.scope.id, mean: sum / n, lit: lit / n, lens: __app.scope.lensMM, info: __app.scope.infoKey };
  });
  ok(sv.id === 'al' && sv.lens !== null, `scope in AL, lens ${sv.lens && sv.lens.toFixed(1)} mm from the knee`);
  ok(sv.mean > 20 && sv.lit > 0.2, `scope picture shows the knee (mean ${sv.mean.toFixed(0)} of 255, ${(sv.lit * 100).toFixed(0)} % lit)`);
  ok(/30° scope/.test(sv.info) && /Post 12 o'clock/.test(sv.info), 'monitor corner text: 30° scope, post 12 o\'clock');
  const shot = async name => { if (!SHOTS) return; const url = await page.evaluate(() => { const n = 384, b = __app.scope.snapshot(n), c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), im = x.createImageData(n, n);
    for (let y = 0; y < n; y++) im.data.set(b.subarray(4 * n * (n - 1 - y), 4 * n * (n - y)), 4 * n * y); x.putImageData(im, 0, 0); return c.toDataURL('image/png'); });
    fs.writeFileSync(path.join(SHOTS, name), Buffer.from(url.split(',')[1], 'base64')); };
  await shot('scope-90-al.png');

  // ---- light post: right stick right for 0.5 s turns it clockwise, saved when let go
  await page.evaluate(() => __dev.controllers.right.updateAxes('thumbstick', 1, 0)); await sleep(500);
  await page.evaluate(() => __dev.controllers.right.updateAxes('thumbstick', 0, 0)); await sleep(800);   // saved 300 ms after a change
  const post = await page.evaluate(() => ({ deg: __app.settings.scope.postDeg, saved: JSON.parse(localStorage.getItem('kn33-box-settings-v1')).scope.postDeg }));
  ok(post.deg > 5 && post.deg < 120 && Math.abs(post.saved - post.deg) < 1e-6, `light post turned to ${post.deg.toFixed(0)}° and saved`);
  await shot('scope-90-post.png');
  await page.evaluate(() => { __app.settings.scope.postDeg = 0; __app.scope.setLens(); });

  // ---- contact stop: push the rod 20 mm past the condyle
  let free = null;
  for (let dmm = 40; dmm <= 110; dmm += 5) {
    await pose(tipAt(dmm / 1000), dir); await sleep(250);
    const r = await page.evaluate(() => ({ st: __app.box.cur.scope.stop, depth: __app.box.cur.scope.f && __app.box.cur.scope.f.depth }));
    if (r.st && r.st.stopped) { free = dmm; break; }
  }
  ok(free !== null, `the drawn rod stops on the knee (hand at ${free} mm depth)`);
  await pose(tipAt((free + 12) / 1000), dir); await sleep(800);
  const cs = await page.evaluate(() => {
    const st = __app.box.cur.scope.stop, tip = __app.rod.tipWorld(new __app.THREE.Vector3()).toArray();
    return { st, line: __app.box.contactLine('scope'), red: __app.scope.redEdge, d: __app.knee.hardDist(tip), hits: __app.box.hitsTotal(), info: __app.scope.infoKey };
  });
  ok(cs.st && cs.st.stopped && cs.st.push > 0.005, `pushing 12 mm more: ${cs.line}`);
  ok(cs.d > -0.0005, `drawn tip stays on the surface (${(cs.d * 1000).toFixed(1)} mm from bone / cartilage)`);
  ok(cs.red > 0, `red picture edge while pushing (${cs.red.toFixed(2)})`);
  ok(cs.hits >= 1 || cs.st.tissue !== 'cartilage', `cartilage hit counted (${cs.hits}, touching ${cs.st.tissue})`);
  await shot('scope-90-push.png');
  await pose(tipAt(0.03), dir); await sleep(600);

  // ---- positions: extension on TOP + TOP-AM, valgus, figure-of-4 on LOW + AL, back to 90°
  const posAt = async id => {
    await page.evaluate(i => __app.kneePose.set(i), id); await sleep(1500);
    return page.evaluate(() => { const T = __app.THREE, k = __app.knee, p = __app.box.kneeT(), R = p.R;
      const d = new T.Vector3(0, 1, 0).transformDirection(k.femMat).transformDirection(k.group.matrix);
      return { text: __app.kneePose.text(), site: p.site, ok: p.handedOK && !p.warn, err: p.errMM, posed: k.posed, femur: d.toArray(),
        R, front: [R[2], R[5], R[8]], med: [R[0], R[3], R[6]], up: [R[1], R[4], R[7]], det: k.group.matrix.determinant(), place: __app.box.placeText() }; });
  };
  const ext = await posAt('ext');
  ok(ext.site === 'top' && ext.ok && !ext.posed && ext.front[1] > 0.95, `extension: on its back on TOP + TOP-AM, MRI pose (AL ${ext.err.al.toFixed(1)}, AM ${ext.err.am.toFixed(1)} mm)`);
  ok(Math.abs(ext.femur[2]) > 0.95 && Math.abs(ext.femur[1]) < 0.2, `extension: femur lies flat (${ext.femur.map(x => x.toFixed(2)).join(', ')})`);
  const vl = await posAt('valgus');
  ok(vl.site === 'top' && /medial side open (3\.[5-9]|4\.\d)/.test(vl.text), `valgus: "${vl.text}"`);
  const f4 = await posAt('fig4');
  ok(f4.site === 'low' && f4.ok && /lateral side open (3\.[5-9]|4\.\d)/.test(f4.text) && f4.med[1] > 0.95, `figure-of-4 on LOW + AL, lateral side down: "${f4.text}"`);
  await page.evaluate(() => __app.menu.setTab('pose'));
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'mr-fig4.png') });
  await press('thumbstick', 'left'); await sleep(1500);   // left stick press: next position (figure-of-4 -> 90°)
  ok(await page.evaluate(() => __app.settings.box.pose.id === 'flex90' && __app.box.kneeT().site === 'front'), 'left stick press: next position (back to 90° on AL + AM)');

  // ---- LEFT knee in a mirrored box: the mirror on the TOP and LOW sites
  await page.evaluate(() => { __app.settings.box.side = 'left'; __app.S.changed(); });
  const boxL = boxR.map(p => [-p[0], p[1], p[2]]);
  ok(await calibrate(boxL), 'left box calibrated (AL on the right, all 5 holes)');
  const right = { ext, fig4: f4 }, left = {};
  for (const id of ['ext', 'fig4', 'flex90']) left[id] = await posAt(id);
  for (const id of ['ext', 'fig4']) {
    const L = left[id], R = right[id];
    ok(L.ok && L.det < 0 && L.err.al < 2.5 && L.err.am < 2.5, `left ${id}: placed on ${L.site}, mirrored (AL ${L.err.al.toFixed(1)}, AM ${L.err.am.toFixed(1)} mm)`);
    // the left knee in the mirrored box = the mirror image (room x -> -x) of the right knee in its box: row 0 of R flips
    ok(L.R.every((x, i) => Math.abs(x - (i < 3 ? -1 : 1) * R.R[i]) < 0.03), `left ${id}: the mirror image of the right knee (medial ${L.med.map(x => x.toFixed(2))}, thigh ${L.up.map(x => x.toFixed(2))})`);
  }
  ok(left.flex90.site === 'front' && left.flex90.det < 0 && left.flex90.femur[2] < -0.95, 'left 90°: femur into the box');
  await pose(boxL[0].map((x, i) => x + [-0.42, -0.02, -0.9][i] / an * 0.035), [-0.42, -0.02, -0.9]); await sleep(1500);
  const lv = await page.evaluate(() => { const b = __app.scope.snapshot(64); let s = 0; for (let i = 0; i < b.length; i += 4) s += b[i] + b[i + 1] + b[i + 2]; return { id: __app.box.cur.scope.id, mean: s / (b.length * 0.75) }; });
  ok(lv.id === 'al' && lv.mean > 10, `left knee: scope in AL sees the knee (mean ${lv.mean.toFixed(0)})`);
  await shot('scope-left-90.png');
  await page.evaluate(() => { __app.settings.box.side = 'right'; __app.S.changed(); });

  // ---- monitor: "Monitor here" saves it in the box frame
  await page.evaluate(() => __app.menu.pages.scope.find(i => i.label === 'Monitor here').onPress());
  ok(await page.evaluate(() => __app.settings.scope.monitor.has && __app.settings.scope.monitor.rel === 'box'), 'Monitor here: saved next to the box');
  await page.evaluate(() => __app.menu.setTab('scope'));
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'mr-scope-page.png') });

  ok(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  await browser.close();
  console.log(fails ? `\n${fails} FAILED` : '\nall passed'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });

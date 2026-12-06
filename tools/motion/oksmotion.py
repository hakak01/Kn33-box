#!/usr/bin/env python3
# Kn33-box phase 2b: knee motion table from oks003's OWN robot data (Open Knee(s), simVITRO robot, Cleveland Clinic).
# Dev tool (Python): pip install numpy scipy trimesh rtree nptdms. Prints numbers only.
#
# Inputs (from the login download joint_mechanics-oks003.zip, TibiofemoralJoint/KinematicsKinetics/<run>/; not committed):
#   --tdms  <run>_main_processed.tdms (sensor poses of the femur + tibia rigid bodies, robot JCS channels)
#   --prj   the run's Configuration/Project.sVprj (zip: State.cfg holds the "MRI Fiducial Sphere Positions" digitization)
# Public inputs: tools/atlas/oks003 (fetch.sh: MRC surfaces + markers/ = the MRI fiducial spheres), models/knee/manifest.json
# (mriFrame: MRI -> app frame). Writes models/knee/motion.json (the app reads it) and docs/motion-report.md.
#
# Steps
# 1. Registration (as Open Knee(s) utl/Registration/convert_to_image_CS.py): sphere centres digitized in each bone sensor's
#    frame <-> sphere centres fitted to the MRI marker surfaces (SVD) -> T_I_FEM, T_I_TIB. Femur in the tibia's MRI frame
#    at each robot sample: M = T_I_TIB · inv(T_W_tibSensor) · T_W_femSensor · inv(T_I_FEM).
# 2. Rows every 5° of the BONE flexion (Grood-Suntay, the lab's own landmarks: 'State.Knee JCS', sensors): mean pose of the
#    loading and unloading halves (±0.5°). The robot stopped at ~89° bone flexion: the 90° row continues the last 5° turn.
# 3. Contact (user choice 6 Dec 2026, option 1): the robot's rotations and front-back / side translations are kept; per row
#    only the height along the tibial axis (h) and a small coronal tilt (a) are set so both compartments just touch
#    (deepest femoral-on-tibial cartilage overlap TARGET_MM). Reason: with the registration alone the cartilage overlaps
#    1.0–2.4 mm (robot load ~50 N compresses it; sphere / segmentation error ~0.5–1 mm each).
# 4. Valgus / varus laxity at 0/30/60/90°: public summary oks/DataSummary/Envelope/oks003_VV.svg (robot laxity test limits);
#    the sign of the robot's "Valgus Angle" channel is checked against the registered bones (step 5).
# 5. Report: every 5° (contact check) and every 10°: tibial rotation (Grood & Suntay 1983 JCS from the lab's digitized
#    epicondyles / plateau points; reproduces the lab's 'Knee JCS' channels), flexion facet centres (FFC, sagittal circle on the
#    posterior condyle: Iwaki 2000, Freeman & Pinskerova 2005) and contact centres front-back, ligament lengths (ends = last
#    10 % of each ligament along its long axis), deepest overlap.
import argparse, io, json, re, sys, zipfile, datetime
import numpy as np, trimesh
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation as Rot
from nptdms import TdmsFile

ap = argparse.ArgumentParser()
ap.add_argument('--tdms', required=True); ap.add_argument('--prj', required=True)
ap.add_argument('--atlas', default='tools/atlas/oks003'); ap.add_argument('--manifest', default='models/knee/manifest.json')
ap.add_argument('--out', default='models/knee/motion.json'); ap.add_argument('--report', default='docs/motion-report.md')
args = ap.parse_args()
TARGET_MM = 0.1          # each compartment: deepest overlap after the contact step (cartilage just touching)
TILT_MAX = 1.0           # deg: largest coronal tilt the contact step may add (then height alone: deeper side)
# public laxity limits (robot JCS "Valgus Angle", degrees; min / max force) at 0, 30, 60, 90° (DataSummary/Envelope/oks003_VV.svg)
ENVELOPE_VV = {0: (-3.23, 2.94), 30: (-5.07, 4.10), 60: (-5.57, 5.70), 90: (-6.07, 9.02)}
out = []
def say(s): print(s); out.append(s)

# ---------- helpers ----------
def T_of(q):   # Open Knee(s) get_transformation_matrix: pose (x,y,z m; roll,pitch,yaw rad) -> 4x4 sensor -> world (m)
    q1, q2, q3, q4, q5, q6 = q; c, s = np.cos, np.sin; T = np.eye(4)
    T[0, 0] = c(q6) * c(q5); T[1, 0] = s(q6) * c(q5); T[2, 0] = -s(q5)
    T[0, 1] = c(q6) * s(q5) * s(q4) - s(q6) * c(q4); T[1, 1] = s(q6) * s(q5) * s(q4) + c(q6) * c(q4); T[2, 1] = c(q5) * s(q4)
    T[0, 2] = c(q6) * s(q5) * c(q4) + s(q6) * s(q4); T[1, 2] = s(q6) * s(q5) * c(q4) - c(q6) * s(q4); T[2, 2] = c(q5) * c(q4)
    T[:3, 3] = q[:3]; return T
def mm(T): T = T.copy(); T[:3, 3] *= 1000; return T
def sphere_fit(P):
    A = np.c_[2 * P, np.ones(len(P))]; x = np.linalg.lstsq(A, (P ** 2).sum(1), rcond=None)[0]; c = x[:3]
    return c, np.sqrt(x[3] + c @ c)
def svd_fit(x, y):   # y = T x
    xb, yb = x.mean(0), y.mean(0); P, D, QT = np.linalg.svd((y - yb).T @ (x - xb))
    R = P @ np.diag([1, 1, np.linalg.det(P @ QT)]) @ QT; T = np.eye(4); T[:3, :3] = R; T[:3, 3] = yb - R @ xb; return T
def rotz(a, c):   # rotation by a (deg) about the app z axis (front) through point c
    t = np.radians(a); T = np.eye(4); T[:2, :2] = [[np.cos(t), -np.sin(t)], [np.sin(t), np.cos(t)]]; T[:3, 3] = c - T[:3, :3] @ c; return T
def lift(h): T = np.eye(4); T[1, 3] = h; return T
def tp(T, P): return P @ T[:3, :3].T + T[:3, 3]

class SignedDist:   # signed distance to a closed surface: dense samples + their face normals (− = inside)
    def __init__(s, m, n=200000):
        p, tri = trimesh.sample.sample_surface(m, n, seed=1); s.kd, s.p, s.n = cKDTree(p), p, m.face_normals[tri]; s.lo, s.hi = m.bounds
    def __call__(s, P):
        d, i = s.kd.query(P); g = np.einsum('ij,ij->i', P - s.p[i], s.n[i]); return np.where(g < 0, -d, d)
    def near(s, P, pad=4): return np.all((P > s.lo - pad) & (P < s.hi + pad), axis=1)

# ---------- 1. registration ----------
cfg = zipfile.ZipFile(args.prj).read('State.cfg').decode('latin1').replace('\r', '')
def section(name): return re.search(r'\n\[' + re.escape(name) + r'\]\n(.*?)(\n\[|\Z)', cfg, re.S).group(1)
def arr(sec, key):
    m = re.search(re.escape(key) + r' = "<size\(s\)=([\d ]+)> ([^"]*)"', sec)
    return np.array(m.group(2).split(), float).reshape([int(v) for v in m.group(1).split()])
def sensor_local(sec, rb):   # digitized points (m, world) -> that bone sensor's own frame (mm)
    pts, sen = arr(sec, f'Collected Points Rigid Body {rb} (m)'), arr(sec, f'Collected Points Rigid Body {rb} Position Sensor (m,rad)')
    return np.array([(np.linalg.inv(T_of(s)) @ np.r_[p, 1])[:3] for p, s in zip(pts, sen)]) * 1000
fid = section('MRI Fiducial Sphere Positions'); T_I = {}
for rb, bone, code in ((1, 'femur', 'FMR'), (2, 'tibia', 'TBR')):
    loc = sensor_local(fid, rb); dig = np.array([sphere_fit(loc[i * 10:(i + 1) * 10])[0] for i in range(3)])
    mri = {s: sphere_fit(np.asarray(trimesh.load(f'{args.atlas}/markers/{code}-{s}.stl').vertices))[0] for s in 'LMP'}
    best = None
    for order in ('LMP', 'LPM', 'MLP', 'MPL', 'PLM', 'PML'):     # digitizing order: the one that fits
        Y = np.array([mri[s] for s in order]); T = svd_fit(dig, Y); e = np.linalg.norm(tp(T, dig) - Y, axis=1)
        if best is None or e.max() < best[0].max(): best = (e, order, T)
    T_I[bone] = best[2]
    say(f'registration {bone}: spheres {best[1]}, residual ' + ' / '.join(f'{v:.2f}' for v in best[0]) + ' mm')

# MRI (mm, left) -> app (mm, right knee): mirror x, then rows X, Y, Z about J (manifest.mriFrame)
fr = json.load(open(args.manifest))['mriFrame']
K = np.eye(4); R = np.array([fr['X'], fr['Y'], fr['Z']]); K[:3, :3] = R @ np.diag([-1, 1, 1]); K[:3, 3] = -R @ np.array(fr['J'])
Kinv = np.linalg.inv(K)

# robot run: femur pose in the tibia's frame for every sample
t = TdmsFile.read(args.tdms)
def grp(g, names): return np.array([t[g][n][:] for n in names]).T
Fs = grp('Sensor.Femur Sensor', [f'Femur Sensor_Femur.{a}' for a in 'xyzrpw'])
Ts = grp('Sensor.Tibia Sensor', [f'Tibia Sensor_Tibia.{a}' for a in 'xyzrpw'])
JCS = grp('Kinematics.JCS.Actual', ['Medial Translation', 'Posterior Translation', 'Superior Translation', 'Flexion Angle', 'Valgus Angle', 'Internal Rotation Angle'])
KJ = grp('State.Knee JCS', [f'Knee JCS {n}' for n in ('Medial', 'Posterior', 'Superior', 'Flexion', 'Valgus', 'Internal Rotation')])
cv = lambda q: np.r_[q[:3] / 1000, np.radians(q[3:])]   # the run file stores mm + degrees
Mapp = np.array([K @ T_I['tibia'] @ np.linalg.inv(mm(T_of(cv(b)))) @ mm(T_of(cv(f))) @ np.linalg.inv(T_I['femur']) @ Kinv
                 for f, b in zip(Fs, Ts)])   # femur pose (as built -> posed) in the app frame, mm

# the lab's anatomical landmarks (Knee JCS digitization) in the app frame -> Grood & Suntay joint angles
kj = section('Knee JCS'); LM = {b: tp(K @ T_I[b], sensor_local(kj, rb)) for rb, b in ((1, 'femur'), (2, 'tibia'))}
nz = lambda v: v / np.linalg.norm(v)
lfe, mfe, hip = LM['femur'][0], LM['femur'][1], LM['femur'][2:].mean(0)       # epicondyles, femoral head points
ltp, mtp, ank = LM['tibia'][0], LM['tibia'][1], LM['tibia'][2:].mean(0)       # plateau points, distal tibia points
Of = (lfe + mfe) / 2; Fy0 = nz(hip - Of); Fx0 = nz((mfe - lfe) - (mfe - lfe) @ Fy0 * Fy0); Fz0 = np.cross(Fx0, Fy0)
Ot = (ltp + mtp) / 2; Ty = nz(Ot - ank); Tx = nz((mtp - ltp) - (mtp - ltp) @ Ty * Ty); Tz = np.cross(Tx, Ty)
def gs(F):   # (flexion, valgus, tibial internal rotation) deg, right-knee anatomical signs
    Rm = F[:3, :3]; e1 = Rm @ Fx0; e2 = nz(np.cross(e1, Ty))
    return np.degrees([np.arctan2(-(e2 @ (Rm @ Fy0)), e2 @ (Rm @ Fz0)), np.arcsin(np.clip(e1 @ Ty, -1, 1)), np.arctan2(-(e2 @ Tx), e2 @ Tz)])
G = np.array([gs(F) for F in Mapp]); off = (G - KJ[:, 3:]).mean(0); err = np.abs(G - KJ[:, 3:] - off).max(0)
say(f"joint angles from the registered bones vs the lab's own 'Knee JCS' channels: largest difference flexion {err[0]:.2f}°, "
    f"valgus {err[1]:.2f}°, rotation {err[2]:.2f}° (same signs: + = flexion / valgus / internal rotation)")
bflex = G[:, 0] - off[0]   # bone flexion, zero = the lab's start position (as its channel)

def mesh(name):
    m = trimesh.load(f'{args.atlas}/{name}.stl'); m.apply_transform(K)
    if m.volume < 0: m.invert()   # keep normals pointing out after the mirror
    return m
fc, tbm, tbl = (mesh(n) for n in ('FMC_EMK_02', 'TBC-M_EMK_03', 'TBC-L_EMK_01'))
SD = {'med': SignedDist(tbm), 'lat': SignedDist(tbl)}
FV = np.asarray(fc.vertices)
def contact(F, want=0.5):
    """per compartment: (deepest signed distance mm, contact centroid of the femoral cartilage within `want` mm)."""
    P = tp(F, FV); r = {}
    for k, sd in SD.items():
        Q = P[sd.near(P)]; d = sd(Q); r[k] = (d.min(), Q[d < d.min() + want].mean(0))
    return r
c0 = contact(np.eye(4))
say(f"MRI pose (no motion): deepest medial {c0['med'][0]:+.2f} mm, lateral {c0['lat'][0]:+.2f} mm (− = overlap)")

# ---------- 2. rows every 5° of bone flexion (mean of the loading + unloading halves) ----------
kmax = int(np.argmax(bflex)); fmax = bflex[kmax]
def mean_pose(idx):
    T = np.eye(4); T[:3, :3] = Rot.from_matrix(Mapp[idx, :3, :3]).mean().as_matrix(); T[:3, 3] = Mapp[idx, :3, 3].mean(0); return T
rows = []; hyst = []
for a in range(0, 91, 5):
    if a <= fmax - 0.5:
        up = [i for i in range(kmax + 1) if abs(bflex[i] - a) <= 0.5]; dn = [i for i in range(kmax, len(bflex)) if abs(bflex[i] - a) <= 0.5]
        Tu, Td = mean_pose(up), mean_pose(dn)
        hyst.append((np.degrees(Rot.from_matrix(Tu[:3, :3] @ Td[:3, :3].T).magnitude()), np.linalg.norm(Tu[:3, 3] - Td[:3, 3])))
        rows.append({'flex': a, 'raw': mean_pose(up + dn), 'jcs': JCS[up + dn].mean(0)})
    else:   # past the robot's end: continue the last turn (screw motion from the previous row to the end pose)
        top = [i for i in range(len(bflex)) if bflex[i] >= fmax - 0.5]; Te = mean_pose(top); fe = bflex[top].mean(); prev = rows[-1]
        D = np.linalg.inv(prev['raw']) @ Te; s = (a - fe) / (fe - prev['flex']); E = np.eye(4)
        E[:3, :3] = Rot.from_rotvec(Rot.from_matrix(D[:3, :3]).as_rotvec() * s).as_matrix(); E[:3, 3] = D[:3, 3] * s
        rows.append({'flex': a, 'raw': Te @ E, 'jcs': JCS[top].mean(0), 'extra': a - fe})
say(f'loading vs unloading half: up to {max(h[0] for h in hyst):.1f}° and {max(h[1] for h in hyst):.1f} mm apart (rows = their mean); '
    f'robot end = {fmax:.1f}° bone flexion' + ''.join(f"; {r['flex']}° row = end pose + {r['extra']:.1f}° more of the last turn" for r in rows if 'extra' in r))

# ---------- 3. contact: height h + small coronal tilt a per row ----------
for r in rows:
    F0 = r['raw']; c = contact(F0); piv = (c['med'][1] + c['lat'][1]) / 2; w = np.linalg.norm(c['med'][1] - c['lat'][1])
    h = a = 0.0; pose = lambda: lift(h) @ rotz(a, piv) @ F0
    for it in range(12):   # Newton, analytic Jacobian: lift moves both sides +1 mm/mm; tilt ±w/2 mm per radian
        c = contact(pose()); e = np.array([c['med'][0] + TARGET_MM, c['lat'][0] + TARGET_MM])
        if np.abs(e).max() < 0.01: break
        Jm = np.array([[1, np.radians(1) * w / 2], [1, -np.radians(1) * w / 2]]); dh, da = np.linalg.solve(Jm, -e); h += dh; a += da
    if abs(a) > TILT_MAX:   # tilt capped: height alone puts the deeper side at the target (the other side then has a small gap)
        a = float(np.clip(a, -TILT_MAX, TILT_MAX))
        for it in range(10):
            c = contact(pose()); e = min(c['med'][0], c['lat'][0]) + TARGET_MM
            if abs(e) < 0.01: break
            h -= e
    r.update(F=pose(), h=h, a=a, c=contact(pose()), raw_c=contact(F0))

# ---------- flexion facet centres, ligaments ----------
P_, tri_ = trimesh.sample.sample_surface(fc, 400000, seed=2); N_ = fc.face_normals[tri_]
arc = (np.degrees(np.arctan2(-N_[:, 2], -N_[:, 1])) > 20) & (np.degrees(np.arctan2(-N_[:, 2], -N_[:, 1])) < 110) & (np.abs(N_[:, 0]) < 0.5)
FFC = {}
for side, sg in (('med', 1), ('lat', -1)):   # posterior condylar arc (normal 20..110° from down toward back), sagittal circle
    S = arc & (sg * P_[:, 0] > 8); xc = np.median(P_[S, 0]); S &= np.abs(P_[:, 0] - xc) < 2.5
    y, zz = P_[S, 1], P_[S, 2]; A = np.c_[2 * y, 2 * zz, np.ones(len(y))]; q = np.linalg.lstsq(A, y ** 2 + zz ** 2, rcond=None)[0]
    rad = np.sqrt(q[2] + q[0] ** 2 + q[1] ** 2); rms = np.sqrt(np.mean((np.hypot(y - q[0], zz - q[1]) - rad) ** 2))
    FFC[side] = np.array([xc, q[0], q[1]])
    say(f"flexion facet centre {side}: circle radius {rad:.1f} mm (fit rms {rms:.2f} mm) at x {xc:+.1f}, {q[0]:.1f} mm above J")
lig = {}
for key, name in (('acl', 'ACL_EMK_03'), ('pcl', 'PCL_EMK_02'), ('mcl', 'MCL_EMK_01'), ('lcl', 'LCL_EMK_02')):
    V = np.asarray(mesh(name).vertices); c_ = V.mean(0); u = np.linalg.svd(V - c_)[2][0]; s = (V - c_) @ u
    e1, e2 = V[s < np.quantile(s, 0.1)].mean(0), V[s > np.quantile(s, 0.9)].mean(0)
    lig[key] = (e1, e2) if e1[1] < e2[1] else (e2, e1)   # (tibial / fibular end, femoral end): the femoral end is the upper one
def lig_len(key, F): A, B = lig[key]; return np.linalg.norm(tp(F, B[None])[0] - A)

# ---------- 4. laxity: sign of the robot's valgus channel vs the bones ----------
corr_v = np.corrcoef(G[:, 1], JCS[:, 4])[0, 1]
say(f'robot "Valgus Angle" channel vs valgus from the bones over the run: r = {corr_v:+.2f} (+ = the channel is valgus)')
sgn = 1 if corr_v > 0 else -1
lax = {'flex': [], 'valgusDeg': [], 'varusDeg': []}
for a, (lo, hi) in ENVELOPE_VV.items():
    base = np.interp(a, [r['flex'] for r in rows], [r['jcs'][4] for r in rows])   # robot valgus channel on the passive path
    v = sorted([(lo - base) * sgn, (hi - base) * sgn])                          # anatomical: + = valgus
    lax['flex'].append(a); lax['valgusDeg'].append(round(v[1], 2)); lax['varusDeg'].append(round(-v[0], 2))

# ---------- 5. report ----------
g0 = gs(rows[0]['F']); gm = gs(np.eye(4))
for r in rows: r['gs'] = gs(r['F']) - g0
say(f"0° row vs the MRI pose: flexion {g0[0] - gm[0]:+.1f}°, valgus {g0[1] - gm[1]:+.1f}°, tibial rotation {g0[2] - gm[2]:+.1f}°")
say('')
say('| flexion | lift h (mm) | tilt a (°) | medial deepest (mm) | lateral deepest (mm) | before: medial / lateral |')
say('|---|---|---|---|---|---|')
for r in rows:
    say(f"| {r['flex']}° | {r['h']:+.2f} | {r['a']:+.2f} | {r['c']['med'][0]:+.2f} | {r['c']['lat'][0]:+.2f} | "
        f"{r['raw_c']['med'][0]:+.2f} / {r['raw_c']['lat'][0]:+.2f} |")
say('')
say('Every 10° (app = right knee; relative to 0°: tibial rotation + = internal, valgus + = valgus; AP + = in front of J, mm; '
    'FFC = flexion facet centre; contact = contact centre; ligament = end centre to end centre):')
say('')
say('| flexion | tibial rotation (°) | valgus (°) | medial FFC AP | lateral FFC AP | medial contact AP | lateral contact AP | '
    'ACL (mm) | PCL (mm) | MCL (mm) | LCL (mm) | worst overlap (mm) |')
say('|' + '---|' * 12)
for r in rows:
    if r['flex'] % 10: continue
    F = r['F']; fm, fl = tp(F, FFC['med'][None])[0], tp(F, FFC['lat'][None])[0]; ov = max(0.0, -min(r['c']['med'][0], r['c']['lat'][0]))
    say(f"| {r['flex']}° | {r['gs'][2]:+.1f} | {r['gs'][1]:+.1f} | {fm[2]:+.1f} | {fl[2]:+.1f} | {r['c']['med'][1][2]:+.1f} | "
        f"{r['c']['lat'][1][2]:+.1f} | {lig_len('acl', F):.1f} | {lig_len('pcl', F):.1f} | {lig_len('mcl', F):.1f} | "
        f"{lig_len('lcl', F):.1f} | {ov:.2f} |")
say('')
say('Laxity (robot test limits, relative to the passive path; anatomical, from DataSummary/Envelope/oks003_VV.svg):')
say('| flexion | valgus (°) | varus (°) |'); say('|---|---|---|')
for i, a in enumerate(lax['flex']): say(f"| {a}° | {lax['valgusDeg'][i]:.1f} | {lax['varusDeg'][i]:.1f} |")

# ---------- write ----------
r3 = lambda v, k=1000: [round(float(x) / k, 6) for x in v]
def row_out(r):
    F = r['F']; q = Rot.from_matrix(F[:3, :3]).as_quat()
    return {'flex': r['flex'], 'q': [round(v, 7) for v in q], 't': [round(v / 1000, 7) for v in F[:3, 3]],
            'cM': r3(r['c']['med'][1]), 'cL': r3(r['c']['lat'][1]), 'liftMM': round(r['h'], 2), 'tiltDeg': round(r['a'], 2),
            'rotDeg': round(float(r['gs'][2]), 2), 'valgusDeg': round(float(r['gs'][1]), 2)}
run = re.sub(r'^[0-9a-f]{8}-', '', args.tdms.split('/')[-1])
doc = {
    'source': f'Open Knee(s) oks003 joint_mechanics (TibiofemoralJoint, {run}), registered to the MRI with its fiducial spheres; '
              'CC BY-SA 3.0 (simtk.org/projects/openknee)',
    'date': datetime.date.today().isoformat(),
    'frame': 'app knee frame (right knee, metres): femur as built -> posed; tibia fixed; q = [x,y,z,w], t = metres',
    'method': f'robot rotations + front-back/side translations; per row height + coronal tilt (max {TILT_MAX}°) set so both '
              f'compartments just touch (deepest overlap {TARGET_MM} mm). flex = bone flexion (Grood-Suntay, lab landmarks); '
              'rotDeg / valgusDeg relative to 0° (+ = internal / valgus); cM / cL = medial / lateral contact centres (tibia frame).',
    'axes': {'femurFlexion': r3(Fx0, 1), 'femurShaft': r3(Fy0, 1), 'tibiaML': r3(Tx, 1), 'tibiaShaft': r3(Ty, 1)},
    'ffc': {'med': r3(FFC['med']), 'lat': r3(FFC['lat'])},
    'rows': [row_out(r) for r in rows],
    'laxity': {**lax, 'source': 'oks/DataSummary/Envelope/oks003_VV.svg (robot laxity limits), relative to the passive path'},
}
json.dump(doc, open(args.out, 'w'), indent=1)
open(args.report, 'w').write('# Knee motion from oks003 robot data (tools/motion/oksmotion.py)\n\n' + '\n'.join(out) + '\n')
print(f'wrote {args.out} and {args.report}')

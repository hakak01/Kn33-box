# Knee motion from oks003 robot data (tools/motion/oksmotion.py)

registration femur: spheres LMP, residual 0.71 / 0.86 / 0.31 mm
registration tibia: spheres LMP, residual 0.46 / 0.20 / 0.27 mm
joint angles from the registered bones vs the lab's own 'Knee JCS' channels: largest difference flexion 0.04°, valgus 0.03°, rotation 0.05° (same signs: + = flexion / valgus / internal rotation)
MRI pose (no motion): deepest medial -0.15 mm, lateral +0.09 mm (− = overlap)
loading vs unloading half: up to 2.4° and 1.4 mm apart (rows = their mean); robot end = 89.0° bone flexion; 90° row = end pose + 1.4° more of the last turn
flexion facet centre med: circle radius 21.5 mm (fit rms 0.23 mm) at x +23.3, 21.2 mm above J
flexion facet centre lat: circle radius 19.7 mm (fit rms 0.35 mm) at x -18.1, 22.2 mm above J
robot "Valgus Angle" channel vs valgus from the bones over the run: r = +0.90 (+ = the channel is valgus)
0° row vs the MRI pose: flexion +1.7°, valgus -0.7°, tibial rotation +1.2°

| flexion | lift h (mm) | tilt a (°) | medial deepest (mm) | lateral deepest (mm) | before: medial / lateral |
|---|---|---|---|---|---|
| 0° | +1.78 | -0.65 | -0.10 | -0.10 | -0.93 / -1.72 |
| 5° | +1.57 | -0.74 | -0.11 | -0.11 | -0.97 / -1.68 |
| 10° | +2.23 | -0.68 | -0.15 | -0.10 | -1.26 / -2.06 |
| 15° | +2.09 | -0.76 | -0.10 | -0.10 | -1.19 / -2.03 |
| 20° | +2.07 | -0.84 | -0.11 | -0.11 | -1.26 / -2.05 |
| 25° | +2.52 | -1.00 | +0.03 | -0.10 | -1.38 / -2.30 |
| 30° | +2.96 | -1.00 | +0.08 | -0.10 | -1.37 / -2.36 |
| 35° | +3.06 | -1.00 | +0.06 | -0.10 | -1.38 / -2.33 |
| 40° | +3.40 | -1.00 | +0.09 | -0.11 | -1.42 / -2.40 |
| 45° | +3.85 | -0.82 | -0.09 | -0.10 | -1.44 / -2.41 |
| 50° | +3.50 | +0.31 | -0.09 | -0.10 | -1.39 / -2.36 |
| 55° | +3.72 | +0.51 | -0.11 | -0.10 | -1.43 / -2.33 |
| 60° | +3.76 | +0.72 | -0.08 | -0.10 | -1.43 / -2.33 |
| 65° | +4.00 | +1.00 | -0.11 | +0.05 | -1.37 / -2.38 |
| 70° | +4.02 | +0.67 | -0.11 | -0.09 | -1.40 / -2.39 |
| 75° | +4.37 | +0.25 | -0.12 | -0.10 | -1.37 / -2.40 |
| 80° | +4.03 | +0.28 | -0.10 | -0.09 | -1.36 / -2.39 |
| 85° | +3.86 | +0.60 | -0.10 | -0.10 | -1.39 / -2.41 |
| 90° | +3.91 | +0.48 | -0.09 | -0.09 | -1.38 / -2.40 |

Every 10° (app = right knee; relative to 0°: tibial rotation + = internal, valgus + = valgus; AP + = in front of J, mm; FFC = flexion facet centre; contact = contact centre; ligament = end centre to end centre):

| flexion | tibial rotation (°) | valgus (°) | medial FFC AP | lateral FFC AP | medial contact AP | lateral contact AP | ACL (mm) | PCL (mm) | MCL (mm) | LCL (mm) | worst overlap (mm) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 0° | +0.0 | +0.0 | -2.8 | +1.9 | +8.4 | +1.4 | 33.7 | 34.8 | 50.9 | 49.4 | 0.10 |
| 10° | +0.1 | -0.6 | -4.5 | +0.3 | +4.7 | +0.0 | 34.2 | 34.4 | 49.9 | 48.4 | 0.15 |
| 20° | +0.3 | -0.8 | -4.2 | +0.3 | +2.7 | -0.9 | 34.0 | 35.5 | 49.7 | 47.8 | 0.11 |
| 30° | -0.2 | -1.1 | -4.6 | +0.1 | -0.2 | -1.9 | 34.1 | 36.6 | 49.9 | 47.7 | 0.10 |
| 40° | -0.8 | -0.8 | -4.7 | +0.2 | -3.2 | -1.6 | 34.0 | 37.7 | 50.4 | 47.3 | 0.11 |
| 50° | -1.3 | +1.0 | -5.0 | -0.2 | -4.6 | -0.8 | 33.8 | 38.3 | 51.4 | 45.5 | 0.10 |
| 60° | -1.8 | +2.0 | -5.3 | -0.7 | -3.5 | -0.2 | 33.7 | 39.1 | 52.2 | 44.8 | 0.10 |
| 70° | -1.9 | +2.3 | -5.3 | -1.2 | -3.0 | -0.4 | 33.3 | 39.8 | 52.7 | 44.4 | 0.11 |
| 80° | -1.9 | +2.1 | -5.4 | -1.8 | -3.1 | -1.1 | 32.8 | 40.3 | 52.8 | 44.6 | 0.10 |
| 90° | -2.0 | +2.5 | -5.6 | -2.6 | -2.7 | -2.1 | 32.1 | 40.2 | 52.7 | 43.9 | 0.09 |

Laxity (robot test limits, relative to the passive path; anatomical, from DataSummary/Envelope/oks003_VV.svg):
| flexion | valgus (°) | varus (°) |
|---|---|---|
| 0° | 3.0 | 3.2 |
| 30° | 5.5 | 3.6 |
| 60° | 6.2 | 5.1 |
| 90° | 7.7 | 7.4 |

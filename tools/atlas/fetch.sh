#!/bin/bash
# Download the Open Knee(s) specimen oks003 surfaces (STL, mm, MRI frame) used by tools/parts/trueknee.mjs.
# oks003 = LEFT knee, female, 25 y (metadata.xml). Same files as the official model (Geometry/Connectivity.xml);
# medial meniscus EMK_04 is not on the server, so EMK_03 is used. PTL = patellar tendon (portal points only).
# Public SVN, no login. Licence: CC BY-SA 3.0 (see CREDITS.md). Files go to tools/atlas/oks003/ (not committed).
set -e
cd "$(dirname "$0")"
B=https://simtk.org/svn/openknee/oks/oks003/Geometry
mkdir -p oks003
for f in FMB_EMK_01 FMC_EMK_02 TBB_EMK_01 TBC-M_EMK_03 TBC-L_EMK_01 PTB_EMK_01 PTC_EMK_01 \
         MNS-M_EMK_03 MNS-L_EMK_03 ACL_EMK_03 PCL_EMK_02 PTL_EMK_02 MCL_EMK_01 LCL_EMK_02; do
  [ -s "oks003/$f.stl" ] || curl -sfL --retry 3 -o "oks003/$f.stl" "$B/oks003_MRC_${f}_LVTIT.stl"
  echo "$f $(stat -c %s oks003/$f.stl) bytes"
done
# Phase 2b: the MRI fiducial spheres (registration markers) of oks003, for tools/motion/oksmotion.py
mkdir -p oks003/markers
for f in FMR-L FMR-M FMR-P TBR-L TBR-M TBR-P; do
  [ -s "oks003/markers/$f.stl" ] || curl -sfL --retry 3 -o "oks003/markers/$f.stl" "$B/oks003_MRG_${f}_EMK.stl"
  echo "marker $f $(stat -c %s oks003/markers/$f.stl) bytes"
done

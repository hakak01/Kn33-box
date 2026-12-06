// Kn33-box knee loader: the TRUE knee (Open Knee(s) oks003, real size and shape) from models/knee
// (made by tools/parts/trueknee.mjs): manifest.json (frame, portal points, numbers), knee.glb (Draco, 12 parts, metres),
// knee_sdf.bin (signed distance fields: femur, tibia, patella, menisci). The files hold a RIGHT knee; a LEFT knee is drawn
// through a mirror (js/kneemath.js mirrorPlace). Knee frame: origin = joint centre, +x medial, +y up the tibia, +z front.
// Phase 2 knee positions (js/kneepose.js via js/kneeparts.js): setPose(F, P) moves the femur + femoral cartilage (F) and the
// patella + its cartilage (P); the tibia and menisci stay; the ACL, PCL (femur end) and patellar tendon (patella end) stretch.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { loadSDF } from './sdf.js';
import { toKnee, lineWeights, blendLine } from './kneemath.js';

const DIR = 'models/knee/';
const DRACO = 'https://cdn.jsdelivr.net/npm/three@0.176.0/examples/jsm/libs/draco/gltf/';
// colours (bone ivory, cartilage blue-white, menisci off-white, ligaments pink, tendon tan)
const COLOR = { femur: 0xe6d8b8, tibia: 0xe6d8b8, patella: 0xe6d8b8, femoral_cartilage: 0xc8dcec, tibial_cartilage_m: 0xc8dcec,
  tibial_cartilage_l: 0xc8dcec, patellar_cartilage: 0xc8dcec, meniscus_m: 0xf4efe2, meniscus_l: 0xf4efe2, acl: 0xe9a796, pcl: 0xe9a796,
  patellar_tendon: 0xd9c49e };

export class Knee {
  constructor() {
    this.group = new THREE.Group(); this.group.name = 'knee';
    this.group.matrixAutoUpdate = false;     // set from the box placement (may be a mirror: left knee)
    this.group.visible = false;
    this.man = null; this.sdf = null; this.parts = {};
    this.place = null;                       // placement used now ({ R, t, … } knee frame -> room) or null
    // phase 2: knee position. femMat / patMat = femur / patella as built -> posed (knee frame); Inv = their inverses
    this.posed = false;
    this.femMat = new THREE.Matrix4(); this.femInv = new THREE.Matrix4();
    this.patMat = new THREE.Matrix4(); this.patInv = new THREE.Matrix4();
    this.follow = {};                        // band key -> { base (as built), w (follow weights) }
  }

  /** Load manifest + meshes (then the SDF in the background). Returns the manifest. */
  async load(onStatus = () => {}) {
    this.man = await (await fetch(DIR + 'manifest.json', { cache: 'no-store' })).json();
    const loader = new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath(DRACO));
    const gltf = await loader.loadAsync(DIR + this.man.glb.file);
    gltf.scene.traverse(o => {
      if (!o.isMesh) return;
      o.geometry.computeVertexNormals();
      o.material = new THREE.MeshStandardMaterial({ color: COLOR[o.name] ?? 0xcccccc, roughness: 0.55, metalness: 0 });
      o.matrixAutoUpdate = false;            // the femur / patella get their pose matrix (phase 2); all start as built
      this.parts[o.name] = o;
    });
    this.group.add(gltf.scene);
    onStatus('Knee loaded. Loading its distance fields…');
    this.sdfPromise = loadSDF(DIR + this.man.sdf.file).then(s => { this.sdf = s; return s; }).catch(e => { console.warn('knee SDF', e); return null; });
    return this.man;
  }

  /** Tibia frame for js/boxmath.js kneePlacement (knee frame: J at 0, medial x, up y, front z). */
  tibia() { return this.man ? this.man.tibia : null; }
  /** Portal points (mm, knee frame) from the knee files. */
  portalsMM() { return this.man ? this.man.portalsMM : null; }

  /** Draw the knee at a placement (null = hide). look: 'solid' | 'see' (see-through) | 'off'. */
  apply(place, look) {
    this.place = place || null;
    this.group.visible = !!place && look !== 'off';
    if (!place) return;
    const R = place.R, t = place.t;
    this.group.matrix.set(R[0], R[1], R[2], t[0], R[3], R[4], R[5], t[1], R[6], R[7], R[8], t[2], 0, 0, 0, 1);
    this.group.matrixWorldNeedsUpdate = true;
    const see = look === 'see';
    if (see !== this._see) {
      this._see = see;
      for (const m of Object.values(this.parts)) { m.material.transparent = see; m.material.opacity = see ? 0.5 : 1; m.material.depthWrite = !see; m.material.needsUpdate = true; }
    }
  }

  /** Phase 2: put the femur (F) and patella (P) in a position: column-major 4×4 arrays (knee frame, as built -> posed),
   *  or null = the MRI pose. The ACL / PCL follow the femur at their femoral end, the patellar tendon the patella at its
   *  upper end (straight blend along each band; needs the SDF to know which end is which). */
  setPose(F, P) {
    this.posed = !!F;
    if (F) this.femMat.fromArray(F); else this.femMat.identity();
    if (P) this.patMat.fromArray(P); else this.patMat.identity();
    this.femInv.copy(this.femMat).invert(); this.patInv.copy(this.patMat).invert();
    for (const [k, M] of [['femur', this.femMat], ['femoral_cartilage', this.femMat], ['patella', this.patMat], ['patellar_cartilage', this.patMat]]) {
      const m = this.parts[k]; if (m) { m.matrix.copy(M); m.matrixWorldNeedsUpdate = true; }
    }
    const B = this.sdf && this.sdf.fields;
    for (const [k, other, M] of [['acl', 'femur', F], ['pcl', 'femur', F], ['patellar_tendon', 'patella', P]]) {
      const m = this.parts[k]; if (!m || !B) continue;
      const pos = m.geometry.attributes.position;
      let f = this.follow[k];
      if (!f) { if (!M) continue; const base = pos.array.slice(); f = this.follow[k] = { base, w: lineWeights(base, p => B.tibia.dist(...p) - B[other].dist(...p)) }; }
      blendLine(f.base, f.w, M, pos.array);
      pos.needsUpdate = true;
      m.geometry.computeVertexNormals(); m.geometry.computeBoundingSphere();
    }
  }

  /** Knee-frame point q -> the femur's / patella's own (as built) frame, for their SDF fields. */
  femPoint(q) { return new THREE.Vector3(...q).applyMatrix4(this.femInv).toArray(); }
  patPoint(q) { return new THREE.Vector3(...q).applyMatrix4(this.patInv).toArray(); }

  /** Signed distance (m) from a room point to the nearest bone / cartilage (femur, tibia, patella), or null if not ready. */
  hardDist(p) {
    if (!this.sdf || !this.place) return null;
    const q = toKnee(this.place, p), F = this.sdf.fields;
    return Math.min(F.femur.dist(...this.femPoint(q)), F.tibia.dist(...q), F.patella.dist(...this.patPoint(q)));
  }
  /** Signed distance (m) from a room point to the menisci, or null. */
  menDist(p) {
    if (!this.sdf || !this.place) return null;
    return this.sdf.fields.menisci.dist(...toKnee(this.place, p));
  }
}

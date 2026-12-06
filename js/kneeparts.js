// Kn33-box adapter: THIS knee (js/knee.js) with the "parts" interface that the scope (js/scope.js), contact (js/contact.js)
// and knee positions (js/kneepose.js), copied from Kn33-arthos, expect from its js/parts.js. Nothing is re-shaped:
// - group: a scope-only copy of every knee part (same triangles, wet tissue look from js/optics.js, SCOPE_LAYER),
//   following the femur / patella when the knee moves (setPose).
// - sdf.fields: femur, tibia, patella, menisci (knee_sdf.bin) + 'bones' (femur and tibia as built, for the stop rule);
//   boneFields() = the same fields (the femur's is read through femInv once the knee is posed).
// - cartilageDist(p): distance to the nearest cartilage surface (BVH, three-mesh-bvh): is a contact on cartilage or bone?
// - atlasMeshes / atlas.menisci: the inputs js/kneepose.js reads (femoral cartilage normals that pick the posterior
//   condyles: js/posefit.js pickNormals); tibia frame = the knee frame (manifest).
// - soft: no soft tissue yet (phase 3): a stub that does nothing.
// Code in metres, knee frame (= the "scan frame" of the copied files).
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { settings } from './settings.js';
import { scopeLook, wetMaterial, mainAxis, applyLook, vesselTexture } from './optics.js';
import { SCOPE_LAYER } from './scope.js';
import { vertexNormals, pickNormals } from './posefit.js';

const KIND = { femur: 'bone', tibia: 'bone', patella: 'bone', femoral_cartilage: 'cartilage', tibial_cartilage_m: 'cartilage',
  tibial_cartilage_l: 'cartilage', patellar_cartilage: 'cartilage', meniscus_m: 'meniscus', meniscus_l: 'meniscus',
  acl: 'ligament', pcl: 'ligament', mcl: 'ligament', lcl: 'ligament', patellar_tendon: 'ligament' };
const CART = ['femoral_cartilage', 'tibial_cartilage_m', 'tibial_cartilage_l', 'patellar_cartilage'];
const v = new THREE.Vector3(), hit = {};

export class KneeParts {
  constructor(knee) {
    this.knee = knee;
    this.group = new THREE.Group(); this.group.name = 'scope knee';
    this.copies = {};              // part key -> scope-only mesh
    this.atlasMeshes = {};         // js/kneepose.js inputs (plain arrays)
    this.atlas = null;
    this.bvh = {};                 // cartilage key -> MeshBVH
    this.soft = { meshes: {}, cavity: null, loaded: false, update() {}, tissueAt() { return null; }, setLook() {} };
    this._sdf = null;
  }

  /** Make the scope copy (after knee.load). */
  build() {
    const K = this.knee, tib = K.man.tibia;
    vesselTexture();
    for (const [key, src] of Object.entries(K.parts)) {
      const kind = KIND[key] || 'bone', geo = src.geometry;
      let mat;
      if (kind === 'meniscus') {
        const c = new THREE.Box3().setFromBufferAttribute(geo.attributes.position).getCenter(new THREE.Vector3());
        mat = scopeLook(wetMaterial('meniscus'), 'meniscus', { uMenC: { value: c }, uMenU: { value: new THREE.Vector3(...tib.u).normalize() } });
      } else if (kind === 'ligament') {
        const { c, ax } = mainAxis(geo), lig = { uLigC: { value: c }, uLigAx: { value: ax } };
        mat = scopeLook(wetMaterial('ligament'), 'ligament', lig);
        mat.userData.lig = lig;   // the fibre axis follows the band when the knee moves
      } else mat = scopeLook(wetMaterial(kind), kind);
      const m = new THREE.Mesh(geo, mat);   // same geometry as the room knee (a band stretched there is stretched here)
      m.matrixAutoUpdate = false; m.matrix.copy(src.matrix);
      m.layers.set(SCOPE_LAYER);
      m.name = 'scope ' + key;
      this.copies[key] = m;
      this.group.add(m);
      if (CART.includes(key)) this.bvh[key] = new MeshBVH(geo, { indirect: true });   // indirect: the drawn triangles are not reordered
    }
    // js/kneepose.js inputs: positions as built; femoral cartilage normals that mark the posterior condyles
    const P = k => ({ geometry: { attributes: { position: { array: K.parts[k].geometry.attributes.position.array } } } });
    for (const k of ['femur', 'tibia', 'patella', 'patellar_cartilage']) this.atlasMeshes[k] = P(k);
    const fc = K.parts.femoral_cartilage.geometry, V = fc.attributes.position.array;
    this.atlasMeshes.femoral_cartilage = { geometry: { attributes: { position: { array: V },
      normal: { array: pickNormals(V, vertexNormals(V, fc.index.array), tib) } } } };
    this.atlas = { menisci: { medial_meniscus: { frame: { c: tib.J, e2: tib.e2, u: tib.u, e1: tib.e1 } }, lateral_meniscus: { frame: { c: tib.J } } } };
    this.setWet(settings.optics.wet);
  }

  // ---------- what the copied files ask ----------
  atlasOn() { return true; }
  /** SDF with a 'bones' field (femur + tibia as built), or null before knee_sdf.bin is loaded. */
  get sdf() {
    const S = this.knee.sdf;
    if (!S) return null;
    if (!this._sdf) {
      const F = S.fields;
      this._sdf = { fields: { ...F, bones: { dist: (x, y, z) => Math.min(F.femur.dist(x, y, z), F.tibia.dist(x, y, z)) } } };
    }
    return this._sdf;
  }
  get boneSdf() { return this.knee.sdf; }
  boneFields() { return this.knee.sdf.fields; }
  get posed() { return this.knee.posed; }
  get femInv() { return this.knee.femInv; }
  get patInv() { return this.knee.patInv; }
  patSlider() { return new THREE.Matrix4(); }   // no patella sliders here: the true patella
  menDist(x, y, z) { return this.knee.menField(x, y, z); }   // the menisci as slid (js/knee.js)

  /** Distance (m) from knee-frame point p to the nearest cartilage surface (the femoral / patellar ones as posed). */
  cartilageDist(p) {
    let best = Infinity;
    for (const [key, bvh] of Object.entries(this.bvh)) {
      v.fromArray(p);
      if (key === 'femoral_cartilage') v.applyMatrix4(this.knee.femInv);
      else if (key === 'patellar_cartilage') v.applyMatrix4(this.knee.patInv);
      const h = bvh.closestPointToPoint(v, hit, 0, best);
      if (h && h.distance < best) best = h.distance;
    }
    return best;
  }

  /** Knee position (js/kneepose.js): femur F, patella P (column-major 4×4, or null = MRI pose). The room knee moves
   *  (js/knee.js setPose) and the scope copy takes the same matrices; the ligament fibre axes follow their bands. */
  setPose(F, P, pivot, settle = true) {
    this.knee.setPose(F, P, settle);
    for (const [key, m] of Object.entries(this.copies)) {
      m.matrix.copy(this.knee.parts[key].matrix); m.matrixWorldNeedsUpdate = true;
      const lig = m.material.userData.lig;
      if (lig) { const { c, ax } = mainAxis(m.geometry); lig.uLigC.value.copy(c); lig.uLigAx.value.copy(ax); }
    }
  }

  /** Wet look on/off + the tuned look (settings.look). */
  setWet(on) { applyLook(Object.values(this.copies).map(m => m.material), settings.look, on); }
}

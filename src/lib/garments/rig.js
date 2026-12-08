// Auto-rig for a floating ("ghost mannequin") shirt.
//
// Builds the same kind of skeleton the Lacoste polo ships with: a root bone,
// a bone chain down each sleeve and a ring of short chains around the hem.
// Every vertex gets bone weights computed from its position, so the rig works
// on any reasonably posed shirt without hand-painting weights in a DCC tool.
import * as THREE from 'three';

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/**
 * Measure sleeves/hem from the body mesh (positions in shirt space).
 * `extras`: positions of the other parts (cuff ribbing etc.). If a sleeve has a separate
 * cuff band, the sleeve is centred on it, since the band is the real end of the sleeve.
 */
export function measureShirt(positions, extras = []) {
  const n = positions.length / 3;
  let ymin = Infinity, ymax = -Infinity, xmax = 0;
  for (let i = 0; i < n; i++) {
    const x = positions[i * 3], y = positions[i * 3 + 1];
    ymin = Math.min(ymin, y); ymax = Math.max(ymax, y); xmax = Math.max(xmax, Math.abs(x));
  }
  const H = ymax - ymin;

  // Torso half-width: widest |x| in the lower half (below the armpits).
  let torsoX = 0, torsoZf = 0, torsoZb = 0;
  for (let i = 0; i < n; i++) {
    const x = positions[i * 3], y = positions[i * 3 + 1], z = positions[i * 3 + 2];
    if (y < ymin + H * 0.55) { torsoX = Math.max(torsoX, Math.abs(x)); torsoZf = Math.max(torsoZf, z); torsoZb = Math.min(torsoZb, z); }
  }

  // Chest half-width just below the armpits (narrower than the flared hem).
  let chestX = 0;
  for (let i = 0; i < n; i++) {
    const y = positions[i * 3 + 1];
    if (y > ymin + H * 0.5 && y < ymin + H * 0.6) chestX = Math.max(chestX, Math.abs(positions[i * 3]));
  }

  const sleeve = (sign) => {
    const P = (i) => new THREE.Vector3(positions[i * 3] * sign, positions[i * 3 + 1], positions[i * 3 + 2]);
    // Armpit: the lowest point of fabric sticking out past the chest, i.e. the sleeve underside.
    let armpitY = Infinity;
    for (let i = 0; i < n; i++) {
      const p = P(i);
      if (p.x > chestX + 0.01 && p.y > ymin + H * 0.5) armpitY = Math.min(armpitY, p.y);
    }
    // Cuff: outermost band. Armhole: ring of fabric where the sleeve leaves the body (top AND underside).
    const cuff = new THREE.Vector3(), root = new THREE.Vector3();
    let nc = 0, nr = 0;
    for (let i = 0; i < n; i++) {
      const p = P(i);
      if (p.x > xmax - 0.03) { cuff.add(p); nc++; }
      if (p.x > chestX && p.x < chestX + 0.03 && p.y > armpitY - 0.005) { root.add(p); nr++; }
    }
    cuff.divideScalar(nc); root.divideScalar(nr);
    // Cuff band (separate part) on this side: the ring of ribbing round the sleeve opening.
    // The outermost body fabric alone is only the top of the (slanted) opening, so its centre
    // sits too high and the bottom of the band ends up outside the sleeve, glued to the torso.
    const band = [];
    for (const arr of extras) {
      for (let i = 0; i < arr.length; i += 3) {
        const x = arr[i] * sign, y = arr[i + 1];
        if (x > chestX + 0.03 && y > ymin + H * 0.45) band.push(new THREE.Vector3(x, y, arr[i + 2]));
      }
    }
    let bandHalf = 0;
    if (band.length > 50) {
      cuff.set(0, 0, 0); for (const p of band) cuff.add(p); cuff.divideScalar(band.length);
    }
    const dir = cuff.clone().sub(root).normalize();
    if (band.length > 50) for (const p of band) bandHalf = Math.max(bandHalf, p.clone().sub(cuff).dot(dir));
    // Pivot a little inside the torso so the whole sleeve, including its seam, can swing.
    const joint = root.clone().addScaledVector(dir, -0.03);
    const length = cuff.distanceTo(joint) + bandHalf; // to the outer edge of the band
    // Radius at the armhole and at the cuff; the sleeve region tapers between them.
    const perpOf = (p) => { const d = p.clone().sub(joint); const t = d.dot(dir); return d.addScaledVector(dir, -t).length(); };
    let r = 0, rootR = 0;
    for (let i = 0; i < n; i++) {
      const p = P(i);
      if (!band.length && p.x > xmax - 0.03) r = Math.max(r, perpOf(p));
      if (p.x > chestX && p.x < chestX + 0.03 && p.y > armpitY - 0.005) rootR = Math.max(rootR, perpOf(p));
    }
    for (const p of band) r = Math.max(r, perpOf(p));
    joint.x *= sign; cuff.x *= sign; dir.x *= sign;
    return { joint, cuff, dir, length, radius: r, rootRadius: rootR, armpitY };
  };

  return {
    ymin, ymax, H, torsoX, chestX, torsoZf, torsoZb,
    left: sleeve(-1), right: sleeve(1),
    hemTop: ymin + H * 0.42, // where hem chains start swinging
  };
}

/**
 * Build bones + weights.
 * opts: sleeveBones (per sleeve), hemChains (around), hemBones (per chain)
 */
export function buildRig(m, opts = {}) {
  const sleeveBones = opts.sleeveBones ?? 5;
  const hemChains = opts.hemChains ?? 8;
  const hemBones = opts.hemBones ?? 3;

  const root = new THREE.Bone(); root.name = 'Root';
  // Waist: the lower body hangs from it and can twist behind the chest when the shirt turns.
  const waist = new THREE.Bone(); waist.name = 'Waist';
  const chestY = m.chestY ?? m.ymin + m.H * 0.62;
  const bellyY = (chestY + m.hemTop) / 2;
  // Spine of twisting bands: Root (chest, carries the sleeves) -> Belly -> Waist -> hem,
  // plus a Collar band on top. Each lags a little behind the one it hangs from.
  const belly = new THREE.Bone(); belly.name = 'Belly';
  belly.position.set(0, bellyY, 0);
  root.add(belly);
  const waistPos = new THREE.Vector3(0, m.hemTop, 0);
  waist.position.copy(waistPos).sub(belly.position);
  belly.add(waist);
  const collar = new THREE.Bone(); collar.name = 'Collar';
  const collarY = m.ymax - 0.03;
  collar.position.set(0, collarY, 0);
  root.add(collar);
  const bones = [root, waist, belly, collar]; // indices 0..3 are used by the weights below
  const chains = []; // { kind, bones: [Bone], tailOffset: Vector3 (last bone tail, local) }

  // --- Sleeves --------------------------------------------------------------
  const sleeves = {};
  for (const side of ['left', 'right']) {
    const s = m[side];
    const seg = s.length / sleeveBones;
    let parent = root, prevPos = new THREE.Vector3();
    const chain = { kind: 'sleeve', side, bones: [] };
    for (let i = 0; i < sleeveBones; i++) {
      const b = new THREE.Bone(); b.name = `${side === 'left' ? 'L' : 'R'}${i + 1}`;
      const world = s.joint.clone().addScaledVector(s.dir, seg * i);
      b.position.copy(world).sub(prevPos);
      parent.add(b); bones.push(b); chain.bones.push(b);
      parent = b; prevPos = world;
    }
    chain.tail = s.dir.clone().multiplyScalar(seg);
    chains.push(chain);
    sleeves[side] = { ...s, seg, firstIndex: bones.indexOf(chain.bones[0]) };
  }

  // --- Hem ring ---------------------------------------------------------------
  // Chains hang from hemTop down to the hem, spread evenly around the torso.
  const hem = [];
  const a = m.torsoX, zf = m.torsoZf, zb = -m.torsoZb;
  const hemLen = m.hemTop - m.ymin;
  for (let k = 0; k < hemChains; k++) {
    const ang = (k / hemChains) * Math.PI * 2; // 0 = front (+z), increasing toward +x
    const sx = Math.sin(ang), cz = Math.cos(ang);
    const rz = cz >= 0 ? zf : zb;
    const surf = new THREE.Vector3(sx * a, m.hemTop, cz * rz).multiplyScalar(1);
    surf.y = m.hemTop;
    const seg = hemLen / hemBones;
    let parent = waist, prevPos = waistPos.clone();
    const chain = { kind: 'hem', angle: ang, bones: [] };
    for (let i = 0; i < hemBones; i++) {
      const b = new THREE.Bone(); b.name = `H${k}_${i + 1}`;
      const world = new THREE.Vector3(surf.x * 0.85, m.hemTop - seg * i, surf.z * 0.85);
      b.position.copy(world).sub(prevPos);
      parent.add(b); bones.push(b); chain.bones.push(b);
      parent = b; prevPos = world;
    }
    chain.tail = new THREE.Vector3(0, -seg, 0);
    chains.push(chain);
    hem.push({ angle: ang, firstIndex: bones.indexOf(chain.bones[0]), seg });
  }

  const skeleton = new THREE.Skeleton(bones);
  // Collar region: the neck band and the fabric right around it.
  const collarLow = m.ymax - 0.13, collarHigh = m.ymax - 0.04;
  const neckX = 0.085;

  // --- Weights ----------------------------------------------------------------
  const tmp = new THREE.Vector3(), d = new THREE.Vector3();
  function weightsFor(x, y, z) {
    const w = new Map();
    const add = (bi, v) => { if (v > 1e-4) w.set(bi, (w.get(bi) || 0) + v); };

    // Sleeve influence
    let sleeveTotal = 0;
    for (const side of ['left', 'right']) {
      const s = sleeves[side];
      if (Math.sign(x) !== (side === 'left' ? -1 : 1)) continue;
      d.set(x, y, z).sub(s.joint);
      const t = d.dot(s.dir);
      const perp = tmp.copy(d).addScaledVector(s.dir, -t).length();
      // How strongly this vertex belongs to the sleeve.
      // Full sleeve weight from just past the shoulder pivot, all the way round
      // (top seam AND underside), tapering with the sleeve from armhole to cuff.
      const along = smooth(-0.025, 0.015, t);
      const allowed = s.rootRadius + (s.radius - s.rootRadius) * Math.min(1, Math.max(0, t / s.length));
      const radial = 1 - smooth(allowed * 1.15, allowed * 1.5, perp);
      // The sleeve tube starts inside the body, so it also reaches the torso's side seam
      // below the armpit. That fabric belongs to the body: if the sleeve pulls it, it gets
      // dragged out into a point whenever the sleeve trails. Fade it out of the sleeve there.
      const torsoSide = smooth(m.chestX + 0.015, m.chestX - 0.005, Math.abs(x)) * smooth(s.armpitY + 0.01, s.armpitY - 0.01, y);
      const inSleeve = along * radial * (1 - torsoSide);
      if (inSleeve <= 0) continue;
      sleeveTotal = inSleeve;
      // Spread over the chain by position along the sleeve.
      const f = Math.min(sleeveBones - 1, Math.max(0, t / s.seg - 0.5));
      const i0 = Math.floor(f), frac = f - i0;
      const i1 = Math.min(sleeveBones - 1, i0 + 1);
      add(s.firstIndex + i0, inSleeve * (1 - frac));
      add(s.firstIndex + i1, inSleeve * frac);
    }

    // Hem influence (only below hemTop, and not on sleeve fabric)
    let hemTotal = 0;
    const v = (m.hemTop - y) / hemLen; // 0 at hemTop, 1 at hem
    if (v > 0) {
      const hemW = smooth(0.0, 0.35, v) * (1 - sleeveTotal);
      // Angular interpolation between the two nearest chains.
      let ang = Math.atan2(x, z); if (ang < 0) ang += Math.PI * 2;
      const fa = ang / (Math.PI * 2) * hemChains;
      const k0 = Math.floor(fa) % hemChains, k1 = (k0 + 1) % hemChains, fr = fa - Math.floor(fa);
      const fb = Math.min(hemBones - 1, Math.max(0, v * hemBones - 0.5));
      const b0 = Math.floor(fb), bf = fb - b0, b1 = Math.min(hemBones - 1, b0 + 1);
      for (const [k, kw] of [[k0, 1 - fr], [k1, fr]]) {
        const base = hem[k].firstIndex;
        add(base + b0, hemW * kw * (1 - bf));
        add(base + b1, hemW * kw * bf);
      }
      hemTotal = hemW;
    }

    // Remaining torso: collar on top, chest on Root, then Belly, then Waist going down.
    let rest = Math.max(0, 1 - sleeveTotal - hemTotal);
    const collarW = rest * smooth(collarLow, collarHigh, y) * (1 - smooth(neckX, neckX + 0.06, Math.abs(x)));
    add(3, collarW); rest -= collarW;
    if (y >= chestY) add(0, rest);
    else if (y >= bellyY) { const f = smooth(chestY, bellyY, y); add(0, rest * (1 - f)); add(2, rest * f); }
    else { const f = smooth(bellyY, m.hemTop, y); add(2, rest * (1 - f)); add(1, rest * f); }

    // Keep the 4 strongest, normalize.
    const top = [...w.entries()].sort((p, q) => q[1] - p[1]).slice(0, 4);
    const sum = top.reduce((s, e) => s + e[1], 0) || 1;
    while (top.length < 4) top.push([0, 0]);
    return top.map(([i, wt]) => [i, wt / sum]);
  }

  function skinGeometry(geometry) {
    const pos = geometry.attributes.position;
    const n = pos.count;
    const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const ws = weightsFor(pos.getX(i), pos.getY(i), pos.getZ(i));
      for (let j = 0; j < 4; j++) { si[i * 4 + j] = ws[j][0]; sw[i * 4 + j] = ws[j][1]; }
    }
    geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
    geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  }

  return { root, waist, belly, collar, bones, skeleton, chains, skinGeometry, sleeves, hem };
}

// Crop top, made from the polo in code (no modelling tool needed).
//
// The polo is cut cleanly across at `cutY`, the body is gathered in toward the bottom so
// it blouses over a waistband, and a new ribbed waistband is built from scratch below it:
// a short knit tube, narrower than the body, with a rolled bottom edge. The top of the
// band curls up under the body's edge, so the join reads as fabric tucked into elastic.
import * as THREE from 'three';

export const CROP = {
  cutY: -0.02,    // where the body ends (m, model space; armpits are at ~0.10)
  // Waistband
  bandH: 0.042,   // height of the band below the body's edge
  bandIn: 0.9,    // band width relative to the body at the cut (elastic pulls it in)
  bandTaper: 0.015, // a little narrower at the bottom edge
  overhang: 0.007,  // how far the body's edge sits outside the band (the blouson lip)
  billow: 0.004,  // the drape from the bust to the band bows out this much (soft, not taut)
  thick: 0.0025,  // half the band's thickness (radius of the rolled bottom edge)
  ribs: 120,      // knit ribs around the band
  ribDepth: 0.0007,
  // Motion: how far up from the cut the fabric hangs from the swinging hem, and where the
  // twisting middle band ends (like the polo, just scaled to the shorter body).
  hemRise: 0.10,
  chestRise: 0.12,
  // Bust: two soft mounds pushed out of the front of the chest. The fabric drapes down
  // from the fullest point instead of tucking back in, like a real top would.
  bust: 0.032,   // how far forward at the fullest point (m); 0 = flat
  bustX: 0.07,   // half the distance between the two fullest points
  bustY: 0.078,  // height of the fullest point (armpits are at ~0.10)
  bustW: 0.056,  // width of each mound
  bustUp: 0.05,  // how quickly it fades going up toward the collar
  bustDown: 0.05,// ...and going down (below the fullest point the fabric hangs, see drape)
};

/** Forward offset of the bust at (x, y), before masking to the front of the shirt. */
function bustAt(o, x, y) {
  const dy = y - o.bustY, sy = dy > 0 ? o.bustUp : o.bustDown;
  const vert = Math.exp(-(dy * dy) / (2 * sy * sy));
  const side = (cx) => Math.exp(-((x - cx) ** 2) / (2 * o.bustW * o.bustW)) * vert;
  const gl = side(-o.bustX), gr = side(o.bustX);
  return o.bust * (1 - (1 - gl) * (1 - gr)); // soft union: a gentle dip between the two
}
const front = (z) => { const t = Math.min(1, Math.max(0, (z - 0.02) / 0.06)); return t * t * (3 - 2 * t); };
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/**
 * Cross-section of the body at height y: radius around (0, zc) as a smooth function of the
 * angle (0 = front, increasing toward +x). Uses the outermost fabric in each direction.
 */
function section(pos, y0, half = 0.008, maxX = Infinity, zc0 = null) {
  let zmin = Infinity, zmax = -Infinity;
  for (let i = 0; i < pos.length; i += 3) {
    if (Math.abs(pos[i + 1] - y0) < half && Math.abs(pos[i]) < maxX) { zmin = Math.min(zmin, pos[i + 2]); zmax = Math.max(zmax, pos[i + 2]); }
  }
  const zc = zc0 ?? (zmin + zmax) / 2;
  const N = 180, r = new Float32Array(N);
  for (let i = 0; i < pos.length; i += 3) {
    if (Math.abs(pos[i + 1] - y0) >= half || Math.abs(pos[i]) >= maxX) continue;
    const x = pos[i], z = pos[i + 2] - zc;
    let a = Math.atan2(x, z); if (a < 0) a += Math.PI * 2;
    const b = Math.floor(a / (Math.PI * 2) * N) % N;
    r[b] = Math.max(r[b], Math.hypot(x, z));
  }
  // Fill empty bins from their neighbours, then smooth away wrinkles.
  const filled = [...r.keys()].filter((b) => r[b] > 0);
  for (let b = 0; b < N; b++) {
    if (r[b] > 0) continue;
    let p = filled[filled.length - 1], q = filled[0];
    for (const f of filled) { if (f < b) p = f; else { q = f; break; } }
    const span = (q - p + N) % N || N, t = ((b - p + N) % N) / span;
    r[b] = r[p] * (1 - t) + r[q] * t;
  }
  let s = r;
  for (let pass = 0; pass < 3; pass++) {
    const n = new Float32Array(N);
    for (let b = 0; b < N; b++) { let sum = 0; for (let k = -4; k <= 4; k++) sum += s[(b + k + N) % N]; n[b] = sum / 9; }
    s = n;
  }
  const at = (a) => {
    const f = ((a / (Math.PI * 2)) * N % N + N) % N, i0 = Math.floor(f), t = f - i0;
    return s[i0] * (1 - t) + s[(i0 + 1) % N] * t;
  };
  return { zc, at };
}

/**
 * Convex outline of a cross-section: fabric stretched across the bust bridges the gap
 * between the two mounds instead of dipping into it. Same angle convention as section().
 */
function convex(sec) {
  const N = 360, pts = [];
  for (let k = 0; k < N; k++) { const a = (k / N) * Math.PI * 2, r = sec.at(a); pts.push([r * Math.sin(a), r * Math.cos(a)]); }
  pts.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower = [], upper = [];
  for (const p of pts) { while (lower.length > 1 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop(); lower.push(p); }
  for (const p of [...pts].reverse()) { while (upper.length > 1 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop(); upper.push(p); }
  const hull = lower.slice(0, -1).concat(upper.slice(0, -1));
  // Radius of the outline along each direction (ray from the centre to the hull).
  const M = 720, r = new Float32Array(M);
  for (let k = 0; k < M; k++) {
    const a = (k / M) * Math.PI * 2, dx = Math.sin(a), dz = Math.cos(a);
    let best = 0;
    for (let e = 0; e < hull.length; e++) {
      const [px, pz] = hull[e], [qx, qz] = hull[(e + 1) % hull.length];
      const ex = qx - px, ez = qz - pz, den = dx * ez - dz * ex;
      if (Math.abs(den) < 1e-12) continue;
      const t = (px * ez - pz * ex) / den, u = (px * dz - pz * dx) / den;
      if (t > 0 && u >= -1e-6 && u <= 1 + 1e-6) best = Math.max(best, t);
    }
    r[k] = best;
  }
  return { zc: sec.zc, at: (a) => { const f = ((a / (Math.PI * 2)) * M % M + M) % M, i0 = Math.floor(f), t = f - i0; return r[i0] * (1 - t) + r[(i0 + 1) % M] * t; } };
}

/** The new waistband: one closed tube (lip under the body, outer face, rolled edge, inner face). */
function makeBand(o, sec, withColor) {
  const N = 360;
  const lipD = 0.006; // how far the lip drops while curling in from the body's edge to the band
  // Profile rows: [kind, u] -> radius/height for a given angle.
  const rows = [];
  for (let i = 0; i <= 6; i++) rows.push(['lip', i / 6]);
  for (let i = 1; i <= 12; i++) rows.push(['outer', i / 12]);
  for (let i = 1; i <= 8; i++) rows.push(['roll', i / 8]);
  for (let i = 1; i <= 8; i++) rows.push(['inner', i / 8]);
  const R = rows.length;
  const pos = new Float32Array(N * R * 3), col = new Float32Array(N * R * 3);
  const yTop = o.cutY - lipD, yBot = o.cutY - o.bandH;
  for (let j = 0; j < N; j++) {
    const a = (j / N) * Math.PI * 2;
    const B = sec.at(a) * o.bandIn, E = B + o.overhang, Bb = B * (1 - o.bandTaper);
    const rib = o.ribDepth * Math.cos(a * o.ribs);
    rows.forEach(([kind, u], i) => {
      let r, y, ao, rw;
      if (kind === 'lip') { // body's edge curling under, in to the band
        const q = u * Math.PI / 2;
        r = E + (B - E) * (1 - Math.cos(q)); y = o.cutY - lipD * Math.sin(q); ao = 0.5 + 0.2 * u; rw = 0;
      } else if (kind === 'outer') {
        r = B + (Bb - B) * u; y = yTop + (yBot + o.thick - yTop) * u; ao = 0.7 + 0.3 * smooth(0, 0.3, u); rw = smooth(0, 0.25, u);
      } else if (kind === 'roll') { // half circle round the bottom edge
        const q = u * Math.PI;
        r = Bb - o.thick + o.thick * Math.cos(q); y = yBot + o.thick - o.thick * Math.sin(q); ao = 1 - 0.15 * u; rw = 1;
      } else { // inner face, up inside the shirt
        r = Bb - 2 * o.thick + (B - Bb) * u; y = yBot + o.thick + (o.cutY + 0.01 - yBot - o.thick) * u; ao = 0.8 - 0.2 * u; rw = 1 - u * 0.5;
      }
      r += rib * rw;
      const k = (j * R + i) * 3;
      pos[k] = r * Math.sin(a); pos[k + 1] = y; pos[k + 2] = sec.zc + r * Math.cos(a);
      col[k] = col[k + 1] = col[k + 2] = ao;
    });
  }
  const idx = [];
  for (let j = 0; j < N; j++) {
    const j2 = (j + 1) % N;
    for (let i = 0; i < R - 1; i++) {
      const a = j * R + i, b = j2 * R + i, c = j2 * R + i + 1, d = j * R + i + 1;
      idx.push(a, d, b, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  if (withColor) g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // Make sure the outer face points outward (flip the winding if it doesn't).
  const n = g.attributes.normal, probe = 10; // a row on the outer face, at angle 0 (front)
  if (n.getZ(probe) < 0) {
    const ix = g.index.array;
    for (let t = 0; t < ix.length; t += 3) { const s = ix[t + 1]; ix[t + 1] = ix[t + 2]; ix[t + 2] = s; }
    g.computeVertexNormals();
  }
  return g;
}

/**
 * Make crop-top geometries from the polo parts.
 * @param {Record<string, {geo: THREE.BufferGeometry, mat}>} geoms polo parts (float, shirt space)
 * @param {object} m measureShirt() of the polo
 * @returns {{ geoms, measure }} new geometries and a matching measure for the rig
 */
export function makeCropTop(geoms, m, opts = {}) {
  const o = { ...CROP, ...opts };
  const bodyPos = geoms.body.geo.attributes.position.array;
  const sec = section(bodyPos, o.cutY);
  const edgeR = (a) => sec.at(a) * o.bandIn + o.overhang;
  // Drape: below the bust the fabric no longer follows the body. It hangs from the fullest
  // line (the bust's height, all the way round) to the body's edge at the band, like a skirt
  // of fabric held at both ends. Anything sticking out past that line is pulled onto it.
  const withBust = new Float32Array(bodyPos);
  for (let i = 0; i < withBust.length; i += 3) {
    if (o.bust > 0 && withBust[i + 2] > 0.02) withBust[i + 2] += bustAt(o, withBust[i], withBust[i + 1]) * front(withBust[i + 2]);
  }
  // Outline at the bust line, bridged across the two mounds.
  const top = convex(section(withBust, o.bustY, 0.008, m.chestX + 0.005, sec.zc));
  // In front, across the bust, the fabric hangs from it exactly (taut, no hollow underneath).
  // Elsewhere it only gets pulled in where it sticks out past the drape line.
  const span = (x, z) => front(z) * Math.exp(-((Math.max(0, Math.abs(x) - o.bustX)) ** 2) / (2 * o.bustW * o.bustW));
  const dropH = o.bustY - o.cutY;
  // Smooth chest: the body's cross-section every centimetre around the bust. Over the bust
  // the fabric is stretched, so its wrinkles flatten onto this smooth surface.
  const sY0 = o.cutY, sY1 = o.bustY + 3 * o.bustUp, sStep = 0.01;
  const secs = [];
  for (let yy = sY0; yy <= sY1 + 1e-6; yy += sStep) secs.push(section(bodyPos, yy, 0.006, m.chestX + 0.005, sec.zc));
  const smoothR = (y, a) => {
    const f = Math.min(secs.length - 1, Math.max(0, (y - sY0) / sStep)), i0 = Math.floor(f), i1 = Math.min(secs.length - 1, i0 + 1), t = f - i0;
    return secs[i0].at(a) * (1 - t) + secs[i1].at(a) * t;
  };
  const softK = 0.004; // how softly fabric is pulled onto the drape line (m)
  const newYmin = o.cutY - o.bandH;
  // Re-centre vertically so the shorter garment sits in the middle of the frame.
  const shift = (m.ymax + newYmin) / 2;

  const out = {};
  const v = new THREE.Vector3();
  for (const [name, { geo, mat }] of Object.entries(geoms)) {
    const g = geo.clone();
    const p = g.attributes.position, n = g.attributes.normal;
    // Cut: drop every triangle that lies entirely below the cut line.
    if (g.index) {
      const ix = g.index.array, keep = [];
      for (let t = 0; t < ix.length; t += 3) {
        if (p.getY(ix[t]) < o.cutY && p.getY(ix[t + 1]) < o.cutY && p.getY(ix[t + 2]) < o.cutY) continue;
        keep.push(ix[t], ix[t + 1], ix[t + 2]);
      }
      g.setIndex(keep);
    }
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const below = y < o.cutY;
      if (below) y = o.cutY; // the triangles crossing the cut end exactly on it: a clean edge
      if (name === 'body' && o.bust > 0 && z > 0 && y < sY1) {
        const zr = z - sec.zc, rho = Math.hypot(x, zr);
        let a = Math.atan2(x, zr); if (a < 0) a += Math.PI * 2;
        const S = smoothR(y, a), rx = x / rho, rz = zr / rho;
        const mask = front(sec.zc + S * rz); // judged on the smooth chest, not on each wrinkle
        const b = bustAt(o, x, y), e = 0.001;
        // Tension: 1 = fully stretched. The placket strip down the middle keeps its own shape,
        // so it and its buttons ride on the bust together.
        const tw = Math.min(1, (b / o.bust) * 1.6) * mask * smooth(0.018, 0.035, Math.abs(x));
        if (b * mask > 1e-5) {
          const r2 = S + (rho - S) * (1 - 0.92 * tw); // wrinkles flatten (none where tw = 0)
          x = rx * r2; z = sec.zc + rz * r2 + b * mask;
          if (n && n.getZ(i) > 0) {
            const ddx = (bustAt(o, x + e, y) - bustAt(o, x - e, y)) / (2 * e) * mask;
            const ddy = (bustAt(o, x, y + e) - bustAt(o, x, y - e)) / (2 * e) * mask;
            const dS = (smoothR(y + 0.005, a) - smoothR(y - 0.005, a)) / 0.01;
            // Normal of the smooth chest with the mound on it, and of the original fabric, tilted the same.
            v.set(rx, -dS, rz).normalize();
            const sx = v.x - ddx * v.z, sy = v.y - ddy * v.z, sz = v.z;
            const nz0 = n.getZ(i), ox = n.getX(i) - ddx * nz0, oy = n.getY(i) - ddy * nz0;
            v.set(ox * (1 - tw) + sx * tw, oy * (1 - tw) + sy * tw, nz0 * (1 - tw) + sz * tw).normalize();
            n.setXYZ(i, v.x, v.y, v.z);
          }
        }
      } else if (o.bust > 0 && z > 0.02) {
        // Other parts on the chest (buttons, placket label) ride on the mound.
        z += bustAt(o, x, y) * front(z);
      }
      // Drape from the bust line down to the band, then exactly onto the body's edge.
      if (name === 'body' && y < o.bustY) {
        const zr = z - sec.zc, rho = Math.hypot(x, zr);
        if (rho > 1e-4) {
          let a = Math.atan2(x, zr); if (a < 0) a += Math.PI * 2;
          const E = edgeR(a), A = top.at(a), u = (y - o.cutY) / dropH;
          const line = E + (A - E) * u + o.billow * Math.sin(Math.PI * u);
          const dLine = ((A - E) + o.billow * Math.PI * Math.cos(Math.PI * u)) / dropH; // d(radius)/dy
          // Soft minimum: fabric inside the line keeps its shape; fabric outside lands on it.
          const ea = Math.exp(-rho / softK), eb = Math.exp(-line / softK);
          const soft = -softK * Math.log(ea + eb);
          const keepW = ea / (ea + eb); // 1 = untouched, 0 = lies on the line
          const fade = smooth(o.bustY, o.bustY - 0.025, y); // starts gently just below the bust
          const sp = span(x, z);
          let r1 = rho + fade * (Math.min(rho, soft) + sp * (line - Math.min(rho, soft)) - rho);
          const edge = smooth(o.cutY + 0.012, o.cutY, y); // the last 1 cm lands exactly on the edge
          r1 += edge * (E - r1);
          const rx = x / rho, rz = zr / rho;
          if (n) {
            const pulled = fade * (1 - keepW * (1 - sp)); // how much this point lies on the line
            const w = below ? 0 : 1 - pulled - edge * (1 - pulled); // weight of the original normal
            v.set(rx, -dLine, rz).normalize(); // normal of the drape line
            const ox = n.getX(i), oy = n.getY(i), oz = n.getZ(i);
            const ww = Math.max(0, Math.min(1, w));
            n.setXYZ(i, ox * ww + v.x * (1 - ww), oy * ww + v.y * (1 - ww), oz * ww + v.z * (1 - ww));
            v.fromBufferAttribute(n, i).normalize(); n.setXYZ(i, v.x, v.y, v.z);
          }
          x = rx * r1; z = sec.zc + rz * r1;
        }
      }
      p.setXYZ(i, x, y - shift, z);
    }
    p.needsUpdate = true;
    if (n) n.needsUpdate = true;
    g.computeBoundingBox(); g.computeBoundingSphere();
    out[name] = { geo: g, mat };
  }

  // The new waistband, in the ribbing's material (the same knit as the collar and cuffs).
  const base = geoms.rib ?? geoms.body;
  const band = makeBand(o, sec, !!base.geo.attributes.color);
  band.translate(0, -shift, 0);
  band.computeBoundingBox(); band.computeBoundingSphere();
  out.band = { geo: band, mat: base.mat };

  // Measure for the rig: sleeves and collar are unchanged, just moved by `shift`.
  const mv = (q) => q.clone().setY(q.y - shift);
  const sleeve = (sl) => ({ ...sl, joint: mv(sl.joint), cuff: mv(sl.cuff), ...(sl.root ? { root: mv(sl.root) } : {}), armpitY: sl.armpitY - shift });
  const ymin = newYmin - shift, ymax = m.ymax - shift;
  // Torso size at the bottom (the band), for the hem chains and their collider.
  let torsoX = 0, torsoZf = 0, torsoZb = 0;
  const bp = band.attributes.position.array;
  for (let i = 0; i < bp.length; i += 3) { torsoX = Math.max(torsoX, Math.abs(bp[i])); torsoZf = Math.max(torsoZf, bp[i + 2]); torsoZb = Math.min(torsoZb, bp[i + 2]); }
  const measure = {
    ...m, ymin, ymax, H: ymax - ymin, torsoX, torsoZf, torsoZb,
    left: sleeve(m.left), right: sleeve(m.right),
    hemTop: o.cutY + o.hemRise - shift,               // the lower body swings from here down
    chestY: o.cutY + o.hemRise + o.chestRise - shift, // above this the chest is steady
    shift,
  };
  return { geoms: out, measure };
}

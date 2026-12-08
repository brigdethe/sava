// Spring-bone secondary motion (the same family of technique as VRM spring bones).
//
// Each bone's tip ("tail") is a point with inertia in world space. Every step it
// keeps some of its velocity (drag), is pulled back toward the bone's rest
// direction (stiffness), and the bone is rotated to point at it. When the shirt
// spins, tails lag behind and drift outward, which reads as fabric inertia.
import * as THREE from 'three';

const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3();
const _m = new THREE.Matrix4(), _inv = new THREE.Matrix4();
const _s = new THREE.Vector3();
const DOWN = new THREE.Vector3(0, -1, 0);
const _up = new THREE.Vector3(), _liftAxis = new THREE.Vector3(), _spaceQ = new THREE.Quaternion();
const _mPrevInv = new THREE.Matrix4();
const _vw = new THREE.Vector3(), _vf = new THREE.Vector3(), _vr = new THREE.Vector3();
const _collision = new THREE.Vector3(), _axis = new THREE.Vector3(), _localDir = new THREE.Vector3();
const _worldPosition = new THREE.Vector3(), _worldScale = new THREE.Vector3(), _delta = new THREE.Quaternion();

// Chains are processed parent first. Updating descendants here just repeats the
// same work before those descendants receive their own spring rotation.
function updateBone(bone) {
  bone.updateMatrix();
  if (bone.parent) bone.matrixWorld.multiplyMatrices(bone.parent.matrixWorld, bone.matrix);
  else bone.matrixWorld.copy(bone.matrix);
  bone.matrixWorldNeedsUpdate = false;
}

export class SpringSystem {
  /**
   * @param {object[]} chains from buildRig
   * @param {THREE.Object3D} space object whose local space the colliders live in (the shirt group)
   * @param {object} params { sleeve: {stiffness, drag, gravity}, hem: {...} }
   */
  constructor(chains, space, params) {
    this.space = space;
    this.params = params;
    this.colliders = { hemEllipse: null, torsoCapsules: [] };
    // Arm lift (rad): raises both sleeves at the shoulder, toward the shirt's up. Set from
    // outside (scroll speed); the sleeves still trail and bend on top of it.
    this.lift = 0;
    this.joints = [];
    for (const chain of chains) {
      chain.bones.forEach((bone, i) => {
        const next = chain.bones[i + 1];
        let tailLocal = next ? next.position.clone() : chain.tail.clone();
        // Sleeves swing from the shoulder as one piece: the first bone's pendulum is the
        // whole sleeve (shoulder to cuff), so it carries the arm's full inertia.
        const lead = chain.kind === 'sleeve' && i === 0;
        if (lead) {
          tailLocal = chain.tail.clone();
          for (let k = 1; k < chain.bones.length; k++) tailLocal.add(chain.bones[k].position);
        }
        const len = tailLocal.length();
        this.joints.push({
          bone, kind: chain.kind, depth: i, count: chain.bones.length, lead,
          restQuat: bone.quaternion.clone(),
          axis: tailLocal.clone().normalize(),
          length: len,
          tail: new THREE.Vector3(), prev: new THREE.Vector3(),
          lag: new THREE.Vector3(), lagVel: new THREE.Vector3(), // 'lag' mode state
        });
      });
    }
    this.reset();
  }

  reset() {
    this.space.updateMatrixWorld(true);
    for (const j of this.joints) {
      j.bone.quaternion.copy(j.restQuat);
      j.bone.updateMatrixWorld(true);
      j.tail.copy(j.axis).multiplyScalar(j.length).applyMatrix4(j.bone.matrixWorld);
      j.prev.copy(j.tail);
      j.lag.copy(j.tail); j.lagVel.set(0, 0, 0);
    }
    this.prevSpace = this.space.matrixWorld.clone();
  }

  step(dt) {
    const P = this.params;
    const scaleW = this.space.getWorldScale(_s).x;
    _inv.copy(this.space.matrixWorld).invert();
    // How the shirt moved since the last step. Used to split each tail's velocity
    // into "carried along by the shirt" and "moving relative to the shirt".
    const carry = _m.copy(this.space.matrixWorld).multiply(_mPrevInv.copy(this.prevSpace).invert());
    _up.set(0, 1, 0).applyQuaternion(this.space.getWorldQuaternion(_spaceQ));
    for (const j of this.joints) {
      const p = P[j.kind];
      const bone = j.bone;
      // World transform of the bone in its rest orientation (parent may have moved).
      bone.quaternion.copy(j.restQuat);
      updateBone(bone);
      const head = _v.setFromMatrixPosition(bone.matrixWorld);
      bone.matrixWorld.decompose(_worldPosition, _q, _worldScale);
      const restDir = _v2.copy(j.axis).applyQuaternion(_q); // world rest direction
      // Lift: swing the shoulder's rest direction up. Only the lead joint, so the rest of the
      // sleeve rides along instead of curling.
      if (j.lead && this.lift) {
        _liftAxis.crossVectors(restDir, _up);
        if (_liftAxis.lengthSq() > 1e-8) restDir.applyAxisAngle(_liftAxis.normalize(), this.lift);
      }

      const len = j.length * scaleW;
      // Tips of the chain swing more than the roots (cloth is looser at the edge).
      const depthT = j.count > 1 ? j.depth / (j.count - 1) : 1;
      // Sleeve: the lead (shoulder) joint swings; the rest stay tube-shaped and only add
      // a slight curve (tipStiff x stiffer, tipMaxAngle). Hem: looser toward the edge.
      const follower = j.kind === 'sleeve' && !j.lead;
      const stiffness = p.stiffness * (follower ? (p.tipStiff ?? 1) : 1) * (1 - (p.looseTip ?? 0) * depthT);
      // 'lag' mode (sleeves): no pendulum. The tip chases its rest point with a critically
      // damped spring, so the sleeve trails behind the body and catches up without bouncing.
      const lagMode = j.kind === 'sleeve' && p.mode === 'lag';
      const maxAngle = follower ? (lagMode ? p.tipBend : (p.tipMaxAngle ?? p.maxAngle)) : p.maxAngle;
      let next;
      if (lagMode) {
        const target = _v3.copy(head).addScaledVector(restDir, len);
        const w = 2 / Math.max(follower ? p.tipLag : p.lagTime, 1e-3); // steady lag = 2·speed/w
        const x0 = _vf.copy(j.lag).sub(target);
        const temp = _vr.copy(j.lagVel).addScaledVector(x0, w).multiplyScalar(dt);
        const e = Math.exp(-w * dt); // exact step of a critically damped spring
        j.lag.copy(target).add(x0.add(temp).multiplyScalar(e));
        j.lagVel.addScaledVector(temp, -w).multiplyScalar(e);
        next = _v3.copy(j.lag).sub(head).normalize().multiplyScalar(len).add(head);
      } else {
        // Velocity split: the frame part is how the shirt itself carried the tail this step.
        const vWorld = _vw.copy(j.tail).sub(j.prev);
        const vFrame = _vf.copy(j.prev).applyMatrix4(carry).sub(j.prev);
        const vRel = _vr.copy(vWorld).sub(vFrame);
        // damping: kills wobble relative to the shirt (no steady lag).
        // airDrag: resists motion through the air (steady trailing while spinning).
        const vel = _s.copy(vWorld).addScaledVector(vRel, -p.damping).addScaledVector(vWorld, -p.airDrag);

        next = _v3.copy(j.tail)
          .add(vel)
          .addScaledVector(restDir, stiffness * dt * len)
          .addScaledVector(DOWN, p.gravity * dt * len);

        // Keep bone length.
        next.sub(head).normalize().multiplyScalar(len).add(head);

        // Collide the hem with an elliptic cylinder around the torso so it can't swing into the body.
        if (j.kind === 'hem' && this.colliders.hemEllipse) {
          const e = this.colliders.hemEllipse;
          const local = _collision.copy(next).applyMatrix4(_inv);
          const eb = local.z >= 0 ? (e.bf ?? e.b) : (e.bb ?? e.b); // front and back can differ
          const k = (local.x / e.a) ** 2 + (local.z / eb) ** 2;
          if (k < 1) {
            const f = 1 / Math.sqrt(Math.max(k, 1e-6));
            local.x *= f; local.z *= f;
            next.copy(local.applyMatrix4(this.space.matrixWorld));
            next.sub(head).normalize().multiplyScalar(len).add(head);
          }
        }
      }

      // Soft-limit how far a joint may bend from rest: small swings pass through
      // untouched, big flicks ease into the limit instead of hitting a wall.
      const dir = _s.copy(next).sub(head).normalize();
      const angle = dir.angleTo(restDir);
      if (angle > 1e-5) {
        const soft = maxAngle * Math.tanh(angle / maxAngle);
        const axis = _axis.crossVectors(restDir, dir);
        if (axis.lengthSq() > 1e-12) {
          axis.normalize();
          dir.copy(restDir).applyAxisAngle(axis, soft);
          next.copy(head).addScaledVector(dir, len);
        }
      }

      j.prev.copy(j.tail);
      j.tail.copy(next);

      // Rotate the bone so its axis points at the tail.
      const localDir = _localDir.copy(dir).applyQuaternion(_q2.copy(_q).invert());
      const delta = _delta.setFromUnitVectors(j.axis, localDir.normalize());
      bone.quaternion.copy(j.restQuat).multiply(delta);
      updateBone(bone);
    }
    this.prevSpace.copy(this.space.matrixWorld);
  }
}

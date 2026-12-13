import * as THREE from 'three/webgpu'
import { uniform, mix, vec3, float } from 'three/tsl'

export function createMannequinKit() {
  const mat = new THREE.MeshStandardNodeMaterial({
    color: 0xe6dfd3,
    roughness: 0.24,
    metalness: 0.04,
  })
  const jointMat = new THREE.MeshStandardNodeMaterial({
    color: 0xc2b9aa,
    roughness: 0.34,
    metalness: 0.08,
  })
  const outfitColors = [0x1c2128, 0x6b282c, 0x263a35, 0x3a3245, 0x9b8c74, 0x1e2b3c]
  const outfitMats = outfitColors.map(
    (c) => new THREE.MeshStandardNodeMaterial({ color: c, roughness: 0.72, metalness: 0.02 }),
  )

  const geos = {
    stand: new THREE.CylinderGeometry(0.24, 0.26, 0.04, 14),
    pole: new THREE.CylinderGeometry(0.018, 0.018, 0.85, 8),
    head: new THREE.SphereGeometry(0.115, 14, 12),
    neck: new THREE.CylinderGeometry(0.048, 0.055, 0.1, 10),
    torso: new THREE.CylinderGeometry(0.165, 0.135, 0.56, 12),
    pelvis: new THREE.CylinderGeometry(0.145, 0.155, 0.18, 12),
    limb: new THREE.CylinderGeometry(0.042, 0.036, 0.42, 10),
    leg: new THREE.CylinderGeometry(0.056, 0.042, 0.78, 10),
    joint: new THREE.SphereGeometry(0.046, 10, 8),
  }

  function create(pose = 0, outfitIdx = -1) {
    const root = new THREE.Group()
    root.name = 'mannequin'

    const stand = new THREE.Mesh(geos.stand, jointMat)
    stand.position.y = 0.02
    root.add(stand)

    const bodyMat = outfitIdx >= 0 ? outfitMats[outfitIdx % outfitMats.length] : mat

    for (const s of [-1, 1]) {
      const leg = new THREE.Mesh(geos.leg, mat)
      leg.position.set(s * 0.095, 0.43, s * (pose % 2 === 0 ? 0.03 : -0.02))
      leg.rotation.x = s * (pose % 3 === 1 ? 0.06 : -0.04)
      root.add(leg)
    }

    const pelvis = new THREE.Mesh(geos.pelvis, bodyMat)
    pelvis.position.y = 0.88
    root.add(pelvis)

    const torso = new THREE.Mesh(geos.torso, bodyMat)
    torso.position.y = 1.24
    torso.scale.set(1.12, 1.0, 0.74)
    root.add(torso)

    const neck = new THREE.Mesh(geos.neck, mat)
    neck.position.y = 1.56
    root.add(neck)

    const head = new THREE.Mesh(geos.head, mat)
    head.position.y = 1.7
    head.scale.set(0.88, 1.12, 0.96)
    root.add(head)

    const leftArm = new THREE.Group()
    leftArm.position.set(-0.21, 1.46, 0)
    const rightArm = new THREE.Group()
    rightArm.position.set(0.21, 1.46, 0)
    for (const [grp, s] of [
      [leftArm, -1],
      [rightArm, 1],
    ]) {
      const sh = new THREE.Mesh(geos.joint, jointMat)
      grp.add(sh)
      const upper = new THREE.Mesh(geos.limb, bodyMat)
      upper.position.set(0, -0.2, 0)
      grp.add(upper)
      const elbow = new THREE.Mesh(geos.joint, jointMat)
      elbow.position.set(0, -0.41, 0)
      grp.add(elbow)
      const lower = new THREE.Mesh(geos.limb, mat)
      lower.position.set(0, -0.6, 0.07)
      lower.rotation.x = -0.35
      grp.add(lower)
      grp.rotation.z = s * (0.1 + (pose % 3) * 0.08)
    }
    if (pose === 1) {
      rightArm.rotation.x = -0.55
      head.rotation.y = 0.25
    } else if (pose === 2) {
      leftArm.rotation.x = -0.85
      rightArm.rotation.x = -0.25
      head.rotation.z = 0.14
    } else if (pose === 3) {
      rightArm.rotation.x = -1.35
      rightArm.rotation.z = 0.08
      head.rotation.z = -0.1
    }
    root.add(leftArm, rightArm)
    root.userData.head = head
    root.userData.leftArm = leftArm
    root.userData.rightArm = rightArm
    return root
  }

  return { create, mat, jointMat, outfitMats }
}

export function createPlayerHands() {
  const uPlastic = uniform(0)
  const skinMat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.72,
    metalness: 0.02,
  })
  skinMat.colorNode = mix(vec3(0.76, 0.61, 0.51), vec3(0.91, 0.88, 0.83), uPlastic)
  skinMat.roughnessNode = mix(float(0.74), float(0.16), uPlastic)

  const seamMat = new THREE.MeshStandardNodeMaterial({
    color: 0x9b9284,
    roughness: 0.28,
    metalness: 0.12,
  })

  const root = new THREE.Group()
  const joints = []

  const palmGeo = new THREE.BoxGeometry(0.085, 0.032, 0.1)
  const forearmGeo = new THREE.CylinderGeometry(0.032, 0.038, 0.24, 10)
  const fingerGeo = new THREE.CylinderGeometry(0.0085, 0.0075, 0.072, 8)
  const wristJointGeo = new THREE.SphereGeometry(0.031, 10, 8)
  const knuckleGeo = new THREE.SphereGeometry(0.011, 8, 6)

  for (const s of [-1, 1]) {
    const hand = new THREE.Group()
    hand.position.set(s * 0.135, -0.095, -0.34)
    hand.rotation.set(0.46, s * -0.24, s * 0.16)

    const forearm = new THREE.Mesh(forearmGeo, skinMat)
    forearm.rotation.x = Math.PI * 0.5
    forearm.position.set(0, -0.01, 0.17)
    hand.add(forearm)

    const wrist = new THREE.Mesh(wristJointGeo, seamMat)
    wrist.position.set(0, 0, 0.052)
    wrist.scale.setScalar(0.01)
    joints.push(wrist)
    hand.add(wrist)

    const palm = new THREE.Mesh(palmGeo, skinMat)
    hand.add(palm)

    for (let f = 0; f < 4; f++) {
      const fx = (-0.03 + f * 0.02) * s
      const knuckle = new THREE.Mesh(knuckleGeo, seamMat)
      knuckle.position.set(fx, 0.004, -0.052)
      knuckle.scale.setScalar(0.01)
      joints.push(knuckle)
      hand.add(knuckle)

      const finger = new THREE.Mesh(fingerGeo, skinMat)
      finger.rotation.x = Math.PI * 0.5 + 0.14
      finger.position.set(fx, -0.004, -0.086)
      hand.add(finger)
    }

    const thumb = new THREE.Mesh(fingerGeo, skinMat)
    thumb.rotation.set(Math.PI * 0.48, 0, s * -0.58)
    thumb.position.set(-s * 0.052, -0.005, -0.018)
    hand.add(thumb)

    root.add(hand)
  }

  return {
    root,
    setPlasticity(t) {
      const v = Math.max(0, Math.min(1, t))
      uPlastic.value = v
      const js = 0.01 + v * 0.99
      for (const j of joints) j.scale.setScalar(js)
    },
  }
}

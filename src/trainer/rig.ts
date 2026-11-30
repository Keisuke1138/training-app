import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import type { PoseKey } from '../domain/types'
import { POSES, VIEWS, type Joints, type Point, type Pose } from './poses'

const HAND_LIFT = 0.07
const ELBOW_LIFT = 0.06
const SIDES = ['Left', 'Right']

const world = (p: Point) => new THREE.Vector3((p[0] - 150) / 100, (196 - p[1]) / 100, 0)
const lerp = (p: Point, q: Point, t: number): Point => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]

// Joint for one side: 'kneeL' / 'kneeR' if the pose gives them, otherwise the shared 'knee'.
function joint(pose: Joints, name: string, side: string): Point {
  return pose[name + side[0]] ?? pose[name]
}

function blend(a: Joints, b: Joints, t: number): Joints {
  const out: Joints = {}
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const base = key.replace(/[LR]$/, '')
    const from = a[key] ?? a[base]
    const to = b[key] ?? b[base]
    if (from && to) out[key] = lerp(from, to, t)
  }
  return out
}

export async function createTrainer({ container, modelUrl }: { container: HTMLElement; modelUrl: string }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  // The drawing buffer is larger than the box on high-density screens, so pin the canvas to the box.
  renderer.domElement.style.display = 'block'
  renderer.domElement.style.width = '100%'
  renderer.domElement.style.height = '100%'
  container.prepend(renderer.domElement)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50)

  scene.add(new THREE.HemisphereLight(0xdfe9ff, 0x26303f, 1.1))
  const sun = new THREE.DirectionalLight(0xffffff, 1.7)
  sun.position.set(1.5, 4, 3.5)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.camera.left = -2
  sun.shadow.camera.right = 2
  sun.shadow.camera.top = 2.5
  sun.shadow.camera.bottom = -0.5
  scene.add(sun)

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.ShadowMaterial({ opacity: 0.38 }))
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  scene.add(floor)

  // pivot (keeps hands/feet on the floor) > facing (turns the model to face +x) > model
  const pivot = new THREE.Group()
  const facing = new THREE.Group()
  pivot.add(facing)
  scene.add(pivot)

  let gltf
  try {
    gltf = await new GLTFLoader().loadAsync(modelUrl)
  } catch (error) {
    renderer.dispose()
    renderer.domElement.remove()
    throw error
  }
  const model = gltf.scene
  facing.add(model)

  const B: Record<string, THREE.Bone> = {}
  const rest: { bone: THREE.Bone; q: THREE.Quaternion; p: THREE.Vector3 }[] = []
  model.traverse((o) => {
    if (o instanceof THREE.Bone) {
      const key = o.name.replace(/^mixamorig:?/, '')
      if (!B[key]) B[key] = o
      rest.push({ bone: o, q: o.quaternion.clone(), p: o.position.clone() })
    }
    if (o instanceof THREE.Mesh) {
      o.castShadow = true
      o.frustumCulled = false
    }
  })
  scene.updateMatrixWorld(true)

  const v1 = new THREE.Vector3()
  const v2 = new THREE.Vector3()
  const qa = new THREE.Quaternion()
  const qb = new THREE.Quaternion()
  const qc = new THREE.Quaternion()

  // Rotate `bone` so that the segment bone -> child points along `dir` (world space), with the smallest turn.
  function aim(bone: THREE.Bone, child: THREE.Bone, dir: THREE.Vector3) {
    bone.updateWorldMatrix(true, false)
    child.updateWorldMatrix(true, false)
    bone.getWorldPosition(v1)
    child.getWorldPosition(v2)
    v2.sub(v1).normalize()
    qc.setFromUnitVectors(v2, dir)
    bone.getWorldQuaternion(qa)
    bone.parent!.getWorldQuaternion(qb)
    bone.quaternion.copy(qb.invert().multiply(qc).multiply(qa))
    bone.updateMatrixWorld(true)
  }

  function position(bone: THREE.Bone) {
    bone.updateWorldMatrix(true, false)
    return bone.getWorldPosition(new THREE.Vector3())
  }

  const midpoint = (a: THREE.Bone, b: THREE.Bone) => position(a).add(position(b)).multiplyScalar(0.5)
  const lowest = (a: THREE.Bone, b: THREE.Bone) => {
    const p = position(a)
    const q = position(b)
    return p.y < q.y ? p : q
  }

  // Turn the model so its toes point along +x, then stand it on the floor.
  const toes = midpoint(B.LeftToeBase, B.RightToeBase).sub(midpoint(B.LeftFoot, B.RightFoot))
  facing.rotation.y = Math.atan2(toes.z, toes.x)
  scene.updateMatrixWorld(true)
  model.position.y -= new THREE.Box3().setFromObject(model).min.y
  scene.updateMatrixWorld(true)
  const toeRestY = midpoint(B.LeftToeBase, B.RightToeBase).y

  function applyPose(def: Pose, t: number) {
    for (const r of rest) {
      r.bone.quaternion.copy(r.q)
      r.bone.position.copy(r.p)
    }
    pivot.position.set(0, 0, 0)
    pivot.rotation.set(0, 0, 0)
    pivot.updateMatrixWorld(true)

    const pose = blend(def.a, def.b, t)
    const dir = (from: Point, to: Point) => world(to).sub(world(from)).normalize()
    const forward = new THREE.Vector3(1, 0, 0)

    aim(B.Hips, B.Neck, dir(pose.hip, pose.shoulder))
    aim(B.Neck, B.Head, dir(pose.shoulder, pose.head))
    for (const side of SIDES) {
      const j = (name: string) => joint(pose, name, side)
      aim(B[side + 'UpLeg'], B[side + 'Leg'], dir(pose.hip, j('knee')))
      aim(B[side + 'Leg'], B[side + 'Foot'], dir(j('knee'), j('foot')))
      aim(B[side + 'Foot'], B[side + 'ToeBase'], dir(j('foot'), j('toe')))
      aim(B[side + 'Arm'], B[side + 'ForeArm'], dir(pose.shoulder, j('elbow')))
      aim(B[side + 'ForeArm'], B[side + 'Hand'], dir(j('elbow'), j('hand')))
      if (def.handFlat) aim(B[side + 'Hand'], B[side + 'HandMiddle1'], forward)
    }

    // Put the figure on the floor.
    if (def.anchor === 'toeHand' || def.anchor === 'toeElbow') {
      const toe = midpoint(B.LeftToeBase, B.RightToeBase)
      const front = def.anchor === 'toeHand' ? midpoint(B.LeftHand, B.RightHand) : midpoint(B.LeftForeArm, B.RightForeArm)
      const lift = def.anchor === 'toeHand' ? HAND_LIFT : ELBOW_LIFT
      const d = front.clone().sub(toe)
      const turn = Math.asin((lift - toeRestY) / Math.hypot(d.x, d.y)) - Math.atan2(d.y, d.x)
      const c = Math.cos(turn)
      const s = Math.sin(turn)
      const want = world(pose.toe)
      pivot.rotation.z = turn
      pivot.position.set(want.x - (toe.x * c - toe.y * s), toeRestY - (toe.x * s + toe.y * c), 0)
    } else if (def.anchor === 'hip') {
      const hips = position(B.Hips)
      const want = world(pose.hip)
      pivot.position.set(want.x - hips.x, want.y - hips.y, 0)
    } else {
      const hips = position(B.Hips)
      const toe = lowest(B.LeftToeBase, B.RightToeBase)
      pivot.position.set(world(pose.hip).x - hips.x, toeRestY - toe.y, 0)
    }
    pivot.updateMatrixWorld(true)
  }

  function resize() {
    const w = container.clientWidth
    const h = container.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }

  function draw(key: PoseKey, t: number) {
    const def = POSES[key]
    const view = VIEWS[def.view]
    camera.position.set(...view.pos)
    camera.lookAt(...view.look)
    applyPose(def, t)
    renderer.render(scene, camera)
  }

  function dispose() {
    renderer.dispose()
    renderer.domElement.remove()
  }

  resize()
  return { draw, resize, dispose }
}

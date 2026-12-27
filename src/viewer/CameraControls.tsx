import { OrbitControls } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useRef } from 'react'
import { MathUtils, Spherical, Vector3, type PerspectiveCamera } from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { CHAIR_BOUNDS } from '../product/chair/ChairModel'
import { useChair, type CameraPresetId } from '../product/chair/store'
import { prefersReducedMotion } from './motion'

const MIN_POLAR = 0.22
const MAX_POLAR = 1.52
const TRANSITION_SECONDS = 0.22
// Intro framing: a little wider, aimed above the chair so it sits low under the title, slowly turning.
const INTRO_ZOOM = 1.12
const INTRO_LIFT = 0.12 // landscape: title above, chair low
const INTRO_DROP = -0.24 // portrait: chair high, title below
const INTRO_TURN_PER_SECOND = 0.12
const VIEWS: Record<CameraPresetId, { theta: number; phi: number }> = {
  default: { theta: 0.62, phi: 1.3 },
  front: { theta: 0, phi: 1.5 },
  side: { theta: Math.PI / 2, phi: 1.5 },
  top: { theta: 0, phi: MIN_POLAR },
}

type Pose = { theta: number; phi: number; radius: number; center: Vector3 }
type Tween = { from: Pose; to: Pose; elapsed: number; seconds: number }

export function CameraRig() {
  const command = useChair((s) => s.cameraCommand)
  const intro = useChair((s) => s.intro === 'on')
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  const aspect = useThree((s) => s.size.width / s.size.height)
  const invalidate = useThree((s) => s.invalidate)
  const controls = useRef<OrbitControlsImpl>(null)
  const tween = useRef<Tween | null>(null)
  const dragging = useRef(false)

  const { center } = CHAIR_BOUNDS
  // Reserve horizontal space for the arms when the mobile editor collapses.
  const fit = Math.max(0.635, 0.56 / aspect) / Math.tan(MathUtils.degToRad(camera.fov / 2))

  const apply = (pose: Pose) => {
    const orbit = controls.current!
    orbit.target.copy(pose.center)
    camera.position.setFromSpherical(new Spherical(pose.radius, pose.phi, pose.theta)).add(pose.center)
    orbit.update()
    invalidate()
  }

  const current = (): Pose => {
    const orbit = controls.current!
    const s = new Spherical().setFromVector3(camera.position.clone().sub(orbit.target))
    return { theta: s.theta, phi: s.phi, radius: s.radius, center: orbit.target.clone() }
  }

  const moveTo = (to: Pose, seconds = TRANSITION_SECONDS) => {
    if (prefersReducedMotion()) {
      tween.current = null
      apply(to)
      return
    }
    tween.current = { from: current(), to, elapsed: 0, seconds }
    invalidate()
  }

  const previousFit = useRef<number | null>(null)
  useLayoutEffect(() => {
    const previous = previousFit.current
    previousFit.current = fit
    if (!previous) {
      apply(intro
        ? { theta: VIEWS.default.theta - 0.5, phi: 1.36, radius: fit * INTRO_ZOOM, center: center.clone().setY(center.y + (aspect < 1 ? INTRO_DROP : INTRO_LIFT)) }
        : { ...VIEWS.default, radius: fit, center })
    } else if (fit !== previous) {
      const scale = fit / previous
      const active = tween.current
      // The panel opening after the intro resizes the canvas every frame: rescale the move instead of dropping it.
      if (active) {
        active.from = { ...active.from, radius: active.from.radius * scale }
        active.to = { ...active.to, radius: active.to.radius * scale }
        invalidate()
      } else {
        const pose = current()
        apply({ ...pose, radius: pose.radius * scale })
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fit])

  useEffect(() => {
    const orbit = controls.current!
    const start = () => {
      tween.current = null
      dragging.current = true
    }
    const end = () => {
      dragging.current = false
      invalidate()
    }
    orbit.addEventListener('start', start)
    orbit.addEventListener('end', end)
    return () => {
      orbit.removeEventListener('start', start)
      orbit.removeEventListener('end', end)
    }
  }, [invalidate])


  useEffect(() => {
    if (!command) return
    const now = current()
    if (command.type === 'preset') moveTo({ ...VIEWS[command.id], radius: fit, center }, command.seconds)
    if (command.type === 'rotate') moveTo({ ...now, theta: now.theta + command.delta })
    if (command.type === 'tilt') moveTo({ ...now, phi: MathUtils.clamp(now.phi + command.delta, MIN_POLAR, MAX_POLAR) })
    if (command.type === 'zoom') moveTo({ ...now, radius: MathUtils.clamp(now.radius * command.factor, fit * 0.5, fit * 1.6) })
    // a new command object is the trigger
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [command])

  useFrame((_, delta) => {
    const active = tween.current
    if (!active) {
      if (intro && !dragging.current && !prefersReducedMotion()) {
        const now = current()
        apply({ ...now, theta: now.theta + Math.min(delta, 1 / 30) * INTRO_TURN_PER_SECOND })
      }
      return
    }
    active.elapsed += Math.min(delta, 1 / 30)
    const t = Math.min(active.elapsed / active.seconds, 1)
    // long moves get a softer ease-in-out than the quick view switches
    const eased = active.seconds > TRANSITION_SECONDS ? (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2) : t * t * (3 - 2 * t)
    const { from, to } = active
    const turn = Math.atan2(Math.sin(to.theta - from.theta), Math.cos(to.theta - from.theta))
    apply({
      theta: from.theta + turn * eased,
      phi: MathUtils.lerp(from.phi, to.phi, eased),
      radius: MathUtils.lerp(from.radius, to.radius, eased),
      center: from.center.clone().lerp(to.center, eased),
    })
    if (t === 1) tween.current = null
  })

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enablePan={false}
      enableDamping={!prefersReducedMotion()}
      dampingFactor={0.12}
      minDistance={fit * 0.5}
      maxDistance={fit * 1.6}
      minPolarAngle={MIN_POLAR}
      maxPolarAngle={MAX_POLAR}
    />
  )
}

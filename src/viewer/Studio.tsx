import { Environment, Lightformer } from '@react-three/drei'
import { memo } from 'react'
import { CanvasTexture, LatheGeometry, MeshStandardMaterial, Vector2 } from 'three'

const FLOOR_RADIUS = 1.8
const CURVE = 0.8
const sweepPoints = [
  new Vector2(FLOOR_RADIUS + CURVE, 4),
  ...Array.from({ length: 25 }, (_, i) => {
    const a = (i / 24) * (Math.PI / 2)
    return new Vector2(FLOOR_RADIUS + CURVE * Math.cos(a), CURVE - CURVE * Math.sin(a))
  }),
  new Vector2(0, 0),
]
const sweepGeometry = new LatheGeometry(sweepPoints, 64)
const sweepMaterial = new MeshStandardMaterial({ color: '#d1d4d5', roughness: 1 })

// Memoized because drei's Environment resets scene.environmentIntensity whenever it re-renders.
const StudioEnvironment = memo(function StudioEnvironment() {
  return (
    <Environment resolution={256} frames={1}>
      <color attach="background" args={['#bbbdbf']} />
      <Lightformer form="rect" intensity={2.1} color="#fffaf2" position={[0, 3, 0.6]} rotation-x={Math.PI / 2} scale={[4, 3, 1]} />
      <Lightformer form="rect" intensity={3.6} color="#ffffff" position={[-2.4, 1.4, 0.6]} rotation-y={Math.PI / 2} scale={[1, 3.5, 1]} />
      <Lightformer form="rect" intensity={2.6} color="#f2f5ff" position={[2, 1, -1]} rotation-y={-Math.PI / 2} scale={[0.5, 3.5, 1]} />
    </Environment>
  )
})

// Local occlusion beneath the seat and four ferrules, in floor coordinates (metres).
// A single static texture keeps contact sharp even with a broad directional shadow.
function floorOcclusion() {
  const surface = document.createElement('canvas')
  surface.width = surface.height = 1024
  const ctx = surface.getContext('2d')!
  ctx.translate(512, 512)
  ctx.scale(800, 800)
  function shade(x: number, z: number, radius: number, opacity: number) {
    const gradient = ctx.createRadialGradient(x, z, 0, x, z, radius)
    gradient.addColorStop(0, `rgba(0,0,0,${opacity})`)
    gradient.addColorStop(.4, `rgba(0,0,0,${opacity * .44})`)
    gradient.addColorStop(1, 'transparent')
    ctx.fillStyle = gradient
    ctx.fillRect(x - radius, z - radius, 2 * radius, 2 * radius)
  }
  shade(0, 0, .6, .24)
  for (const side of [-1, 1]) {
    for (const [x, z] of [[.333, .213], [.247, -.217]]) {
      shade(side * x, z, .085, .26)
      shade(side * x, z, .022, .85)
    }
  }
  return new CanvasTexture(surface)
}
const contact = floorOcclusion()

export function Studio() {
  return (
    <>
      <StudioEnvironment />
      <directionalLight position={[2.5, 0.8, 1.7]} intensity={0.65} />
      <directionalLight
        position={[-1.1, 2.6, 0.9]}
        intensity={1.25}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-0.8}
        shadow-camera-right={0.8}
        shadow-camera-top={0.8}
        shadow-camera-bottom={-0.8}
        shadow-camera-near={0.5}
        shadow-camera-far={4}
        shadow-bias={-0.0004}
        shadow-normalBias={0.004}
        shadow-radius={48}
      />
      <mesh rotation-x={-Math.PI / 2} position-y={0.001}>
        <planeGeometry args={[1.28, 1.28]} />
        <meshBasicMaterial map={contact} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-2} />
      </mesh>
      <mesh geometry={sweepGeometry} material={sweepMaterial} receiveShadow />
    </>
  )
}

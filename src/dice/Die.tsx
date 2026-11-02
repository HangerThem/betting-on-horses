import { Outlines, RoundedBox } from '@react-three/drei'
import { useMemo } from 'react'
import {
  Color,
  Quaternion,
  RepeatWrapping,
  ShaderMaterial,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
  Vector3,
} from 'three'
import { FACES, PIPS } from './faces'

export const DIE_SIZE = 1
// Soft, toy-like corners. The collider in DiceScene uses the same radius.
export const DIE_RADIUS = 0.2

const PIP_SPACING = 0.24
const PIP_RADIUS = 0.1
const FORWARD = new Vector3(0, 0, 1)

const pips = FACES.flatMap((face) =>
  PIPS[face.value].map(([a, b]) => ({
    key: `${face.value}:${a}:${b}`,
    position: face.normal
      .clone()
      .multiplyScalar(DIE_SIZE / 2 + 0.003)
      .addScaledVector(face.u, a * PIP_SPACING)
      .addScaledVector(face.v, b * PIP_SPACING),
    quaternion: new Quaternion().setFromUnitVectors(FORWARD, face.normal),
  })),
)

// Flat three-tone shading picked by where a surface faces on screen, not by lighting: full
// colour facing the camera, a mid tone on the sides and a dark tone on whatever faces the
// bottom of the screen (+z). So the "shadow side" is always at the bottom however the die
// is turned, like a drawn die. An optional texture (e.g. wood grain) replaces the colour.
function toneMaterial(color: string, map: Texture | null = null) {
  return new ShaderMaterial({
    uniforms: {
      color: { value: new Color(color) },
      map: { value: map },
      useMap: { value: map !== null },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vObjectPosition;
      varying vec3 vObjectNormal;
      void main() {
        vNormal = normalize(mat3(modelMatrix) * normal);
        vObjectPosition = position;
        vObjectNormal = normal;
        gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 color;
      uniform sampler2D map;
      uniform bool useMap;
      varying vec3 vNormal;
      varying vec3 vObjectPosition;
      varying vec3 vObjectNormal;

      // Box projection in the die's own space: each face (and the half of each rounded edge
      // next to it) takes the texture flat from its own axis. The geometry's UVs can't be
      // used: on a rounded box they stretch along the bevels and don't line up between
      // the face and its edges.
      vec2 boxUv(vec3 p, vec3 n) {
        vec3 a = abs(n);
        if (a.x >= a.y && a.x >= a.z) return p.zy;
        if (a.y >= a.z) return p.xz;
        return p.xy;
      }

      void main() {
        vec3 n = normalize(vNormal);
        float tone = n.y > 0.55 ? 1.0 : (n.z > 0.35 ? 0.7 : 0.87);
        vec3 base = useMap ? texture2D(map, boxUv(vObjectPosition, vObjectNormal) + 0.5).rgb : color;
        gl_FragColor = vec4(base * tone, 1.0);
        #include <colorspace_fragment>
      }
    `,
  })
}

// Loaded without suspending: the die shows its plain colour for the moment it takes.
function loadTexture(url: string) {
  const texture = new TextureLoader().load(url)
  texture.colorSpace = SRGBColorSpace
  texture.wrapS = texture.wrapT = RepeatWrapping
  return texture
}

type DieProps = {
  color?: string
  pipColor?: string
  outlineColor?: string
  // Image for the body, relative to public/, e.g. 'textures/maple.jpg'.
  texture?: string
}

// Visual die only; the collider lives on the RigidBody in DiceScene.
export function Die({
  color = '#f7f3ea',
  pipColor = '#2b2b2b',
  outlineColor = '#000000',
  texture,
}: DieProps) {
  const map = useMemo(() => (texture ? loadTexture(texture) : null), [texture])
  const body = useMemo(() => toneMaterial(color, map), [color, map])
  const pip = useMemo(() => toneMaterial(pipColor), [pipColor])

  return (
    <group>
      <RoundedBox
        args={[DIE_SIZE, DIE_SIZE, DIE_SIZE]}
        radius={DIE_RADIUS}
        smoothness={6}
        material={body}
      >
        {/* drei's default mode measures thickness in pixels, not world units. */}
        <Outlines thickness={2.5} color={outlineColor} />
      </RoundedBox>
      {pips.map((p) => (
        <mesh key={p.key} position={p.position} quaternion={p.quaternion} material={pip}>
          <circleGeometry args={[PIP_RADIUS, 32]} />
        </mesh>
      ))}
    </group>
  )
}

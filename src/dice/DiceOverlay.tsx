import { Canvas } from '@react-three/fiber'
import { Physics } from '@react-three/rapier'
import { createPortal } from 'react-dom'
import { DiceScene } from './DiceScene'

// WebGL layer for the dice, mounted inside the board's centre ([data-dice-area]) so the
// dice can never draw outside the felt and move with the board when the page scrolls or
// resizes. Falls back to the whole screen if the board isn't there. Loaded lazily, so
// three.js and the physics engine stay out of the main bundle until the first roll.
export default function DiceOverlay() {
  // On a phone the board is zoomed, so the dice get their own layer over its centre.
  const area =
    document.querySelector('[data-dice-host]') ?? document.querySelector('[data-dice-area]')

  const layer = (
    <div className={`pointer-events-none z-20 ${area ? 'absolute inset-0' : 'fixed inset-0'}`}>
      {/* Straight down and orthographic, so the physics floor is the plane the DOM board
          lies in: no tilt, and a die is the same size anywhere on the board. Screen up is
          world -z. flat: no tone mapping, so die colours match the skin swatches. */}
      <Canvas
        flat
        orthographic
        camera={{ position: [0, 20, 0], up: [0, 0, -1], near: 0.1, far: 100 }}
        onCreated={({ camera }) => camera.lookAt(0, 0, 0)}
      >
        {/* Only provides the Rapier module: throws are simulated in their own world (see
            ./throw), so this one stays empty and paused. */}
        <Physics paused>
          <DiceScene />
        </Physics>
      </Canvas>
    </div>
  )

  return area ? createPortal(layer, area) : layer
}

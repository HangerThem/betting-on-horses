import { MotionConfig } from 'motion/react'
import { Navigate, Outlet, Route, Routes } from 'react-router'
import { GamepadRoot } from '@/input/GamepadRoot'
import { GamePage } from '@/pages/GamePage'
import { SetupPage } from '@/pages/SetupPage'
import { KitPage } from '@/pages/KitPage'

// Which page shows follows the game state: each page redirects when it doesn't fit (no game
// on /game, a game in progress on /), so starting or resetting a game needs no navigate call.
export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<SetupPage />} />
          <Route path="game" element={<GamePage />} />
          <Route path="kit" element={<KitPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </MotionConfig>
  )
}

function Layout() {
  return (
    <main className="relative min-h-full">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-120 opacity-60"
        style={{
          background:
            'radial-gradient(ellipse 60% 50% at 50% 0%, color-mix(in oklab, var(--color-accent) 35%, transparent), transparent)',
        }}
      />

      <GamepadRoot />
      <Outlet />
    </main>
  )
}

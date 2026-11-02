import { useSyncExternalStore } from 'react'

const query = () => window.matchMedia('(max-width: 767px)')

function subscribe(change: () => void) {
  const media = query()
  media.addEventListener('change', change)
  return () => media.removeEventListener('change', change)
}

/** Below Tailwind's `md`, the game uses its phone layout. */
export function useIsPhone(): boolean {
  return useSyncExternalStore(subscribe, () => query().matches)
}

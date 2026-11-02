import { useSyncExternalStore } from 'react'

// Phones, and tablets held upright. Keep in step with the `phone` variant in index.css.
export const PHONE_QUERY = '(max-width: 767px), (orientation: portrait) and (max-width: 1199px)'

const query = () => window.matchMedia(PHONE_QUERY)

function subscribe(change: () => void) {
  const media = query()
  media.addEventListener('change', change)
  return () => media.removeEventListener('change', change)
}

/** Whether the game uses its phone layout. */
export function useIsPhone(): boolean {
  return useSyncExternalStore(subscribe, () => query().matches)
}

import { motion, useReducedMotion } from 'motion/react'

// The stamp drops for this long after this wait, and everything else reacts to it landing.
const SLAM_DELAY_S = 0.25
const SLAM_S = 0.16
export const IMPACT_S = SLAM_DELAY_S + SLAM_S

/** The stamp comes down from above the table, oversized and fast; on impact the card jolts under
 * it and a ring of air bursts out. */
export function SoldStamp({ label }: { label: string }) {
  const still = useReducedMotion()
  return (
    <>
      {!still && (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-1/2 -mt-16 -ml-32 h-32 w-64 rounded-[50%] border-4 border-white/70"
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: [0, 0.8, 0], scale: [0.5, 0.9, 1.7] }}
          transition={{ delay: IMPACT_S, duration: 0.45, ease: 'easeOut' }}
        />
      )}
      <motion.span
        className="absolute top-1/2 left-1/2 -mt-7 -ml-20 flex h-14 w-40 items-center justify-center rounded-lg border-4 border-felt bg-card font-katari text-2xl font-bold tracking-[0.15em] text-felt shadow-xl shadow-black/40"
        initial={still ? false : { opacity: 0, scale: 3.4, rotate: -30 }}
        animate={{ opacity: 1, scale: 1, rotate: -11 }}
        transition={{ delay: SLAM_DELAY_S, duration: SLAM_S, ease: [0.55, 0, 1, 0.45] }}
      >
        {label}
      </motion.span>
    </>
  )
}

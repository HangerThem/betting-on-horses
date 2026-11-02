/**
 * A simple pseudo-random number generator (PRNG) based on the xorshift algorithm.
 * It generates a sequence of pseudo-random numbers based on an initial seed.
 * If no seed is provided, it uses a random seed based on the current time.
 *
 * @param {number} [seed] - An optional seed for the PRNG. If not provided, a random seed is used.
 * @returns {[number, number]} A tuple containing the generated random number (between 0 and 1) and the updated state (seed).
 */
export const rng = (seed?: number): [number, number] => {
  let state = seed ?? Math.floor(Math.random() * 2 ** 32)

  const random = (): number => {
    state |= 0
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }

  return [random(), state]
}

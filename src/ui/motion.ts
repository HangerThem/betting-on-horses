// Animation timings from the UI kit, for anything animated from JS (motion, timers).

/** A token moves tile by tile, this long per step, so passing Start is visible. */
export const TOKEN_HOP_MS = 90

/** How long a token takes to fly to Disqualification. */
export const TOKEN_FLY_MS = 800

/** How long the tile a token is heading for stays highlighted before the token sets off. */
export const DESTINATION_PAUSE_MS = 700

/** The same pause when it's doubles, which take longer to read. */
export const DOUBLES_PAUSE_MS = 1800

/** Money counts up or down in the rail over this long; the log line lands at the same time. */
export const MONEY_COUNT_MS = 400

/** How long a change in money floats off the balance. */
export const MONEY_FLOAT_MS = 1100

/** How long the finished board stays up before the game over screen. */
export const GAME_OVER_PAUSE_MS = 1500

/** How long a bot seems to think before each move. */
export const BOT_THINK_MS = 900

/** How long the dice take to glide from where they landed to their place under the title. */
export const DICE_PARK_MS = 450

/** How long the dice take to fade out when they're done with. */
export const DICE_FADE_MS = 300

/** How long a bot's rent stays up before it pays. */
export const BOT_RENT_MS = 1800

/** How long a bot's drawn card stays face down before the bot turns it over. */
export const BOT_CARD_TURN_MS = 700

/** How long a result stays up when no person has to click it away. */
export const BOT_RESULT_MS = 2500

/** The longest hovering can hold a bot's drawn card up. */
export const BOT_CARD_MAX_HOLD_MS = 8000

/** How long a bot's drawn card stays up to read: a base, plus a little per word, up to a cap. */
export function cardReadingMs(words: number): number {
  return Math.min(1200 + 40 * words, 3000)
}

/** How long a holding chip pulses after changing hands. */
export const HOLDING_PULSE_MS = 1200

/** A card turning over. */
export const CARD_FLIP_MS = 600

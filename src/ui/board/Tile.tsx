import { AnimatePresence, motion } from "motion/react"
import { useSkin } from "@/store/skin"
import { defaultTileSkinId, tileMap } from "@/data/skins/tile"
import { getSpace, type Space, type SpaceId } from "@/data/spaces"
import type { RaceLevel } from "@/game/gameState"
import type { RentQuote } from "@/game/engine"
import { useI18n } from "@/i18n/useI18n"
import { CornerTile } from "@/ui/board/CornerTile"
import { inkOn } from "@/ui/color"
import { tv } from "tailwind-variants"

export type Side = "bottom" | "left" | "top" | "right"

// Icons and text on a coloured face.
const INK = "#171717"
const CARD_FACE = "var(--color-card)"
// Faint diagonal hatching over a mortgaged tile's face; the colour band stays clear.
const MORTGAGE_HATCH =
  "repeating-linear-gradient(45deg, rgb(0 0 0 / 0.08) 0 calc(var(--u) * 7), transparent 0 calc(var(--u) * 14))"

const tile = tv({
  slots: {
    // Tiles are laid out upright, as on the bottom row, then turned so the colour band
    // faces the centre. `--u` is 1% of the tile's own width whichever way it's turned,
    // so everything inside scales with the board.
    body: "absolute flex flex-col overflow-hidden rounded-md text-card-ink",
    band: "flex shrink-0 items-center justify-center",
    content:
      "flex min-h-0 flex-1 flex-col items-center gap-[calc(var(--u)*3)] px-[calc(var(--u)*4)] pt-[calc(var(--u)*5)] text-center",
    name: "font-katari text-[calc(var(--u)*16)] leading-tight font-semibold break-words",
    icon: "mx-auto block size-[calc(var(--u)*30)] shrink-0 mask-contain mask-center mask-no-repeat",
    price:
      "flex h-[calc(var(--u)*22)] shrink-0 items-center justify-center text-[calc(var(--u)*14)] font-bold tabular-nums",
  },
  variants: {
    side: {
      bottom: { body: "inset-0 [--u:1cqw]" },
      top: { body: "inset-0 rotate-180 [--u:1cqw]" },
      left: {
        body: "top-1/2 left-1/2 h-[100cqw] w-[100cqh] -translate-1/2 rotate-90 [--u:1cqh]",
      },
      right: {
        body: "top-1/2 left-1/2 h-[100cqw] w-[100cqh] -translate-1/2 -rotate-90 [--u:1cqh]",
      },
    },
    band: {
      full: { band: "h-[calc(var(--u)*26)]" },
      rule: { band: "h-[calc(var(--u)*7)]" },
      none: { band: "hidden" },
    },
    mortgaged: {
      true: {
        price:
          "bg-card-muted text-[calc(var(--u)*10)] tracking-[0.12em] text-card uppercase",
      },
    },
  },
})

// Overlays for the kit's "in play" and "dimmed" states, drawn over the whole tile.
const IN_PLAY_RING =
  "shadow-[inset_0_0_0_calc(var(--u)*4)_var(--color-card),inset_0_0_0_calc(var(--u)*8)_var(--color-felt-deep)]"
const DIMMED = "bg-felt-deepest/65"

function iconFor(space: Space): string | null {
  switch (space.type) {
    case "fortune":
      return "four_leaf_clover"
    case "finance":
      return "coins"
    case "coach":
      return "stop_watch"
    case "utility":
      return space.icon
    case "veterinary":
      return "veterinary"
    default:
      return null
  }
}

// Four dots for race preparations, each popping as it's bought; the seasonal race fills them all
// and adds a star.
function RaceDots({ level, size }: { level: RaceLevel; size: string }) {
  return (
    <span className="flex items-center gap-[calc(var(--u)*2)]" aria-hidden>
      {[1, 2, 3, 4].map((dot) => (
        <motion.span
          key={dot}
          className="rounded-full border border-card-ink"
          initial={false}
          animate={{ scale: dot <= level ? [1, 1.7, 1] : 1 }}
          transition={{ duration: 0.35 }}
          style={{
            width: size,
            height: size,
            backgroundColor: dot <= level ? INK : "transparent",
            opacity: dot <= level ? 1 : 0.55,
          }}
        />
      ))}
      <AnimatePresence initial={false}>
        {level === 5 && (
          <motion.span
            style={{ fontSize: size }}
            className="leading-none"
            initial={{ scale: 0, rotate: -120 }}
            animate={{ scale: [0, 2.2, 1], rotate: 0 }}
            transition={{ duration: 0.5 }}
          >
            ★
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  )
}

interface TileProps {
  spaceId: SpaceId
  side: Side
  corner?: boolean
  // Any other colour the tile is keyed to (stable, coach, fortune, ...).
  color: string
  // Race preparations on a horse; shown as dots, hidden for every other space.
  raceLevel?: RaceLevel
  // Once bought, the foot shows the rent it charges now, in the owner's colour; while
  // mortgaged it reads MORTGAGED over a hatched face instead.
  owner?: { color: string; mortgaged: boolean; rent: RentQuote } | null
  // The space the current turn is about.
  inPlay?: boolean
  // Pushed back, e.g. spaces that don't apply to a choice being made.
  dimmed?: boolean
  // A burst of colour each time `key` changes: a sale, a finished stable, Start being passed.
  flash?: { key: string | number; color: string; delay?: number }
}

export function Tile({
  spaceId,
  side,
  corner = false,
  color,
  raceLevel = 0,
  owner = null,
  inPlay = false,
  dimmed = false,
  flash,
}: TileProps) {
  const { t, text, number } = useI18n()
  const tileSkinId = useSkin((s) => s.tile)
  const skin = tileMap.get(tileSkinId) ?? tileMap.get(defaultTileSkinId)!
  const space = getSpace(spaceId)

  // Dimming and the in-play ring go over corners and ordinary tiles alike.
  const overlays = (
    <>
      {dimmed && <div aria-hidden className={`pointer-events-none absolute inset-0 ${DIMMED}`} />}
      <AnimatePresence initial={false}>
        {flash && (
          <motion.div
            key={flash.key}
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{ backgroundColor: flash.color }}
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.8, 0] }}
            transition={{ duration: 0.7, delay: flash.delay ?? 0 }}
          />
        )}
      </AnimatePresence>
      {inPlay && (
        <div
          aria-hidden
          className={`pointer-events-none absolute inset-0 rounded-md ${IN_PLAY_RING}`}
        />
      )}
    </>
  )

  if (corner) {
    return (
      <div className="absolute inset-0 overflow-hidden rounded-md [--u:1cqw]">
        <CornerTile spaceId={spaceId} side={side} />
        {overlays}
      </div>
    )
  }

  const styles = tile({ side, band: skin.band })
  const icon = iconFor(space)
  const isHorse = space.type === "horse"
  const dots = isHorse && (
    <RaceDots level={raceLevel} size="calc(var(--u) * 9)" />
  )

  const buyPrice = "buyPrice" in space ? space.buyPrice : null
  // A veterinary fee is paid on landing, not a price to buy, so it gets no ribbon.
  const fee = space.type === "veterinary" ? space.price : null
  const mortgaged = owner?.mortgaged ?? false

  return (
    <div
      className={styles.body()}
      style={{
        backgroundColor: skin.face === "stable" ? color : CARD_FACE,
      }}
    >
      {/* The hatching wipes across as it's mortgaged, and off again when it's lifted. */}
      <AnimatePresence initial={false}>
        {mortgaged && (
          <motion.div
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{ backgroundImage: MORTGAGE_HATCH }}
            initial={{ clipPath: "inset(0 100% 0 0)" }}
            animate={{ clipPath: "inset(0 0% 0 0)" }}
            exit={{ clipPath: "inset(0 0 0 100%)" }}
            transition={{ duration: 0.4, ease: "easeInOut" }}
          />
        )}
      </AnimatePresence>
      <div className={styles.band()} style={{ backgroundColor: color }}>
        {skin.band === "full" && dots}
      </div>

      <div className={styles.content()}>
        {skin.band !== "full" && dots}
        <div className="mt-2">
          {icon && (
            <span
              aria-hidden
              className={styles.icon()}
              style={{
                maskImage: `url(${icon}.svg)`,
                backgroundColor: skin.inkIcons ? INK : color,
                opacity: skin.inkIcons ? 0.8 : 1,
              }}
            />
          )}
          <span className={styles.name()}>{text(space.name)}</span>
        </div>
      </div>

      {buyPrice !== null && !owner && (
        <div className={styles.price()}>{number(buyPrice)}</div>
      )}
      {owner && mortgaged && (
        <div className={styles.price({ mortgaged: true })}>{t("tile.mortgaged")}</div>
      )}
      {/* A new owner's colour wipes across the foot. */}
      {owner && !mortgaged && (
        <AnimatePresence initial={false}>
          <motion.div
            key={owner.color}
            className={styles.price()}
            style={{ backgroundColor: owner.color, color: inkOn(owner.color) }}
            initial={{ clipPath: "inset(0 100% 0 0)" }}
            animate={{ clipPath: "inset(0 0% 0 0)" }}
            transition={{ duration: 0.35, ease: "easeOut" }}
          >
            {owner.rent.type === "flat"
              ? number(owner.rent.amount)
              : t("tile.diceRent", { multiplier: number(owner.rent.multiplier) })}
          </motion.div>
        </AnimatePresence>
      )}
      {fee !== null && <div className={styles.price()}>{number(fee)}</div>}

      {overlays}
    </div>
  )
}

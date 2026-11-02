import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { useI18n } from '@/i18n/useI18n'
import { useGame } from '@/store/game'
import { Link, useNavigate } from 'react-router'
import { PHONE_QUERY } from '@/hooks/useIsPhone'
import { DEFAULT_RULES_CONFIG } from '@/game/engine'
import { firstFreeColor, type PlayerColorId } from '@/data/playerColors'
import { Panel } from './layout/Panel'
import { TOKEN_SIZE } from './board/tokenSizes'
import { Token } from './board/Token'
import { Button } from './inputs/Button'
import { ColorPicker } from './inputs/ColorPicker'
import { Input } from './inputs/Input'
import { SegmentedControl } from './inputs/SegmentedControl'
import { Toggle } from './inputs/Toggle'

const MIN_PLAYERS = 2
const MAX_PLAYERS = 6

type SetupPlayer = {
  id: string
  name: string
  color: PlayerColorId
  type: 'player' | 'bot'
}

/** A whole-number amount, shown in the language's number format. */
function AmountField({
  label,
  value,
  onChange,
}: {
  label: string
  value: number
  onChange: (value: number) => void
}) {
  const { number } = useI18n()
  return (
    <Input
      label={label}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      size="large"
      cover="full"
      value={number(value)}
      onChange={(e) => {
        const next = Number(e.target.value.replace(/\D/g, ''))
        if (next <= 2 ** 32 - 1) onChange(next)
      }}
    />
  )
}

export function GameSetup() {
  const { t } = useI18n()
  const navigate = useNavigate()
  const previousGame = useGame((s) => s.state)
  const newGame = useGame((s) => s.newGame)
  const [players, setPlayers] = useState<SetupPlayer[]>([
    {
      id: 'p1',
      name: t('setup.playerName', { n: 1 }),
      color: 'red',
      type: 'player',
    },
    {
      id: 'p2',
      name: t('setup.playerName', { n: 2 }),
      color: 'blue',
      type: 'player',
    },
  ])
  const [houseRules, setHouseRules] = useState(DEFAULT_RULES_CONFIG)
  const [seed, setSeed] = useState<number | null>(null)
  const [houseRulesOpen, setHouseRulesOpen] = useState(
    () => !window.matchMedia(PHONE_QUERY).matches,
  )

  const addPlayer = () => {
    if (players.length >= MAX_PLAYERS) return
    setPlayers((prev) => [
      ...prev,
      {
        id: `p${prev.length + 1}`,
        name: t('setup.playerName', { n: prev.length + 1 }),
        color: firstFreeColor(prev.map((p) => p.color)),
        type: 'player',
      },
    ])
  }

  const removePlayer = (index: number) => {
    if (players.length <= MIN_PLAYERS) return
    setPlayers((prev) => prev.filter((_, i) => i !== index))
  }

  const renamePlayer = (index: number, name: string) => {
    setPlayers((prev) => prev.map((n, i) => (i === index ? { ...n, name } : n)))
  }

  const recolorPlayer = (index: number, color: PlayerColorId) => {
    setPlayers((prev) => prev.map((p, i) => (i === index ? { ...p, color } : p)))
  }

  const start = () => {
    newGame(
      players.map((player, i) => ({
        id: `p${i + 1}`,
        name: player.name.trim() || `${t('setup.playerName', { n: i + 1 })}`,
        color: player.color,
        isBot: player.type === 'bot',
      })),
      houseRules,
      seed ?? undefined,
    )
    navigate('/game')
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <Panel className="gap-5 rounded-3xl p-7 shadow-2xl shadow-black/40 phone:p-4">
        <div className="flex items-center justify-between">
          <h2 className="type-heading text-ink">{t('setup.title')}</h2>
          <span className="text-sm text-muted">
            {t('setup.outOfSeats', { count: players.length, max: MAX_PLAYERS })}
          </span>
        </div>

        <ul className="flex flex-col gap-2">
          {players.map((player, i) => (
            <motion.li
              key={player.id}
              layout
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex items-center gap-2"
            >
              <ColorPicker
                value={player.color}
                onChange={(color) => recolorPlayer(i, color)}
                taken={players.filter((_, j) => j !== i).map((p) => p.color)}
                aria-label={t('setup.chooseColor', { name: player.name })}
              >
                <Token name={player.name} color={player.color} size={TOKEN_SIZE.list} />
              </ColorPicker>
              <Input
                value={player.name}
                size="large"
                onChange={(e) => renamePlayer(i, e.target.value)}
                placeholder={t('setup.playerName', { n: i + 1 })}
              />
              <SegmentedControl
                options={['player', 'bot']}
                value={player.type}
                getLabel={(type) => t(type === 'bot' ? 'setup.player.bot' : 'setup.player.human')}
                aria-label={player.name}
                onChange={(value) =>
                  setPlayers((prev) => prev.map((p, j) => (j === i ? { ...p, type: value } : p)))
                }
                className="w-36 phone:w-28"
              />
              {players.length > MIN_PLAYERS && (
                <Button
                  variant="ghost"
                  size="large"
                  cover="fit"
                  className="text-sm text-muted disabled:opacity-20"
                  onClick={() => removePlayer(i)}
                  aria-label={t('setup.removePlayer')}
                >
                  ✕
                </Button>
              )}
            </motion.li>
          ))}
        </ul>

        {players.length < MAX_PLAYERS && (
          <Button onClick={addPlayer} variant="dashed" cover="full" size="large">
            + {t('setup.addPlayer')}
          </Button>
        )}

        <button
          onClick={() => setHouseRulesOpen(!houseRulesOpen)}
          className="flex cursor-pointer items-center gap-2 border-t border-white/10 pt-5 text-muted select-none"
        >
          <motion.span className="text-xs" animate={{ rotate: houseRulesOpen ? 90 : 0 }}>
            ▶
          </motion.span>
          <h3 className="type-label">{t('setup.houseRules')}</h3>
        </button>

        <AnimatePresence>
          {houseRulesOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden p-0.5"
            >
              <div className="flex flex-col gap-4">
                <div className="flex w-full gap-2">
                  <AmountField
                    label={t('setup.houseRules.startingMoney')}
                    value={houseRules.startingMoney}
                    onChange={(startingMoney) =>
                      setHouseRules((prev) => ({ ...prev, startingMoney }))
                    }
                  />
                  <AmountField
                    label={t('setup.houseRules.passStartBonus')}
                    value={houseRules.passStartBonus}
                    onChange={(passStartBonus) =>
                      setHouseRules((prev) => ({ ...prev, passStartBonus }))
                    }
                  />
                </div>

                <div className="flex w-full items-center justify-between gap-2">
                  <button
                    className="text-ink"
                    onClick={() =>
                      setHouseRules((prev) => ({
                        ...prev,
                        auctionOnDecline: !prev.auctionOnDecline,
                      }))
                    }
                  >
                    {t('setup.houseRules.auctionOnDecline')}
                  </button>
                  <Toggle
                    isOn={houseRules.auctionOnDecline}
                    onToggle={() =>
                      setHouseRules((prev) => ({
                        ...prev,
                        auctionOnDecline: !prev.auctionOnDecline,
                      }))
                    }
                    size="large"
                  />
                </div>
                <Input
                  label={t('setup.seed')}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoComplete="off"
                  size="large"
                  cover="full"
                  value={seed ?? ''}
                  onChange={(e) => {
                    const value = e.target.value
                    if (value === '') {
                      setSeed(null)
                      return
                    }
                    if (!/^\d+$/.test(value)) return
                    const num = Number(value)
                    if (num > 2 ** 32 - 1) return
                    setSeed(num)
                  }}
                  placeholder={t('setup.seedPlaceholder')}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <Button size="large" cover="full" onClick={start}>
          {t('setup.start')}
        </Button>
        <Link
          to="/how-to-play"
          className="text-center text-sm text-muted underline underline-offset-4 hover:text-ink"
        >
          {t('menu.howToPlay')}
        </Link>
        {previousGame && (
          <Button cover="full" variant="secondary" onClick={() => navigate('/game')}>
            {t('setup.continueLast', { round: previousGame.round })}
          </Button>
        )}
      </Panel>
    </motion.div>
  )
}

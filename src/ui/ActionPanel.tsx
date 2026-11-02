import { useState } from 'react'
import { horseMap, type HorseId } from '@/data/horses'
import { getSpace } from '@/data/spaces'
import type { Text } from '@/i18n/text'
import { ownableBuyPrice } from '@/game/engine'
import {
  activePlayerId,
  ownedBy,
  type GameState,
  type OwnableId,
  type PlayerId,
} from '@/game/gameState'
import { ownsStable, seasonalRacePreparationPrice } from '@/game/race'
import { useI18n } from '@/i18n/useI18n'
import { useGame } from '@/store/game'
import { Button } from '@/ui/inputs/Button'
import { TradeOfferDialog } from '@/ui/trade/TradeOfferDialog'
import { Input } from '@/ui/inputs/Input'

function spaceName(id: OwnableId, text: (t: Text) => string) {
  return text(getSpace(id).name)
}

const panel =
  'flex flex-col gap-3 rounded-2xl border border-white/10 bg-neutral-900/80 p-4 shadow-xl shadow-black/30 backdrop-blur-sm'
const title = 'font-katari text-lg font-semibold'
const subtitle = 'text-sm text-neutral-400'

function RacePrepControls({ state, playerId }: { state: GameState; playerId: PlayerId }) {
  const { t, text, money } = useI18n()
  const prepareForRace = useGame((s) => s.prepareForRace)
  const prepareForSeasonalRace = useGame((s) => s.prepareForSeasonalRace)
  const sellRacePreparation = useGame((s) => s.sellRacePreparation)

  const rows = ownedBy(state, playerId)
    .filter((id) => horseMap.has(id as HorseId))
    .map((id) => id as HorseId)
    .filter((horseId) => !state.ownership[horseId].mortgaged)
    .filter((horseId) => ownsStable(state, playerId, horseMap.get(horseId)!.stableId))

  if (rows.length === 0) return null

  return (
    <div className="flex flex-col gap-1.5">
      {rows.map((horseId) => {
        const horse = horseMap.get(horseId)!
        const level = state.ownership[horseId].raceLevel
        const name = text(horse.name)
        return (
          <div key={horseId} className="flex flex-wrap gap-1.5">
            {level < 4 && (
              <Button
                onClick={() => prepareForRace(playerId, horseId)}
                disabled={state.players[playerId].money < horse.racePreparationPrice}
                variant="secondary"
                size="small"
                className="justify-start text-left text-neutral-300"
              >
                {t('action.prepareRace', { name, price: money(horse.racePreparationPrice) })}
              </Button>
            )}
            {level === 4 && (
              <Button
                onClick={() => prepareForSeasonalRace(playerId, horseId)}
                disabled={state.players[playerId].money < seasonalRacePreparationPrice(horseId)}
                variant="secondary"
                size="small"
                className="justify-start text-left text-neutral-300"
              >
                {t('action.prepareSeasonal', {
                  name,
                  price: money(seasonalRacePreparationPrice(horseId)),
                })}
              </Button>
            )}
            {level > 0 && (
              <Button
                onClick={() => sellRacePreparation(playerId, horseId)}
                variant="secondary"
                size="small"
                className="justify-start text-left text-neutral-300"
              >
                {t('action.sellRacePrep', {
                  name,
                  refund: money(
                    Math.floor(
                      (level === 5
                        ? seasonalRacePreparationPrice(horseId)
                        : horse.racePreparationPrice) * 0.5,
                    ),
                  ),
                })}
              </Button>
            )}
          </div>
        )
      })}
    </div>
  )
}

export function ActionPanel({ state }: { state: GameState }) {
  const { t, text, money } = useI18n()
  const game = useGame()
  const [bidAmount, setBidAmount] = useState('')

  const phase = state.phase

  if (phase.type === 'lobby') return null

  if (phase.type === 'gameOver') {
    const winner = state.players[phase.winnerId]
    const rematch = () =>
      game.newGame(
        Object.values(state.players).map(({ id, name, color, isBot }) => ({
          id,
          name,
          color,
          isBot,
        })),
      )
    return (
      <div className={`${panel} items-center text-center`}>
        <p className={title}>🏆 {t('action.gameOver', { name: winner.name })}</p>
        <Button onClick={rematch}>{t('action.newGame')}</Button>
      </div>
    )
  }

  // A bot's move: nothing for anyone to press until it's done.
  const activeId = activePlayerId(phase)
  if (activeId && state.players[activeId].isBot) {
    return (
      <div className={panel}>
        <p className={subtitle}>
          {t('action.botThinking', { name: state.players[activeId].name })}
        </p>
      </div>
    )
  }

  if (phase.type === 'awaitingRoll') {
    const player = state.players[phase.playerId]
    const canUseCard = player.disqualified && player.heldCards.includes('cancel-disqualification')
    if (!canUseCard) return null
    return (
      <div className={panel}>
        <Button onClick={() => game.playHeldCard(phase.playerId)} variant="secondary">
          {t('action.useCard')}
        </Button>
      </div>
    )
  }

  if (phase.type === 'awaitingPurchase') {
    const price = ownableBuyPrice(phase.spaceId)
    const player = state.players[phase.playerId]
    const name = spaceName(phase.spaceId, text)
    return (
      <div className={panel}>
        <p className={title}>{t('action.purchaseTitle', { name })}</p>
        <p className={subtitle}>{t('action.purchasePrice', { price: money(price) })}</p>
        <div className="flex gap-2">
          <Button onClick={() => game.buySpace(phase.playerId)} disabled={player.money < price}>
            {t('action.buy')}
          </Button>
          <Button onClick={() => game.declinePurchase()} variant="secondary">
            {t('action.decline')}
          </Button>
        </div>
      </div>
    )
  }

  if (phase.type === 'auction') {
    const name = spaceName(phase.spaceId, text)
    const bidder = state.players[phase.currentBidderId]
    const highBidderName = phase.highBidderId ? state.players[phase.highBidderId].name : null
    return (
      <div className={panel}>
        <p className={title}>{t('action.auctionTitle', { name })}</p>
        <p className={subtitle}>
          {highBidderName
            ? t('action.auctionHighBid', { amount: money(phase.highBid), name: highBidderName })
            : t('action.auctionNoBid')}
        </p>
        <p className="text-sm text-neutral-200">
          {t('action.currentBidder', { name: bidder.name })}
        </p>
        <div className="flex gap-2">
          <Input
            type="number"
            min={phase.highBid + 1}
            value={bidAmount}
            onChange={(e) => setBidAmount(e.target.value)}
            placeholder={t('action.bidAmount')}
            size="small"
            cover="fit"
            className="w-28"
          />
          <Button
            onClick={() => {
              game.placeBid(phase.currentBidderId, Number(bidAmount))
              setBidAmount('')
            }}
            disabled={!(Number(bidAmount) > phase.highBid && Number(bidAmount) <= bidder.money)}
          >
            {t('action.placeBid')}
          </Button>
          <Button onClick={() => game.passAuction(phase.currentBidderId)} variant="secondary">
            {t('action.pass')}
          </Button>
        </div>
      </div>
    )
  }

  if (phase.type === 'debt') {
    const debtor = state.players[phase.debtorId]
    const creditorName = phase.creditorId === 'bank' ? null : state.players[phase.creditorId].name
    const assets = ownedBy(state, phase.debtorId)

    return (
      <div className={panel}>
        <p className={title}>{t('action.debtTitle', { amount: money(phase.amount) })}</p>
        <p className={subtitle}>
          {creditorName ? t('action.debtTo', { name: creditorName }) : t('action.debtToBank')}
        </p>

        <div className="flex flex-col gap-1.5">
          {assets.map((id) => {
            const ownership = state.ownership[id]
            const name = spaceName(id, text)
            if (horseMap.has(id as HorseId) && ownership.raceLevel > 0) {
              return (
                <Button
                  key={id}
                  onClick={() => game.sellRacePreparation(phase.debtorId, id as HorseId)}
                  variant="secondary"
                  size="small"
                  className="justify-start text-left text-neutral-300"
                >
                  {t('action.sellPreparationToRaiseCash', { name })}
                </Button>
              )
            }
            if (!ownership.mortgaged) {
              return (
                <Button
                  key={id}
                  onClick={() => game.mortgageSpace(phase.debtorId, id)}
                  variant="secondary"
                  size="small"
                  className="justify-start text-left text-neutral-300"
                >
                  {t('action.mortgageToRaiseCash', { name })}
                </Button>
              )
            }
            return null
          })}
        </div>

        <div className="flex gap-2">
          <Button onClick={() => game.payDebt()} disabled={debtor.money < phase.amount}>
            {t('action.payDebt')}
          </Button>
          <Button onClick={() => game.declareBankruptcy()} variant="destructive">
            {t('action.bankrupt')}
          </Button>
        </div>
      </div>
    )
  }

  if (phase.type === 'trade')
    return <TradeOfferDialog key={JSON.stringify(phase.offer)} state={state} />

  // awaitingEndTurn
  return (
    <div className={panel}>
      <RacePrepControls state={state} playerId={phase.playerId} />
      <Button onClick={() => game.endTurn()}>{t('action.endTurn')}</Button>
    </div>
  )
}

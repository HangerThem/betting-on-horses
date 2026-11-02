#!/usr/bin/env bun
/**
 * Multi-pass balance search over the economy's main levers: starting money, the Start-pass
 * bonus, and a payment/income scale applied uniformly to every finance card. Runs the bot
 * autoplay simulator across many seeds and player counts per candidate, scores each one on
 * completion rate, how close games land to a target length, and win-rate fairness across
 * starting seats, then narrows the search around the best candidate over a few passes.
 *
 * This only searches RulesConfig + a finance-card scale factor; horse/coach/utility prices
 * are fixed data governed by their own pricing rule (see data/horses.ts), not part of this search.
 */
import { financeCardMap } from '../data/finance'
import type { RulesConfig } from '../game/gameState'
import { simulateGame, type SimulationResult } from '../game/simulate'

const PLAYER_COUNTS = [2, 3, 4]
const SEEDS_PER_CELL = 10
const EVAL_MAX_STEPS = 15000
const TARGET_MEDIAN_TURNS = 200

// --- Finance card scaling, reset from the pristine original data on every trial -----------

interface AmountSnapshot {
  single?: number
  actions?: number[]
}

const originalAmounts = new Map<string, AmountSnapshot>()
for (const card of financeCardMap.values()) {
  if ('actions' in card) {
    originalAmounts.set(card.id, { actions: card.actions.map((a) => a.amount) })
  } else {
    originalAmounts.set(card.id, { single: card.amount })
  }
}

function applyFinanceScale(paymentScale: number, incomeScale: number): void {
  for (const card of financeCardMap.values()) {
    const snapshot = originalAmounts.get(card.id)
    if (!snapshot) continue

    if ('actions' in card) {
      card.actions.forEach((action, i) => {
        const scale = action.type === 'income' ? incomeScale : paymentScale
        ;(action as { amount: number }).amount = Math.round(snapshot.actions![i] * scale)
      })
    } else {
      const scale = card.type === 'income' ? incomeScale : paymentScale
      ;(card as { amount: number }).amount = Math.round(snapshot.single! * scale)
    }
  }
}

// --- Candidates and scoring -----------------------------------------------------------------

interface Candidate {
  startingMoney: number
  passStartBonus: number
  paymentScale: number
  incomeScale: number
}

interface CandidateScore {
  candidate: Candidate
  cost: number
  completionRate: number
  medianTurns: number
  seatStdDev: number
  errorCount: number
  games: number
}

function seatFairness(results: readonly SimulationResult[], playerCount: number): number {
  const finished = results.filter((r) => r.completed && r.playerCount === playerCount)
  if (finished.length === 0) return 0

  const seats = Array.from({ length: playerCount }, (_, i) => `p${i + 1}`)
  const winsBySeat = new Map<string, number>()
  for (const r of finished) {
    if (r.winnerId) winsBySeat.set(r.winnerId, (winsBySeat.get(r.winnerId) ?? 0) + 1)
  }

  const fairRate = 1 / playerCount
  const variance =
    seats.reduce((sum, seat) => {
      const rate = (winsBySeat.get(seat) ?? 0) / finished.length
      return sum + (rate - fairRate) ** 2
    }, 0) / playerCount
  return Math.sqrt(variance)
}

function evaluate(
  candidate: Candidate,
  baseSeed: number,
  seedsPerCell = SEEDS_PER_CELL,
): CandidateScore {
  applyFinanceScale(candidate.paymentScale, candidate.incomeScale)
  const config: RulesConfig = {
    startingMoney: candidate.startingMoney,
    passStartBonus: candidate.passStartBonus,
    auctionOnDecline: true,
  }

  const results: SimulationResult[] = []
  let seedOffset = 0
  for (const playerCount of PLAYER_COUNTS) {
    for (let i = 0; i < seedsPerCell; i++) {
      results.push(
        simulateGame({
          seed: baseSeed + seedOffset,
          playerCount,
          config,
          maxSteps: EVAL_MAX_STEPS,
        }),
      )
      seedOffset++
    }
  }

  const errorCount = results.filter((r) => r.error).length
  const finished = results.filter((r) => r.completed)
  const completionRate = finished.length / results.length

  const turns = finished.map((r) => r.turnsEnded).toSorted((a, b) => a - b)
  const medianTurns = turns.length > 0 ? turns[Math.floor(turns.length / 2)] : EVAL_MAX_STEPS

  const seatStdDev =
    PLAYER_COUNTS.reduce((sum, pc) => sum + seatFairness(results, pc), 0) / PLAYER_COUNTS.length

  const cost =
    (1 - completionRate) * 1000 +
    Math.abs(medianTurns - TARGET_MEDIAN_TURNS) * 0.5 +
    seatStdDev * 200 +
    (errorCount > 0 ? 1_000_000 : 0)

  return {
    candidate,
    cost,
    completionRate,
    medianTurns,
    seatStdDev,
    errorCount,
    games: results.length,
  }
}

function cartesian(
  startingMoneyOptions: readonly number[],
  passStartBonusOptions: readonly number[],
  paymentScaleOptions: readonly number[],
  incomeScaleOptions: readonly number[],
): Candidate[] {
  const candidates: Candidate[] = []
  for (const startingMoney of startingMoneyOptions) {
    for (const passStartBonus of passStartBonusOptions) {
      for (const paymentScale of paymentScaleOptions) {
        for (const incomeScale of incomeScaleOptions) {
          candidates.push({ startingMoney, passStartBonus, paymentScale, incomeScale })
        }
      }
    }
  }
  return candidates
}

function describe(c: Candidate): string {
  return `startingMoney=${c.startingMoney} passStartBonus=${c.passStartBonus} paymentScale=${c.paymentScale} incomeScale=${c.incomeScale}`
}

function runPass(label: string, candidates: Candidate[], baseSeed: number): CandidateScore[] {
  console.log(`\n=== ${label}: evaluating ${candidates.length} candidates ===`)
  const scored = candidates.map((c) => evaluate(c, baseSeed))
  scored.sort((a, b) => a.cost - b.cost)

  for (const s of scored.slice(0, 5)) {
    console.log(
      `  cost=${s.cost.toFixed(1)} completion=${(s.completionRate * 100).toFixed(0)}% ` +
        `medianTurns=${s.medianTurns} seatStdDev=${s.seatStdDev.toFixed(3)} errors=${s.errorCount} | ${describe(s.candidate)}`,
    )
  }
  return scored
}

function around(center: number, factors: readonly number[]): number[] {
  return [...new Set(factors.map((f) => Math.max(1, Math.round(center * f))))]
}

function main() {
  // Pass 1: coarse sweep across a wide, round-number range for every lever.
  const pass1 = runPass(
    'Pass 1 (coarse)',
    cartesian([6000, 10000, 15000, 20000], [1000, 2000, 3000, 4000], [1, 2, 3], [0.5, 1, 1.5]),
    1,
  )
  const best1 = pass1[0].candidate

  // Pass 2: refine around pass 1's winner with a finer grid.
  const pass2 = runPass(
    'Pass 2 (refine)',
    cartesian(
      around(best1.startingMoney, [0.7, 0.85, 1, 1.15, 1.3]),
      around(best1.passStartBonus, [0.6, 0.8, 1, 1.2, 1.4]),
      around(best1.paymentScale, [0.75, 1, 1.25]),
      around(best1.incomeScale, [0.75, 1, 1.25]),
    ),
    1001,
  )
  const best2 = pass2[0].candidate

  // Pass 3: validate the refined winner (and runner-up) against a much larger sample.
  const finalists = [
    ...new Map([pass2[0], pass2[1]].map((s) => [describe(s.candidate), s.candidate])).values(),
  ]
  console.log(`\n=== Pass 3 (validation, ${SEEDS_PER_CELL * 4} seeds/cell) ===`)
  const validated = finalists
    .map((c) => evaluate(c, 5000, SEEDS_PER_CELL * 4))
    .toSorted((a, b) => a.cost - b.cost)
  for (const s of validated) {
    console.log(
      `  cost=${s.cost.toFixed(1)} completion=${(s.completionRate * 100).toFixed(0)}% ` +
        `medianTurns=${s.medianTurns} seatStdDev=${s.seatStdDev.toFixed(3)} errors=${s.errorCount} games=${s.games} | ${describe(s.candidate)}`,
    )
  }

  const winner = validated[0].candidate
  console.log(`\n=== Recommended values ===`)
  console.log(describe(winner))
  console.log(`(pass 2 winner was ${describe(best2)})`)
}

main()

#!/usr/bin/env bun
import { simulateGame, type SimulationResult } from '../game/simulate'

interface AutoplayArgs {
  games: number
  players: number
  seed: number
  maxSteps: number
}

function parseArgs(argv: readonly string[]): AutoplayArgs {
  const args: AutoplayArgs = {
    games: 500,
    players: 4,
    seed: Date.now(),
    maxSteps: 20000,
  }

  for (let i = 0; i < argv.length; i++) {
    const token = argv[i]
    const [flag, inlineValue] = token.split('=')
    const value = inlineValue ?? argv[++i]
    if (value === undefined) {
      throw new Error(`Missing value for ${flag}`)
    }

    switch (flag) {
      case '--games':
        args.games = Number(value)
        break
      case '--players':
        args.players = Number(value)
        break
      case '--seed':
        args.seed = Number(value)
        break
      case '--max-steps':
        args.maxSteps = Number(value)
        break
      default:
        throw new Error(`Unknown argument: ${flag}`)
    }
  }

  return args
}

function percentile(sorted: readonly number[], p: number): number {
  if (sorted.length === 0) return 0
  const index = Math.min(sorted.length - 1, Math.floor(p * sorted.length))
  return sorted[index]
}

function report(results: readonly SimulationResult[], games: number): number {
  const errored = results.filter((r) => r.error)
  const stuck = results.filter((r) => !r.completed && !r.error)
  const finished = results.filter((r) => r.completed)
  const turnCounts = finished.map((r) => r.turnsEnded).toSorted((a, b) => a - b)

  const winsBySeat = new Map<string, number>()
  for (const result of finished) {
    if (!result.winnerId) continue
    const seat = result.winnerId
    winsBySeat.set(seat, (winsBySeat.get(seat) ?? 0) + 1)
  }

  console.log(`Completed: ${finished.length}/${games}`)
  console.log(`Hit the step cap without finishing: ${stuck.length}`)
  console.log(`Threw an error: ${errored.length}`)

  if (turnCounts.length > 0) {
    console.log('')
    console.log('Turns to finish a game:')
    console.log(`  min:    ${turnCounts[0]}`)
    console.log(`  median: ${percentile(turnCounts, 0.5)}`)
    console.log(`  p90:    ${percentile(turnCounts, 0.9)}`)
    console.log(`  max:    ${turnCounts[turnCounts.length - 1]}`)
  }

  if (winsBySeat.size > 0) {
    console.log('')
    console.log('Win rate by starting seat (checks for first-move advantage):')
    for (const seat of [...winsBySeat.keys()].toSorted()) {
      const wins = winsBySeat.get(seat) ?? 0
      console.log(
        `  ${seat}: ${wins}/${finished.length} (${((wins / finished.length) * 100).toFixed(1)}%)`,
      )
    }
  }

  if (stuck.length > 0) {
    console.log('')
    console.log(`Stuck game seeds (hit the step cap): ${stuck.map((r) => r.seed).join(', ')}`)
  }

  if (errored.length > 0) {
    console.log('')
    console.log('Errors:')
    for (const result of errored.slice(0, 10)) {
      console.log(
        `  seed=${result.seed} step=${result.error!.step} phase=${result.error!.phase.type}: ${result.error!.message}`,
      )
    }
    if (errored.length > 10) {
      console.log(`  ...and ${errored.length - 10} more`)
    }
  }

  return errored.length > 0 || stuck.length > 0 ? 1 : 0
}

function main() {
  const { games, players, seed, maxSteps } = parseArgs(process.argv.slice(2))
  console.log(`Running ${games} games with ${players} players each (base seed ${seed})...`)
  console.log('')

  const results = Array.from({ length: games }, (_, i) =>
    simulateGame({ seed: seed + i, playerCount: players, maxSteps }),
  )

  const exitCode = report(results, games)
  process.exit(exitCode)
}

main()

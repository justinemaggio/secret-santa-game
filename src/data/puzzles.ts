import players from '../generated/players.json'
import type { PlayerSummary, Puzzle } from '../core/types.ts'

export const PLAYERS: PlayerSummary[] = players

/** Une grille par fichier, chargée seulement quand le joueur est choisi. */
const loaders = import.meta.glob<Puzzle>('../generated/puzzles/*.json', { import: 'default' })
const cache = new Map<string, Promise<Puzzle>>()

export function loadPuzzle(playerId: string): Promise<Puzzle> {
  let promise = cache.get(playerId)
  if (!promise) {
    const loader = loaders[`../generated/puzzles/${playerId}.json`]
    promise = loader ? loader() : Promise.reject(new Error(`Aucune grille pour « ${playerId} »`))
    cache.set(playerId, promise)
  }
  return promise
}

import type { Puzzle } from '../../core/types.ts'
import { readStorage, writeStorage } from '../../lib/storage.ts'
import { NO_HINTS, type Entries, type Hints } from '../crossword/crosswordState.ts'
import type { Slots } from '../mystery/mysteryState.ts'

export interface Progress {
  entries: Entries
  hints: Hints
  slots: Slots
}

interface SavedProgress extends Progress {
  /** Si la grille a été régénérée depuis, l'ancienne progression est ignorée. */
  signature: string
}

const storageKey = (playerId: string) => `progress:${playerId}`

function isSavedProgress(value: unknown): value is SavedProgress {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Record<string, unknown>
  return typeof v.signature === 'string' && typeof v.entries === 'object' && v.entries !== null && Array.isArray(v.slots)
}

export function loadProgress(playerId: string, puzzle: Puzzle): Progress | null {
  const saved = readStorage(storageKey(playerId))
  const length = puzzle.mystery.segments.join('').length
  if (!isSavedProgress(saved) || saved.signature !== puzzle.signature || saved.slots.length !== length) return null
  // `hints` peut manquer dans une sauvegarde antérieure à l'ajout des indices.
  return { entries: saved.entries, hints: saved.hints ?? NO_HINTS, slots: saved.slots }
}

export function saveProgress(playerId: string, puzzle: Puzzle, progress: Progress): void {
  writeStorage(storageKey(playerId), { signature: puzzle.signature, ...progress } satisfies SavedProgress)
}

import type { Direction, Position, Puzzle, PuzzleWord } from '../../core/types.ts'

export const cellKey = ({ row, col }: Position) => `${row},${col}`

export interface CellInfo extends Position {
  key: string
  answer: string
  /** Numéro affiché si un mot commence ici. */
  number?: number
  /** Identifiants des mots qui passent par cette case. */
  across?: string
  down?: string
}

/** Vue indexée d'une grille, calculée une fois pour toutes. */
export interface PuzzleModel {
  puzzle: Puzzle
  cells: Map<string, CellInfo>
  /** Mots dans l'ordre des numéros. */
  words: PuzzleWord[]
  wordById: Map<string, PuzzleWord>
  /** Clés des cases de chaque mot, dans l'ordre de lecture. */
  cellsOfWord: Map<string, string[]>
}

export function buildModel(puzzle: Puzzle): PuzzleModel {
  const cells = new Map<string, CellInfo>()
  const cellsOfWord = new Map<string, string[]>()

  for (const word of puzzle.words) {
    const keys: string[] = []
    for (let i = 0; i < word.answer.length; i++) {
      const position = {
        row: word.row + (word.direction === 'down' ? i : 0),
        col: word.col + (word.direction === 'across' ? i : 0),
      }
      const key = cellKey(position)
      const cell = cells.get(key) ?? { ...position, key, answer: word.answer[i]! }
      cell[word.direction] = word.id
      if (i === 0) cell.number = word.number
      cells.set(key, cell)
      keys.push(key)
    }
    cellsOfWord.set(word.id, keys)
  }

  return {
    puzzle,
    cells,
    // Ordre de navigation : 1, 2, 3… quel que soit le sens (horizontal avant vertical à numéro égal).
    words: [...puzzle.words].sort((a, b) => a.number - b.number || (a.direction === 'across' ? -1 : 1)),
    wordById: new Map(puzzle.words.map((w) => [w.id, w])),
    cellsOfWord,
  }
}

export const otherDirection = (direction: Direction): Direction => (direction === 'across' ? 'down' : 'across')

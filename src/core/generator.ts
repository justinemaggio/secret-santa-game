import { createRandom, hashString, shuffled, type Random } from './random.ts'
import type { Direction, Position, Puzzle, PuzzleWord } from './types.ts'

/** Mot de la banque, réponse déjà normalisée en lettres A-Z. */
export interface BankWord {
  answer: string
  clue: string
}

export interface MysteryName {
  display: string
  segments: string[]
}

export interface GeneratorOptions {
  /** Dimensions maximales de la grille (en cases), pensées pour un écran de téléphone. */
  maxWidth: number
  maxHeight: number
  /** Nombre de mots visé, et minimum en dessous duquel une grille est rejetée. */
  targetWords: number
  minWords: number
  /** Nombre de grilles candidates construites ; la meilleure est retenue. */
  attempts: number
}

export const DEFAULT_GENERATOR_OPTIONS: GeneratorOptions = {
  maxWidth: 12,
  maxHeight: 13,
  targetWords: 10,
  minWords: 10,
  attempts: 120,
}

const STEP: Record<Direction, Position> = {
  across: { row: 0, col: 1 },
  down: { row: 1, col: 0 },
}

const perpendicular = (direction: Direction): Direction => (direction === 'across' ? 'down' : 'across')
const cellKey = (row: number, col: number) => `${row},${col}`

interface PlacedWord extends BankWord {
  row: number
  col: number
  direction: Direction
}

interface GridCell extends Position {
  letter: string
  /** Index (dans Layout.words) des mots qui passent par cette case. */
  across?: number
  down?: number
}

interface Bounds {
  minRow: number
  maxRow: number
  minCol: number
  maxCol: number
}

interface Placement {
  word: BankWord
  row: number
  col: number
  direction: Direction
  crossings: number
}

const area = (b: Bounds) => (b.maxRow - b.minRow + 1) * (b.maxCol - b.minCol + 1)

/** Grille en cours de construction. */
class Layout {
  readonly words: PlacedWord[] = []
  readonly cells = new Map<string, GridCell>()
  bounds: Bounds | null = null
  private readonly options: GeneratorOptions

  constructor(options: GeneratorOptions) {
    this.options = options
  }

  /** Bornes de la grille si l'on y ajoutait ce mot. */
  boundsWith(answer: string, row: number, col: number, direction: Direction): Bounds {
    const step = STEP[direction]
    const endRow = row + step.row * (answer.length - 1)
    const endCol = col + step.col * (answer.length - 1)
    const b = this.bounds ?? { minRow: row, maxRow: endRow, minCol: col, maxCol: endCol }
    return {
      minRow: Math.min(b.minRow, row),
      maxRow: Math.max(b.maxRow, endRow),
      minCol: Math.min(b.minCol, col),
      maxCol: Math.max(b.maxCol, endCol),
    }
  }

  /**
   * Nombre de croisements si le mot peut être posé à cet endroit, `null` sinon.
   * Règles : lettres identiques aux croisements, pas de mot collé à un autre, grille dans les bornes.
   */
  crossingsFor(answer: string, row: number, col: number, direction: Direction): number | null {
    const step = STEP[direction]
    const side = STEP[perpendicular(direction)]
    const length = answer.length

    if (this.cells.has(cellKey(row - step.row, col - step.col))) return null
    if (this.cells.has(cellKey(row + step.row * length, col + step.col * length))) return null

    const bounds = this.boundsWith(answer, row, col, direction)
    if (bounds.maxCol - bounds.minCol + 1 > this.options.maxWidth) return null
    if (bounds.maxRow - bounds.minRow + 1 > this.options.maxHeight) return null

    let crossings = 0
    for (let i = 0; i < length; i++) {
      const r = row + step.row * i
      const c = col + step.col * i
      const cell = this.cells.get(cellKey(r, c))
      if (cell) {
        if (cell.letter !== answer[i] || cell[direction] !== undefined) return null
        crossings++
      } else if (
        this.cells.has(cellKey(r + side.row, c + side.col)) ||
        this.cells.has(cellKey(r - side.row, c - side.col))
      ) {
        return null
      }
    }
    return crossings
  }

  place({ word, row, col, direction }: Omit<Placement, 'crossings'>): void {
    const index = this.words.length
    const step = STEP[direction]
    this.words.push({ ...word, row, col, direction })
    this.bounds = this.boundsWith(word.answer, row, col, direction)

    for (let i = 0; i < word.answer.length; i++) {
      const r = row + step.row * i
      const c = col + step.col * i
      const key = cellKey(r, c)
      const cell = this.cells.get(key) ?? { row: r, col: c, letter: word.answer[i]! }
      cell[direction] = index
      this.cells.set(key, cell)
    }
  }

  /** Toutes les positions où le mot croise au moins un mot déjà posé. */
  placementsFor(word: BankWord): Placement[] {
    const placements: Placement[] = []
    for (const cell of this.cells.values()) {
      const direction: Direction = cell.across === undefined ? 'across' : 'down'
      if (cell.across !== undefined && cell.down !== undefined) continue
      const step = STEP[direction]

      for (let i = 0; i < word.answer.length; i++) {
        if (word.answer[i] !== cell.letter) continue
        const row = cell.row - step.row * i
        const col = cell.col - step.col * i
        const crossings = this.crossingsFor(word.answer, row, col, direction)
        if (crossings) placements.push({ word, row, col, direction, crossings })
      }
    }
    return placements
  }

  crossingCount(): number {
    let count = 0
    for (const cell of this.cells.values()) if (cell.across !== undefined && cell.down !== undefined) count++
    return count
  }
}

function countLetters(letters: Iterable<string>): Map<string, number> {
  const counts = new Map<string, number>()
  for (const letter of letters) counts.set(letter, (counts.get(letter) ?? 0) + 1)
  return counts
}

/** Lettres du prénom mystère qui manquent encore dans la grille. */
function letterDeficit(layout: Layout, needed: Map<string, number>): Map<string, number> {
  const available = countLetters([...layout.cells.values()].map((cell) => cell.letter))
  const deficit = new Map<string, number>()
  for (const [letter, count] of needed) {
    const missing = count - (available.get(letter) ?? 0)
    if (missing > 0) deficit.set(letter, missing)
  }
  return deficit
}

/** Nombre de lettres manquantes qu'apporterait ce placement. */
function deficitCovered(layout: Layout, placement: Placement, deficit: Map<string, number>): number {
  if (deficit.size === 0) return 0
  const remaining = new Map(deficit)
  const step = STEP[placement.direction]
  let covered = 0
  for (let i = 0; i < placement.word.answer.length; i++) {
    if (layout.cells.has(cellKey(placement.row + step.row * i, placement.col + step.col * i))) continue
    const letter = placement.word.answer[i]!
    const missing = remaining.get(letter) ?? 0
    if (missing > 0) {
      remaining.set(letter, missing - 1)
      covered++
    }
  }
  return covered
}

function buildLayout(bank: BankWord[], needed: Map<string, number>, random: Random, options: GeneratorOptions) {
  const layout = new Layout(options)
  const pool = shuffled(bank, random)

  const firstIndex = pool.findIndex((w) => w.answer.length >= 5 && w.answer.length <= options.maxWidth)
  if (firstIndex === -1) return layout
  const [first] = pool.splice(firstIndex, 1)
  layout.place({ word: first!, row: 0, col: 0, direction: 'across' })

  while (layout.words.length < options.targetWords) {
    const deficit = letterDeficit(layout, needed)
    const currentArea = area(layout.bounds!)
    let best: { placement: Placement; score: number } | null = null

    for (const word of pool) {
      for (const placement of layout.placementsFor(word)) {
        const growth = area(layout.boundsWith(word.answer, placement.row, placement.col, placement.direction)) - currentArea
        const score =
          placement.crossings * 3 + deficitCovered(layout, placement, deficit) * 4 - growth * 0.12 + random() * 3
        if (!best || score > best.score) best = { placement, score }
      }
    }

    if (!best) break
    layout.place(best.placement)
    pool.splice(pool.indexOf(best.placement.word), 1)
  }

  return layout
}

/**
 * Choisit une case par lettre du prénom. Un mot peut contenir plusieurs cases colorées,
 * mais on les répartit autant que possible. Retourne `null` s'il manque des lettres.
 */
function pickHighlights(layout: Layout, letters: string[], random: Random): GridCell[] | null {
  const used = new Set<GridCell>()
  const wordUsage = new Map<number, number>()
  const usageOf = (cell: GridCell) => (wordUsage.get(cell.across ?? -1) ?? 0) + (wordUsage.get(cell.down ?? -1) ?? 0)
  const cells = [...layout.cells.values()]
  const picked: GridCell[] = new Array(letters.length)

  for (const index of shuffled([...letters.keys()], random)) {
    const candidates = shuffled(
      cells.filter((cell) => cell.letter === letters[index] && !used.has(cell)),
      random,
    )
    if (candidates.length === 0) return null
    const choice = candidates.reduce((best, cell) => (usageOf(cell) < usageOf(best) ? cell : best))

    used.add(choice)
    for (const wordIndex of [choice.across, choice.down]) {
      if (wordIndex !== undefined) wordUsage.set(wordIndex, (wordUsage.get(wordIndex) ?? 0) + 1)
    }
    picked[index] = choice
  }
  return picked
}

function scoreLayout(layout: Layout, highlights: GridCell[]): number {
  const wordsWithHighlight = new Set(highlights.flatMap((cell) => [cell.across, cell.down]).filter((i) => i !== undefined))
  return layout.words.length * 3 + layout.crossingCount() * 2 + wordsWithHighlight.size * 2 - area(layout.bounds!) * 0.08
}

/** Convertit la grille construite en puzzle : coordonnées à partir de 0, numérotation classique. */
function toPuzzle(layout: Layout, highlights: GridCell[], mystery: MysteryName): Puzzle {
  const { minRow, minCol, maxRow, maxCol } = layout.bounds!

  const starts = [...new Set(layout.words.map((w) => cellKey(w.row, w.col)))]
    .map((key) => key.split(',').map(Number) as [number, number])
    .sort(([r1, c1], [r2, c2]) => r1 - r2 || c1 - c2)
  const numberOf = new Map(starts.map(([r, c], i) => [cellKey(r, c), i + 1]))

  const words: PuzzleWord[] = layout.words
    .map((w) => {
      const number = numberOf.get(cellKey(w.row, w.col))!
      return {
        id: `${number}-${w.direction}`,
        number,
        direction: w.direction,
        row: w.row - minRow,
        col: w.col - minCol,
        answer: w.answer,
        clue: w.clue,
      }
    })
    .sort((a, b) => (a.direction === b.direction ? a.number - b.number : a.direction === 'across' ? -1 : 1))

  const highlightPositions = highlights.map((cell) => ({ row: cell.row - minRow, col: cell.col - minCol }))

  return {
    signature: hashString(JSON.stringify([words, highlightPositions])).toString(36),
    width: maxCol - minCol + 1,
    height: maxRow - minRow + 1,
    words,
    highlights: highlightPositions,
    mystery,
  }
}

/**
 * Génère une grille de mots croisés dont certaines cases contiennent les lettres du prénom mystère.
 * Déterministe : même banque, même prénom, même graine ⇒ même grille.
 */
export function generatePuzzle(
  bank: BankWord[],
  mystery: MysteryName,
  seed: string,
  options: GeneratorOptions = DEFAULT_GENERATOR_OPTIONS,
): Puzzle | null {
  const letters = mystery.segments.join('').split('')
  const needed = countLetters(letters)
  const random = createRandom(seed)
  let best: { layout: Layout; highlights: GridCell[]; score: number } | null = null

  for (let attempt = 0; attempt < options.attempts; attempt++) {
    const layout = buildLayout(bank, needed, random, options)
    if (layout.words.length < options.minWords) continue

    const highlights = pickHighlights(layout, letters, random)
    if (!highlights) continue

    const score = scoreLayout(layout, highlights)
    if (!best || score > best.score) best = { layout, highlights, score }
  }

  return best && toPuzzle(best.layout, best.highlights, mystery)
}

/**
 * Lettres présentes dans moins de `minWords` mots de la banque : la grille fonctionne,
 * mais ces lettres reviennent toujours dans les mêmes mots (moins de variété).
 */
export function rareLetters(bank: BankWord[], letters: Iterable<string>, minWords = 2): Map<string, string[]> {
  const rare = new Map<string, string[]>()
  for (const letter of new Set(letters)) {
    const words = bank.filter((word) => word.answer.includes(letter)).map((word) => word.answer)
    if (words.length < minWords) rare.set(letter, words)
  }
  return rare
}

/** Lettres du prénom absentes de toute la banque de mots (cause d'échec la plus probable). */
export function lettersMissingFromBank(bank: BankWord[], segments: string[]): string[] {
  const available = new Set(bank.flatMap((word) => word.answer.split('')))
  return [...new Set(segments.join(''))].filter((letter) => !available.has(letter))
}

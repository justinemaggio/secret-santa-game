import type { Direction } from '../../core/types.ts'
import { otherDirection, type PuzzleModel } from './model.ts'

export type Entries = Record<string, string>

export interface Cursor {
  cellKey: string
  direction: Direction
}

/** Dernier mot complété : déclenche l'animation de réussite ou d'erreur. */
export interface WordFeedback {
  /** Incrémenté à chaque nouveau retour, pour rejouer l'animation. */
  seq: number
  solved: string[]
  wrong: string[]
  /** Un mot vient d'être raté pour la 2e fois et il reste des indices : on en propose un. */
  suggestHint: boolean
}

export interface Hints {
  /** Cases révélées par un indice : affichées à part et non modifiables. */
  cells: string[]
  /** Nombre d'indices utilisés par mot. */
  usedByWord: Record<string, number>
}

export interface CrosswordState {
  entries: Entries
  hints: Hints
  cursor: Cursor
  feedback: WordFeedback | null
  /** Nombre de fois où chaque mot a été complété faux depuis le dernier indice (non sauvegardé). */
  wrongAttempts: Record<string, number>
  /**
   * Lettres déjà en place à la fin d'un mot validé avant d'avoir été tapées en entier
   * (ex. le E de GLACE, venu de CHEMINÉE). Si on les tape juste après, elles sont ignorées
   * au lieu d'atterrir dans le mot suivant. Vidé par toute autre action.
   */
  echo: string[]
}

export type CrosswordAction =
  | { type: 'select-cell'; cellKey: string }
  | { type: 'select-word'; wordId: string }
  | { type: 'step-word'; delta: 1 | -1 }
  | { type: 'type-letter'; letter: string }
  | { type: 'erase' }
  /** `random` (entre 0 et 1) choisit la lettre révélée : le reducer reste pur et testable. */
  | { type: 'hint'; random: number }
  /** Repart d'une grille vide (lettres, indices et erreurs effacés). */
  | { type: 'reset' }

// --- Lectures dérivées -------------------------------------------------------

export function isWordSolved(model: PuzzleModel, entries: Entries, wordId: string): boolean {
  return model.cellsOfWord.get(wordId)!.every((key) => entries[key] === model.cells.get(key)!.answer)
}

export function isWordFilled(model: PuzzleModel, entries: Entries, wordId: string): boolean {
  return model.cellsOfWord.get(wordId)!.every((key) => entries[key])
}

export function solvedWordIds(model: PuzzleModel, entries: Entries): Set<string> {
  return new Set(model.words.filter((w) => isWordSolved(model, entries, w.id)).map((w) => w.id))
}

/** Cases des mots entièrement remplis mais faux (hors cases déjà validées par un autre mot). */
export function wrongCells(model: PuzzleModel, entries: Entries, locked: Set<string>): Set<string> {
  return new Set(
    model.words
      .filter((w) => isWordFilled(model, entries, w.id) && !isWordSolved(model, entries, w.id))
      .flatMap((w) => model.cellsOfWord.get(w.id)!)
      .filter((key) => !locked.has(key)),
  )
}

/** Cases des mots trouvés. */
export function solvedCells(model: PuzzleModel, solved: Set<string>): Set<string> {
  return new Set([...solved].flatMap((id) => model.cellsOfWord.get(id)!))
}

/** Cases non modifiables : celles des mots trouvés et celles révélées par un indice. */
export function lockedCells(model: PuzzleModel, state: Pick<CrosswordState, 'entries' | 'hints'>): Set<string> {
  const locked = solvedCells(model, solvedWordIds(model, state.entries))
  for (const key of state.hints.cells) locked.add(key)
  return locked
}

/** 2 indices par mot, 1 seul pour les mots de 3 lettres ou moins. */
export function maxHints(model: PuzzleModel, wordId: string): number {
  return model.wordById.get(wordId)!.answer.length <= 3 ? 1 : 2
}

export function hintsLeft(model: PuzzleModel, hints: Hints, wordId: string): number {
  return maxHints(model, wordId) - (hints.usedByWord[wordId] ?? 0)
}

export function totalHintsUsed(hints: Hints): number {
  return Object.values(hints.usedByWord).reduce((sum, used) => sum + used, 0)
}

export function activeWordId(model: PuzzleModel, cursor: Cursor): string {
  const cell = model.cells.get(cursor.cellKey)!
  return (cell[cursor.direction] ?? cell[otherDirection(cursor.direction)])!
}

// --- Construction ------------------------------------------------------------

/** Le curseur se place toujours sur la première lettre du mot. */
function cursorOnWord(model: PuzzleModel, wordId: string): Cursor {
  return { cellKey: model.cellsOfWord.get(wordId)![0]!, direction: model.wordById.get(wordId)!.direction }
}

export const NO_HINTS: Hints = { cells: [], usedByWord: {} }

export function initialState(
  model: PuzzleModel,
  saved: Pick<CrosswordState, 'entries' | 'hints'> = { entries: {}, hints: NO_HINTS },
): CrosswordState {
  const { entries, hints } = saved
  const solved = solvedWordIds(model, entries)
  const firstUnsolved = model.words.find((w) => !solved.has(w.id)) ?? model.words[0]!
  return { entries, hints, cursor: cursorOnWord(model, firstUnsolved.id), feedback: null, wrongAttempts: {}, echo: [] }
}

// --- Transitions -------------------------------------------------------------

/** Mot suivant (ou précédent), en sautant les mots déjà trouvés s'il en reste à trouver. */
function stepWord(model: PuzzleModel, state: CrosswordState, delta: 1 | -1): CrosswordState {
  const solved = solvedWordIds(model, state.entries)
  const allSolved = solved.size === model.words.length
  const current = model.words.findIndex((w) => w.id === activeWordId(model, state.cursor))

  for (let step = 1; step <= model.words.length; step++) {
    const index = (current + delta * step + model.words.length) % model.words.length
    const word = model.words[index]!
    if (allSolved || !solved.has(word.id)) return { ...state, cursor: cursorOnWord(model, word.id) }
  }
  return state
}

/**
 * Toucher une case sélectionne un mot qui la traverse (curseur sur sa première lettre).
 * Sur un croisement du mot en cours, on passe à l'autre mot s'il reste à trouver ;
 * ailleurs, on garde le sens courant en privilégiant un mot pas encore trouvé.
 */
function selectCell(model: PuzzleModel, state: CrosswordState, key: string): CrosswordState {
  const cell = model.cells.get(key)
  if (!cell) return state

  const solved = solvedWordIds(model, state.entries)
  const current = activeWordId(model, state.cursor)
  const candidates = [cell[state.cursor.direction], cell[otherDirection(state.cursor.direction)]].filter(
    (id): id is string => id !== undefined,
  )
  const other = candidates.find((id) => id !== current)

  const wordId = candidates.includes(current)
    ? other && !solved.has(other)
      ? other
      : current
    : (candidates.find((id) => !solved.has(id)) ?? candidates[0]!)
  return { ...state, cursor: cursorOnWord(model, wordId) }
}

/** Mots qui viennent d'être complétés par la saisie dans cette case : justes ou faux. */
function feedbackFor(model: PuzzleModel, state: CrosswordState, entries: Entries, key: string): WordFeedback | null {
  const cell = model.cells.get(key)!
  const filled = [cell.across, cell.down].filter(
    (id): id is string => id !== undefined && isWordFilled(model, entries, id),
  )
  if (filled.length === 0) return null
  return {
    seq: (state.feedback?.seq ?? 0) + 1,
    solved: filled.filter((id) => isWordSolved(model, entries, id)),
    wrong: filled.filter((id) => !isWordSolved(model, entries, id)),
    suggestHint: false,
  }
}

/** Applique un nouveau retour : mémorise le retour et compte les erreurs par mot. */
function withFeedback(model: PuzzleModel, state: CrosswordState, feedback: WordFeedback | null): CrosswordState {
  if (!feedback) return state
  const wrongAttempts = { ...state.wrongAttempts }
  for (const id of feedback.wrong) wrongAttempts[id] = (wrongAttempts[id] ?? 0) + 1
  const suggestHint = feedback.wrong.some((id) => wrongAttempts[id] === 2 && hintsLeft(model, state.hints, id) > 0)
  return { ...state, feedback: { ...feedback, suggestHint }, wrongAttempts }
}

function typeLetter(model: PuzzleModel, state: CrosswordState, letter: string): CrosswordState {
  // Fin du mot précédent retapée machinalement : on l'absorbe.
  if (state.echo[0] === letter) return { ...state, echo: state.echo.slice(1) }
  state = { ...state, echo: [] }

  const wordId = activeWordId(model, state.cursor)
  const keys = model.cellsOfWord.get(wordId)!
  const locked = lockedCells(model, state)
  const index = keys.indexOf(state.cursor.cellKey)
  const moveTo = (cellKey: string | undefined, from: CrosswordState) =>
    cellKey ? { ...from, cursor: { ...from.cursor, cellKey } } : from

  // Case déjà trouvée (croisement) : retaper machinalement la même lettre la « valide » simplement.
  if (locked.has(state.cursor.cellKey) && model.cells.get(state.cursor.cellKey)!.answer === letter) {
    return moveTo(keys[index + 1], state)
  }

  // Sinon on écrit dans la case courante, ou dans la prochaine case libre si elle est verrouillée.
  const target = keys.slice(index).find((key) => !locked.has(key))
  if (!target) return state

  const entries = { ...state.entries, [target]: letter }
  const next = withFeedback(
    model,
    { ...state, entries, cursor: { ...state.cursor, cellKey: target } },
    feedbackFor(model, state, entries, target),
  )

  if (isWordSolved(model, entries, wordId)) {
    const echo = keys.slice(keys.indexOf(target) + 1).map((key) => model.cells.get(key)!.answer)
    return stepWord(model, { ...next, echo }, 1)
  }
  // On s'arrête aussi sur les cases verrouillées, pour que la lettre retapée soit reconnue.
  return moveTo(keys[keys.indexOf(target) + 1], next)
}

function erase(model: PuzzleModel, state: CrosswordState): CrosswordState {
  const keys = model.cellsOfWord.get(activeWordId(model, state.cursor))!
  const locked = lockedCells(model, state)
  const current = state.cursor.cellKey

  // La case courante est remplie : on l'efface sur place. Sinon on recule d'une case.
  const target =
    state.entries[current] && !locked.has(current)
      ? current
      : keys
          .slice(0, keys.indexOf(current))
          .reverse()
          .find((key) => !locked.has(key))
  if (!target) return state

  const { [target]: _removed, ...entries } = state.entries
  return { ...state, entries, cursor: { ...state.cursor, cellKey: target } }
}

/** Révèle une lettre au hasard parmi les cases vides ou fausses du mot actif. */
function revealHint(model: PuzzleModel, state: CrosswordState, random: number): CrosswordState {
  const wordId = activeWordId(model, state.cursor)
  if (hintsLeft(model, state.hints, wordId) <= 0 || isWordSolved(model, state.entries, wordId)) return state

  const keys = model.cellsOfWord.get(wordId)!
  const locked = lockedCells(model, state)
  const answerAt = (key: string) => model.cells.get(key)!.answer
  const candidates = keys.filter((key) => !locked.has(key) && state.entries[key] !== answerAt(key))
  const target = candidates[Math.floor(random * candidates.length)]
  if (!target) return state

  const entries = { ...state.entries, [target]: answerAt(target) }
  const next = withFeedback(
    model,
    {
      ...state,
      entries,
      hints: {
        cells: [...state.hints.cells, target],
        usedByWord: { ...state.hints.usedByWord, [wordId]: (state.hints.usedByWord[wordId] ?? 0) + 1 },
      },
      // L'indice vient d'être utilisé : on repart de zéro avant de le remettre en avant.
      wrongAttempts: { ...state.wrongAttempts, [wordId]: 0 },
    },
    feedbackFor(model, state, entries, target),
  )

  if (isWordSolved(model, entries, wordId)) return stepWord(model, next, 1)
  // Si l'indice tombe sur la case du curseur, on avance pour ne pas l'écraser.
  const after = keys[keys.indexOf(target) + 1]
  return state.cursor.cellKey === target && after ? { ...next, cursor: { ...next.cursor, cellKey: after } } : next
}

export function crosswordReducer(model: PuzzleModel, state: CrosswordState, action: CrosswordAction): CrosswordState {
  if (action.type !== 'type-letter' && state.echo.length > 0) state = { ...state, echo: [] }
  switch (action.type) {
    case 'select-cell':
      return selectCell(model, state, action.cellKey)
    case 'select-word':
      return { ...state, cursor: cursorOnWord(model, action.wordId) }
    case 'step-word':
      return stepWord(model, state, action.delta)
    case 'type-letter':
      return typeLetter(model, state, action.letter)
    case 'erase':
      return erase(model, state)
    case 'hint':
      return revealHint(model, state, action.random)
    case 'reset':
      return initialState(model)
  }
}

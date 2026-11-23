export type Direction = 'across' | 'down'

export interface Position {
  row: number
  col: number
}

export interface PuzzleWord {
  /** Identifiant unique dans la grille, ex. « 3-across ». */
  id: string
  /** Numéro affiché dans la grille. */
  number: number
  direction: Direction
  row: number
  col: number
  /** Réponse en lettres A-Z majuscules. */
  answer: string
  clue: string
}

export interface Puzzle {
  /** Empreinte de la grille : change dès que la grille change, pour invalider une sauvegarde. */
  signature: string
  width: number
  height: number
  words: PuzzleWord[]
  /** Cases colorées, dans l'ordre des lettres du prénom mystère. */
  highlights: Position[]
  mystery: {
    /** Prénom tel qu'il est affiché à la fin, ex. « Jean-Luc ». */
    display: string
    /** Lettres à reconstituer, par segment, ex. ["JEAN", "LUC"]. */
    segments: string[]
  }
}

export interface PlayerSummary {
  id: string
  name: string
}

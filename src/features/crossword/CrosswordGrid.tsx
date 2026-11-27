import type { CSSProperties, ReactNode } from 'react'
import type { Entries, WordFeedback } from './crosswordState.ts'
import type { PuzzleModel } from './model.ts'
import styles from './CrosswordGrid.module.css'

/** Nombre d'étoiles projetées quand un mot est trouvé. */
const BURST_STARS = 12

interface CrosswordGridProps {
  model: PuzzleModel
  entries: Entries
  /** Case sélectionnée et cases du mot actif ; absents une fois la grille terminée. */
  cursorKey?: string
  activeCells?: ReadonlySet<string>
  solvedCells: ReadonlySet<string>
  /** Cases révélées par un indice. */
  hintedCells: ReadonlySet<string>
  wrongCells: ReadonlySet<string>
  /** Dernier mot complété, pour l'animation de réussite ou d'erreur. */
  feedback: WordFeedback | null
  /** Cases colorées révélées, dans l'ordre d'apparition. */
  revealed: readonly string[]
  onSelectCell: (cellKey: string) => void
  /** Posé juste au-dessus de la grille (Maurice, à la fin) ; la place lui est réservée. */
  above?: ReactNode
}

export function CrosswordGrid({
  model,
  entries,
  cursorKey,
  activeCells,
  solvedCells,
  hintedCells,
  wrongCells,
  feedback,
  revealed,
  onSelectCell,
  above,
}: CrosswordGridProps) {
  const { width, height } = model.puzzle
  const gridStyle = { '--cols': width, '--rows': height } as CSSProperties

  /** Position de chaque case dans le mot animé (pour l'effet de vague), et type d'animation. */
  const animated = new Map<string, { kind: 'celebrate' | 'shake'; index: number }>()
  for (const [kind, ids] of [['shake', feedback?.wrong], ['celebrate', feedback?.solved]] as const) {
    for (const id of ids ?? []) {
      model.cellsOfWord.get(id)!.forEach((key, index) => animated.set(key, { kind, index }))
    }
  }

  return (
    <div className={[styles.area, above && styles.withAbove].filter(Boolean).join(' ')}>
      <div className={styles.frame}>
        {above && <div className={styles.above}>{above}</div>}
        <div className={styles.grid} style={gridStyle} role="grid" aria-label="Grille de mots croisés">
          {[...model.cells.values()].map((cell) => {
            const revealIndex = revealed.indexOf(cell.key)
            const animation = animated.get(cell.key)
            const className = [
              styles.cell,
              activeCells?.has(cell.key) && styles.active,
              cell.key === cursorKey && styles.cursor,
              solvedCells.has(cell.key) && styles.solved,
              hintedCells.has(cell.key) && styles.hinted,
              wrongCells.has(cell.key) && styles.wrong,
              animation && styles[animation.kind],
              revealIndex !== -1 && styles.revealed,
            ]
              .filter(Boolean)
              .join(' ')

            return (
              <button
                // Changer la clé rejoue l'animation à chaque nouveau retour.
                key={animation ? `${cell.key}#${feedback!.seq}` : cell.key}
                type="button"
                role="gridcell"
                className={className}
                style={
                  {
                    gridRow: cell.row + 1,
                    gridColumn: cell.col + 1,
                    '--reveal-index': revealIndex,
                    '--wave-index': animation?.index ?? 0,
                  } as CSSProperties
                }
                onClick={() => onSelectCell(cell.key)}
                aria-label={`Ligne ${cell.row + 1}, colonne ${cell.col + 1}${entries[cell.key] ? ` : ${entries[cell.key]}` : ''}`}
              >
                {cell.number !== undefined && <span className={styles.number}>{cell.number}</span>}
                <span className={styles.letter}>{entries[cell.key]}</span>
              </button>
            )
          })}

          {feedback?.solved.map((id) => {
            const word = model.wordById.get(id)!
            const across = word.direction === 'across'
            return (
              <div
                key={`${id}#${feedback.seq}`}
                className={styles.burst}
                style={{
                  gridRow: `${word.row + 1} / span ${across ? 1 : word.answer.length}`,
                  gridColumn: `${word.col + 1} / span ${across ? word.answer.length : 1}`,
                }}
                aria-hidden
              >
                {Array.from({ length: BURST_STARS }, (_, i) => (
                  <span
                    key={i}
                    className={styles.star}
                    style={
                      {
                        '--angle': `${(360 / BURST_STARS) * i + (i % 2) * 12}deg`,
                        '--distance': i % 2 ? 2.2 : 3.2,
                        '--star-size': i % 3 === 0 ? 1 : 0.7,
                      } as CSSProperties
                    }
                  >
                    ★
                  </span>
                ))}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

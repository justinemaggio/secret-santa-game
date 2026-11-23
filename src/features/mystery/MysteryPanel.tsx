import type { CSSProperties } from 'react'
import { isSlotCorrect, type MysteryTile, type Slots } from './mysteryState.ts'
import styles from './MysteryPanel.module.css'

interface MysteryPanelProps {
  display: string
  segments: string[]
  tiles: MysteryTile[]
  slots: Slots
  solved: boolean
  /** Nombre total d'indices utilisés dans la grille, affiché à la fin. */
  hintsUsed: number
  onPlace: (tileIndex: number) => void
  onRemove: (slot: number) => void
}

export function MysteryPanel({ display, segments, tiles, slots, solved, hintsUsed, onPlace, onRemove }: MysteryPanelProps) {
  const expected = segments.join('')
  const letterOf = (tileIndex: number | null) => tiles.find((t) => t.index === tileIndex)?.letter
  const style = { '--count': expected.length } as CSSProperties

  // Index de départ de chaque segment dans la liste des emplacements (prénoms composés).
  const offsets = segments.map((_, i) => segments.slice(0, i).join('').length)

  return (
    <section className={styles.panel} style={style} aria-labelledby="mystery-title">
      <h2 id="mystery-title" className={styles.title}>
        {solved ? 'Ton père Noël est…' : 'Le prénom mystère'}
      </h2>

      {solved ? (
        <>
          <p className={styles.answer}>
            {display} <span aria-hidden>🎅</span>
          </p>
          <p className={styles.score}>
            {hintsUsed === 0
              ? 'Trouvé sans aucun indice, bravo ! 🏆'
              : `Trouvé avec ${hintsUsed} indice${hintsUsed > 1 ? 's' : ''} 💡`}
          </p>
        </>
      ) : (
        <p className={styles.hint}>Touche les lettres pour les remettre dans l'ordre.</p>
      )}

      <div className={styles.slots}>
        {segments.map((segment, s) => (
          <div key={s} className={styles.segment}>
            {[...segment].map((_, i) => {
              const slot = offsets[s]! + i
              const correct = isSlotCorrect(slots, tiles, expected, slot)
              return (
                <button
                  key={slot}
                  type="button"
                  className={[styles.tile, styles.slot, correct && styles.correct].filter(Boolean).join(' ')}
                  onClick={() => onRemove(slot)}
                  disabled={slots[slot] == null || correct}
                  aria-label={`Position ${slot + 1}${correct ? ', bien placée' : ''}`}
                >
                  {letterOf(slots[slot] ?? null)}
                </button>
              )
            })}
          </div>
        ))}
      </div>

      {!solved && (
        <div className={styles.tray}>
          {tiles.map((tile) => {
            const used = slots.includes(tile.index)
            return (
              <button
                key={tile.index}
                type="button"
                className={[styles.tile, used && styles.used].filter(Boolean).join(' ')}
                onClick={() => onPlace(tile.index)}
                disabled={used}
              >
                {used ? '' : tile.letter}
              </button>
            )
          })}
        </div>
      )}
    </section>
  )
}

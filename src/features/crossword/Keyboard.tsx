import type { PointerEvent } from 'react'
import styles from './Keyboard.module.css'

const ROWS = ['AZERTYUIOP', 'QSDFGHJKLM', 'WXCVBN']

interface KeyboardProps {
  /** Indices restants et maximum pour le mot actif (pour les pastilles ●●). */
  hintsLeft: number
  hintsMax: number
  /** Indice indisponible (plus d'indice, ou mot déjà trouvé) : la touche reste cliquable pour expliquer pourquoi. */
  hintUnavailable: boolean
  /** Mise en avant discrète (jaune, une pulsation) quand le joueur bloque sur un mot. */
  highlightHint: boolean
  onLetter: (letter: string) => void
  onErase: () => void
  onHint: () => void
}

/**
 * Clavier AZERTY intégré : le clavier natif du téléphone masquerait la moitié de la grille.
 * `onPointerDown` + `preventDefault` évitent le délai et le zoom au double appui ;
 * `onClick` (detail === 0) garde l'activation au clavier pour l'accessibilité.
 */
export function Keyboard({ hintsLeft, hintsMax, hintUnavailable, highlightHint, onLetter, onErase, onHint }: KeyboardProps) {
  const pressHandlers = (action: () => void) => ({
    onPointerDown: (event: PointerEvent) => {
      event.preventDefault()
      action()
    },
    onClick: (event: { detail: number }) => event.detail === 0 && action(),
  })

  return (
    <div className={styles.keyboard} role="group" aria-label="Clavier">
      {ROWS.map((row, rowIndex) => {
        const lastRow = rowIndex === ROWS.length - 1
        return (
          <div key={row} className={styles.row}>
            {lastRow && (
              <button
                type="button"
                className={[styles.key, styles.wide, styles.hint, highlightHint && styles.suggested].filter(Boolean).join(' ')}
                aria-disabled={hintUnavailable}
                aria-label={`Indice, ${hintsLeft} restant${hintsLeft > 1 ? 's' : ''} pour ce mot`}
                {...pressHandlers(onHint)}
              >
                <span className={styles.hintLabel}>💡 Indice</span>
                <span className={styles.dots} aria-hidden>
                  {Array.from({ length: hintsMax }, (_, i) => (
                    <span key={i} className={i < hintsLeft ? styles.dotOn : styles.dotOff} />
                  ))}
                </span>
              </button>
            )}
            {[...row].map((letter) => (
              <button key={letter} type="button" className={styles.key} {...pressHandlers(() => onLetter(letter))}>
                {letter}
              </button>
            ))}
            {lastRow && (
              <button
                type="button"
                className={`${styles.key} ${styles.wide} ${styles.erase}`}
                aria-label="Effacer"
                {...pressHandlers(onErase)}
              >
                ⌫
              </button>
            )}
          </div>
        )
      })}
    </div>
  )
}

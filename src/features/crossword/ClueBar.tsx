import type { PuzzleWord } from '../../core/types.ts'
import styles from './ClueBar.module.css'

interface ClueBarProps {
  word: PuzzleWord
  solved: boolean
  onPrevious: () => void
  onNext: () => void
}

export function ClueBar({ word, solved, onPrevious, onNext }: ClueBarProps) {
  return (
    <div className={styles.bar}>
      <button type="button" className={styles.nav} onClick={onPrevious} aria-label="Définition précédente">
        ‹
      </button>
      <div className={styles.clue} aria-live="polite">
        <p className={styles.meta}>
          <span className={styles.number}>{word.number}</span>
          {solved && <span className={styles.check}>✓ Trouvé</span>}
        </p>
        <p className={styles.text}>{word.clue}</p>
      </div>
      <button type="button" className={styles.nav} onClick={onNext} aria-label="Définition suivante">
        ›
      </button>
    </div>
  )
}

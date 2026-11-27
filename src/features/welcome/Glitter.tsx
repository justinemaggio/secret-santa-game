import type { CSSProperties } from 'react'
import { createRandom } from '../../core/random.ts'
import styles from './Glitter.module.css'

const COLORS = ['#f6d36b', '#e8b931', '#fff4cf', '#ffffff', '#ffffff', '#d9a520', '#fbe9a6']

/** Positions tirées une fois pour toutes (graine fixe) : le fond est identique à chaque visite. */
const random = createRandom('paillettes')
const SPECKS = Array.from({ length: 700 }, () => ({
  left: random() * 100,
  top: random() * 100,
  size: 0.8 + random() ** 2 * 2,
  color: COLORS[Math.floor(random() * COLORS.length)],
  opacity: 0.35 + random() * 0.65,
  rotation: random() * 90,
  /** Quelques reflets en étoile, qui accrochent la lumière. */
  sparkle: random() < 0.035,
}))

/** Fond de paillettes dorées, fixe. Purement décoratif. */
export function Glitter() {
  return (
    <div className={styles.glitter} aria-hidden>
      {SPECKS.map((speck, i) => (
        <span
          key={i}
          className={speck.sparkle ? styles.sparkle : styles.speck}
          style={
            {
              left: `${speck.left}%`,
              top: `${speck.top}%`,
              '--size': `${speck.sparkle ? 6 + speck.size * 3 : speck.size}px`,
              '--color': speck.color,
              opacity: speck.opacity,
              rotate: `${speck.rotation}deg`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  )
}

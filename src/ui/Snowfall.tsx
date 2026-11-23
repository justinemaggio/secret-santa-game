import type { CSSProperties } from 'react'
import styles from './Snowfall.module.css'

const FLAKES = Array.from({ length: 36 }, (_, i) => ({
  left: (i * 37) % 100,
  size: 6 + ((i * 7) % 9),
  duration: 5 + ((i * 13) % 7),
  delay: -((i * 11) % 10),
}))

/** Neige qui tombe, pour célébrer la découverte du prénom. Purement décorative. */
export function Snowfall() {
  return (
    <div className={styles.snow} aria-hidden>
      {FLAKES.map((flake, i) => (
        <span
          key={i}
          className={styles.flake}
          style={
            {
              left: `${flake.left}%`,
              '--size': `${flake.size}px`,
              animationDuration: `${flake.duration}s`,
              animationDelay: `${flake.delay}s`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  )
}

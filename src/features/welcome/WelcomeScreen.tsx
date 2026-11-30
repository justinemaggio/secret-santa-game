import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react'
import { Glitter } from './Glitter.tsx'
import { MauricePeek } from './MauricePeek.tsx'
import styles from './WelcomeScreen.module.css'

/** GIF affichés à tour de rôle, un nouveau à chaque touche. */
const GIF_URLS = ['glitter-1.gif', 'glitter-2.gif', 'glitter-3.gif', 'glitter-4.gif'].map(
  (file) => `${import.meta.env.BASE_URL}${file}`,
)
/** Au-delà, les plus anciens GIF disparaissent pour ne pas surcharger le téléphone. */
const MAX_BURSTS = 8

/** Ronds dans l'eau, discrets, dans le haut bleu nuit (position en %, décalage en s). */
const RIPPLES = [
  { left: 14, top: 9, delay: 0 },
  { left: 84, top: 36, delay: 2.3 },
  { left: 22, top: 52, delay: 4.1 },
]

interface Burst {
  id: number
  x: number
  y: number
  src: string
}

interface WelcomeScreenProps {
  onStart: () => void
}

/** Écran d'accueil, affiché à l'ouverture du site (scan du QR code). */
export function WelcomeScreen({ onStart }: WelcomeScreenProps) {
  const [bursts, setBursts] = useState<Burst[]>([])
  const nextId = useRef(0)

  // Précharge les GIF pour qu'ils apparaissent dès la touche.
  useEffect(() => {
    for (const url of GIF_URLS) new Image().src = url
  }, [])

  const addBurst = (event: MouseEvent) => {
    const id = nextId.current++
    const burst: Burst = { id, x: event.clientX, y: event.clientY, src: GIF_URLS[id % GIF_URLS.length]! }
    setBursts((current) => [...current, burst].slice(-MAX_BURSTS))
  }

  const removeBurst = (id: number) => setBursts((current) => current.filter((burst) => burst.id !== id))

  return (
    <main className={styles.screen} onClick={addBurst}>
      <Glitter />

      {RIPPLES.map((ripple, i) => (
        <span
          key={i}
          className={styles.ripple}
          style={{ left: `${ripple.left}%`, top: `${ripple.top}%`, '--delay': `${ripple.delay}s` } as CSSProperties}
          aria-hidden
        >
          <i />
          <i />
          <i />
        </span>
      ))}

      <header className={styles.heading}>
        <span className={styles.divider} aria-hidden>
          ✦
        </span>
        <p className={styles.title}>Secret Santa</p>
        <p className={styles.year}>Noël 2026</p>
      </header>

      {/* Maurice dépasse du bas de l'écran : son bonnet est le bouton. */}
      <button
        type="button"
        className={styles.peek}
        aria-label="Ho Ho Ho, c'est parti !"
        onClick={(event) => {
          event.stopPropagation()
          onStart()
        }}
      >
        <MauricePeek className={styles.maurice} />
      </button>

      {bursts.map((burst) => (
        <img
          key={burst.id}
          className={styles.burst}
          src={burst.src}
          alt=""
          style={{ left: burst.x, top: burst.y }}
          onAnimationEnd={() => removeBurst(burst.id)}
        />
      ))}
    </main>
  )
}

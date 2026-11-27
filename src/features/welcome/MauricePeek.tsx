import { BODY_PATH, HAT_BRIM_PATH, MauriceDefs, MauriceHat, MauriceScales } from '../intro/Goldfish.tsx'
import styles from './WelcomeScreen.module.css'

/** Le corps est étiré en largeur autour du bonnet : un dos long et plat plutôt qu'un dôme. */
const STRETCH = 'translate(136 0) scale(1.15 1) translate(-136 0)'

/**
 * Le haut du dos de Maurice, qui dépasse du bas de l'écran : un dos orange
 * et le bonnet. Ni œil, ni queue, ni nageoires, pour garder la surprise du poisson rouge.
 * Le texte du bouton est écrit sur le bonnet. Cadrage : x 52 → 212, y −36 → 72.
 */
export function MauricePeek({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="52 -36 160 108" aria-hidden>
      <MauriceDefs />
      <defs>
        <path id="peek-brim" d={HAT_BRIM_PATH} />
      </defs>

      <path
        d={BODY_PATH}
        transform={STRETCH}
        fill="url(#maurice-body)"
        stroke="#8a3a10"
        strokeWidth="1.5"
        strokeOpacity="0.6"
        vectorEffect="non-scaling-stroke"
      />

      {/* Les mêmes écailles que dans le film, étirées avec le corps. */}
      <MauriceScales transform={STRETCH} />

      <ellipse cx="136" cy="50" rx="38" ry="6" fill="#fff" opacity="0.16" />

      <MauriceHat className={styles.hat}>
        {/* « Ho Ho Ho » en escalier, qui suit la pente du bonnet. */}
        <text className={styles.hatTitle} textAnchor="middle" transform="rotate(-8 140 12)">
          <tspan x="124" y="-1">
            Ho
          </tspan>
          <tspan x="140" y="13">
            Ho
          </tspan>
          <tspan x="155" y="27">
            Ho
          </tspan>
        </text>
        <text className={styles.hatBrim} dominantBaseline="central">
          <textPath href="#peek-brim" startOffset="50%" textAnchor="middle">
            c’est parti !
          </textPath>
        </text>
      </MauriceHat>
    </svg>
  )
}

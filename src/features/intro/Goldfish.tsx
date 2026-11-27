import type { ReactNode } from 'react'
import styles from './IntroScreen.module.css'

/**
 * Maurice, le poisson rouge à bonnet de Noël, tourné vers la droite.
 * Nageoires voilées et translucides, contours fins. Repère : 220 × 179.
 * Le bonnet, le corps et l'œil sont exportés : l'écran d'accueil les réutilise.
 */
const INK = '#8a3a10'

export const BODY_PATH =
  'M70 72 C78 40 112 28 140 32 C170 36 192 56 194 76 C194 96 172 112 142 114 C110 116 80 104 70 72 Z'

/** Dégradés de Maurice, à placer une fois dans chaque SVG qui le dessine. */
export function MauriceDefs() {
  return (
    <defs>
      <linearGradient id="maurice-body" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#ffb54d" />
        <stop offset="55%" stopColor="#f57a22" />
        <stop offset="100%" stopColor="#d84a17" />
      </linearGradient>
      <linearGradient id="maurice-veil" x1="1" y1="0" x2="0" y2="0">
        <stop offset="0%" stopColor="#f68a2e" stopOpacity="0.95" />
        <stop offset="100%" stopColor="#ffc27a" stopOpacity="0.45" />
      </linearGradient>
      <linearGradient id="maurice-velvet" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#d4183a" />
        <stop offset="100%" stopColor="#7a0a1c" />
      </linearGradient>
      <radialGradient id="maurice-fur" cx="40%" cy="35%" r="70%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="100%" stopColor="#e9dfcf" />
      </radialGradient>
    </defs>
  )
}

/** Écailles, sur l'arrière du corps. */
export function MauriceScales({ transform }: { transform?: string }) {
  return (
    <g fill="none" stroke="#ffd89a" strokeWidth="1.3" strokeOpacity="0.55" transform={transform}>
      {['M96 56', 'M110 48', 'M110 70', 'M124 58', 'M124 80', 'M96 78'].map((start) => {
        const [x, y] = start.slice(1).split(' ').map(Number) as [number, number]
        return <path key={start} d={`M${x} ${y} Q${x + 7} ${y + 7} ${x} ${y + 14}`} />
      })}
    </g>
  )
}

/** Œil, centré en (170, 64). */
export function MauriceEye() {
  return (
    <g>
      <circle cx="170" cy="64" r="10" fill="#fffaf0" stroke={INK} strokeWidth="1.4" />
      <circle cx="172.5" cy="65" r="6.5" fill="#1c1410" />
      <circle cx="175" cy="62" r="2.2" fill="#fff" />
    </g>
  )
}

/** Ligne médiane de la bordure du bonnet : presque droite, un peu inclinée, posée sur la tête. */
const BRIM_START = { x: 106, y: 36 }
const BRIM_END = { x: 176, y: 42 }
const BRIM_HALF = 7

/** Pour écrire le long de la bordure (textPath). */
export const HAT_BRIM_PATH = `M${BRIM_START.x} ${BRIM_START.y} L${BRIM_END.x} ${BRIM_END.y}`

/** Petites irrégularités de la fourrure (fixes, pour un dessin identique à chaque fois). */
const TOP_BUMPS = [2.4, 1.6, 2.8, 1.9, 2.5, 1.5, 2.6, 2.0]
const BOTTOM_BUMPS = [1.8, 2.6, 1.7, 2.3, 2.9, 1.6, 2.4, 2.1]
const EDGE_JITTER = [0, 0.6, -0.4, 0.5, -0.6, 0.3, -0.3, 0.5, 0]

/**
 * Bande de fourrure du bonnet : un ruban droit aux bords bosselés et aux bouts arrondis,
 * comme un vrai bonnet de Noël. Calculée une fois pour toutes.
 */
const BRIM_SHAPE = (() => {
  const dx = BRIM_END.x - BRIM_START.x
  const dy = BRIM_END.y - BRIM_START.y
  const length = Math.hypot(dx, dy)
  const u = { x: dx / length, y: dy / length }
  const n = { x: -u.y, y: u.x } // perpendiculaire, vers le bas
  const at = (along: number, across: number) => ({
    x: BRIM_START.x + u.x * along + n.x * across,
    y: BRIM_START.y + u.y * along + n.y * across,
  })
  const fmt = (p: { x: number; y: number }) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`
  const steps = TOP_BUMPS.length

  const edge = (side: -1 | 1, bumps: number[]) => {
    const commands: string[] = []
    for (let i = 0; i < steps; i++) {
      // Le bord du bas se parcourt à l'envers (de la fin vers le début).
      const from = side === -1 ? i : steps - i
      const to = side === -1 ? i + 1 : steps - i - 1
      const jitter = EDGE_JITTER[to] ?? 0
      const end = at((length * to) / steps, side * (BRIM_HALF + jitter))
      const control = at((length * (from + to)) / 2 / steps, side * (BRIM_HALF + (bumps[i] ?? 2)))
      commands.push(`Q${fmt(control)} ${fmt(end)}`)
    }
    return commands.join(' ')
  }

  const topStart = at(0, -BRIM_HALF)
  const bottomEnd = at(length, BRIM_HALF)
  return [
    `M${fmt(topStart)}`,
    edge(-1, TOP_BUMPS),
    // Bout droit, arrondi et un peu bombé
    `C${fmt(at(length + 9, -BRIM_HALF + 1))} ${fmt(at(length + 10, BRIM_HALF))} ${fmt(bottomEnd)}`,
    edge(1, BOTTOM_BUMPS),
    // Bout gauche
    `C${fmt(at(-10, BRIM_HALF))} ${fmt(at(-9, -BRIM_HALF + 1))} ${fmt(topStart)}`,
    'Z',
  ].join(' ')
})()

/**
 * Bonnet de velours posé sur le crâne, la pointe qui retombe vers l'arrière.
 * Sa base s'arrête sous la bande de fourrure. `children` est dessiné par-dessus.
 */
export function MauriceHat({ className, children }: { className?: string; children?: ReactNode }) {
  return (
    <g className={className}>
      <path d={`${HAT_BRIM_PATH} C176 6 146 -18 94 -20 C110 -6 112 16 106 36 Z`} fill="url(#maurice-velvet)" />
      <path d="M148 16 C140 0 124 -10 106 -16" fill="none" stroke="#fff" strokeOpacity="0.18" strokeWidth="4" strokeLinecap="round" />
      <path d={BRIM_SHAPE} fill="url(#maurice-fur)" stroke="#cfc2ad" strokeWidth="0.8" strokeLinejoin="round" />
      <circle cx="92" cy="-20" r="12" fill="url(#maurice-fur)" />
      {children}
    </g>
  )
}

export function Goldfish({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 -34 220 179" aria-hidden>
      <MauriceDefs />

      {/* Queue voilée, qui ondule */}
      <g className={styles.tail}>
        <path
          d="M76 72 C58 50 36 30 8 24 C20 44 26 58 32 70 C26 84 20 102 6 122 C36 116 58 96 76 72 Z"
          fill="url(#maurice-veil)"
          stroke={INK}
          strokeWidth="1.2"
          strokeOpacity="0.5"
        />
        <g fill="none" stroke="#ffe2b8" strokeWidth="1" strokeOpacity="0.7">
          <path d="M70 70 C52 56 34 42 16 32" />
          <path d="M70 72 C50 70 40 70 32 70" />
          <path d="M70 74 C52 90 34 104 14 116" />
        </g>
      </g>

      {/* Nageoires dorsale et ventrale */}
      <path d="M108 36 C114 12 140 4 162 14 C150 20 146 28 144 33 Z" fill="url(#maurice-veil)" stroke={INK} strokeWidth="1" strokeOpacity="0.4" />
      <path d="M118 112 C122 128 112 140 98 142 C106 130 108 120 110 112 Z" fill="url(#maurice-veil)" stroke={INK} strokeWidth="1" strokeOpacity="0.4" />

      {/* Corps */}
      <path
        d={BODY_PATH}
        fill="url(#maurice-body)"
        stroke={INK}
        strokeWidth="1.5"
        strokeOpacity="0.6"
      />
      <ellipse cx="128" cy="96" rx="36" ry="11" fill="#ffe0ad" opacity="0.35" />
      <ellipse cx="140" cy="48" rx="26" ry="7" fill="#fff" opacity="0.18" />

      {/* Écailles et ouïe */}
      <MauriceScales />
      <path d="M152 46 C144 62 144 84 152 100" fill="none" stroke="#b8400f" strokeWidth="1.5" strokeOpacity="0.45" />

      {/* Nageoire pectorale, qui pagaie */}
      <path
        className={styles.fin}
        d="M142 90 C136 102 124 110 110 112 C118 102 128 94 142 90 Z"
        fill="#ffcf8f"
        fillOpacity="0.85"
        stroke={INK}
        strokeWidth="1"
        strokeOpacity="0.4"
      />

      {/* Œil, joue, bouche */}
      <MauriceEye />
      <ellipse cx="174" cy="86" rx="7" ry="4" fill="#ff8a7a" opacity="0.45" />
      <path d="M190 79 C195 81 195 86 190 88" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />

      <MauriceHat className={styles.hat} />
    </svg>
  )
}

/** Points d'une courbe quadratique, pour poser les ampoules le long de la guirlande. */
function quadPoints(x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, count: number) {
  return Array.from({ length: count }, (_, i) => {
    const t = (i + 0.5) / count
    const u = 1 - t
    return { x: u * u * x0 + 2 * u * t * cx + t * t * x1, y: u * u * y0 + 2 * u * t * cy + t * t * y1 }
  })
}

const BULB_COLORS = ['#ffd27a', '#ff9a6b', '#fff2c9', '#ffd27a', '#f6b7c0']
const BULBS = [...quadPoints(-10, 8, 97, 52, 195, 10, 7), ...quadPoints(195, 10, 292, 52, 400, 8, 7)]

/** Hauteur de la guirlande en x (les points de contrôle sont centrés : x varie linéairement avec t). */
function garlandY(x: number) {
  const [x0, y0, cy, x1, y1] = x < 195 ? [-10, 8, 52, 195, 10] : [195, 10, 52, 400, 8]
  const t = (x - x0) / (x1 - x0)
  const u = 1 - t
  return u * u * y0 + 2 * u * t * cy + t * t * y1
}

/** Boules suspendues à la guirlande : position, longueur du fil, couleur. */
const ORNAMENTS = [
  { x: 22, length: 34, color: '#c9a24a', r: 9 },
  { x: 62, length: 58, color: '#8e1b2e', r: 11 },
  { x: 328, length: 58, color: '#1f5a46', r: 11 },
  { x: 368, length: 34, color: '#c9a24a', r: 9 },
]

/** Guirlande lumineuse et boules de Noël, en haut du bocal. Repère : 390 × 140. */
export function Garland({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 390 140" aria-hidden>
      <defs>
        <radialGradient id="ornament-shine" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.75" />
          <stop offset="35%" stopColor="#fff" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#000" stopOpacity="0.35" />
        </radialGradient>
      </defs>

      {ORNAMENTS.map((ornament) => {
        const top = garlandY(ornament.x)
        return (
          <g
            key={ornament.x}
            className={styles.ornament}
            style={{ transformOrigin: `${ornament.x}px ${top}px`, animationDelay: `${-ornament.x / 60}s` }}
          >
            <line x1={ornament.x} y1={top} x2={ornament.x} y2={top + ornament.length} stroke="#c9a24a" strokeWidth="0.8" />
            <rect x={ornament.x - 3} y={top + ornament.length - 2} width="6" height="5" rx="1" fill="#d9b860" />
            <circle cx={ornament.x} cy={top + ornament.length + ornament.r + 2} r={ornament.r} fill={ornament.color} />
            <circle cx={ornament.x} cy={top + ornament.length + ornament.r + 2} r={ornament.r} fill="url(#ornament-shine)" />
          </g>
        )
      })}

      <path d="M-10 8 Q97 52 195 10 Q292 52 400 8" fill="none" stroke="#2c4a3a" strokeWidth="2" />
      {BULBS.map((bulb, i) => (
        <circle
          key={i}
          className={styles.bulb}
          cx={bulb.x}
          cy={bulb.y + 3}
          r="3.2"
          fill={BULB_COLORS[i % BULB_COLORS.length]}
          style={{ animationDelay: `${(i % 5) * -0.6}s` }}
        />
      ))}
    </svg>
  )
}

const TREE_LIGHTS = [
  [60, 40], [48, 62], [70, 66], [40, 88], [62, 92], [82, 86], [32, 114], [54, 118], [76, 116], [92, 110],
]

/** Sapin décoré, guirlande dorée et petites lumières qui scintillent. Repère : 120 × 170. */
export function ChristmasTree({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 120 170" aria-hidden>
      <defs>
        <linearGradient id="tree-green" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#1d5a40" />
          <stop offset="100%" stopColor="#0f3527" />
        </linearGradient>
        <radialGradient id="star-glow">
          <stop offset="0%" stopColor="#fff4cf" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#f6d36b" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="53" y="142" width="14" height="20" rx="2" fill="#5a3418" />
      <path d="M60 64 L110 140 Q60 150 10 140 Z" fill="url(#tree-green)" />
      <path d="M60 40 L98 104 Q60 112 22 104 Z" fill="url(#tree-green)" />
      <path d="M60 18 L86 70 Q60 76 34 70 Z" fill="url(#tree-green)" />
      <g fill="none" stroke="#d9b860" strokeWidth="1.4" opacity="0.85">
        <path d="M40 60 Q62 70 82 58" />
        <path d="M28 94 Q58 106 94 92" />
        <path d="M18 128 Q58 140 104 126" />
      </g>
      <circle cx="36" cy="132" r="5" fill="#8e1b2e" />
      <circle cx="84" cy="98" r="4.5" fill="#c9a24a" />
      <circle cx="46" cy="80" r="4" fill="#f3ead8" />
      {TREE_LIGHTS.map(([x, y], i) => (
        <circle key={i} className={styles.bulb} cx={x} cy={y} r="1.8" fill="#fff2c9" style={{ animationDelay: `${i * -0.37}s` }} />
      ))}
      <circle className={styles.starGlow} cx="60" cy="14" r="16" fill="url(#star-glow)" />
      <path d="M60 2 L63.5 10 L72 11 L65.5 16.5 L67.5 25 L60 20.5 L52.5 25 L54.5 16.5 L48 11 L56.5 10 Z" fill="#f6d36b" />
    </svg>
  )
}

function Gift({ x, w, h, color, ribbon }: { x: number; w: number; h: number; color: string; ribbon: string }) {
  const top = 100 - h
  const mid = x + w / 2
  return (
    <g>
      <rect x={x} y={top} width={w} height={h} rx="2" fill={color} />
      <rect x={x} y={top} width={w} height={h} rx="2" fill="url(#gift-shade)" />
      <rect x={mid - 3} y={top} width="6" height={h} fill={ribbon} />
      <rect x={x} y={top + h * 0.38} width={w} height="5" fill={ribbon} />
      <path d={`M${mid} ${top} C${mid - 14} ${top - 12} ${mid - 16} ${top + 2} ${mid} ${top} C${mid + 14} ${top - 12} ${mid + 16} ${top + 2} ${mid} ${top} Z`} fill="none" stroke={ribbon} strokeWidth="3" />
    </g>
  )
}

/** Paquets cadeaux posés sur le sable. Repère : 130 × 100. */
export function Gifts({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 130 100" aria-hidden>
      <defs>
        <linearGradient id="gift-shade" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#000" stopOpacity="0.25" />
        </linearGradient>
      </defs>
      <Gift x={6} w={44} h={40} color="#8e1b2e" ribbon="#d9b860" />
      <Gift x={56} w={30} h={58} color="#1f5a46" ribbon="#f3ead8" />
      <Gift x={92} w={32} h={26} color="#d9b860" ribbon="#8e1b2e" />
    </svg>
  )
}

/** Algue, ornée de deux petites boules. Repère : 60 × 170. */
export function Seaweed({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 60 170" aria-hidden>
      <path d="M30 170 Q8 130 30 98 Q52 66 30 36 Q20 20 28 4" fill="none" stroke="#1f5a46" strokeWidth="10" strokeLinecap="round" />
      <path d="M30 170 Q48 140 40 112" fill="none" stroke="#2c6e52" strokeWidth="7" strokeLinecap="round" />
      <circle cx="44" cy="80" r="5" fill="#8e1b2e" />
      <circle cx="18" cy="50" r="4.5" fill="#d9b860" />
    </svg>
  )
}

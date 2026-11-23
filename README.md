# Les mots croisés de Noël 🎄

Jeu web mobile pour le Secret Santa : chaque joueur remplit une grille de mots croisés de Noël,
puis remet dans l'ordre les lettres révélées pour découvrir le prénom de son père Noël.

## Démarrer

```bash
npm install
npm run dev      # http://localhost:5173 (accessible depuis le téléphone sur le même réseau)
npm test         # tests unitaires
npm run build    # version statique dans dist/, à déployer (Netlify, Vercel, GitHub Pages…)
```

`dev` et `build` génèrent d'abord les grilles (`npm run generate`). Ça échoue avec un message
clair si un JSON est invalide ou si un prénom ne peut pas être caché dans une grille.

## Les données (`data/`)

### `data/players.json` : les joueurs

```json
[
  { "name": "Julie", "santa": "Maxime" },
  { "name": "Maxime", "santa": "Jean Pascal" },
  { "name": "Jean Pascal", "santa": "Nicolas B" },
  { "name": "Nicolas B", "santa": "Hélisende" }
]
```

- `name` : nom affiché dans l'écran « Qui es-tu ? », avec ses accents (la recherche marche avec
  ou sans). Pour les homonymes, ajoutez l'initiale du nom (« Nicolas B », « Nicolas D ») :
  chaque `name` doit être unique.
- `santa` : prénom du père Noël à deviner, tel qu'il sera affiché à la fin (accents compris ;
  dans la grille, les lettres sont toujours sans accent : « Hélisende » se reconstitue HELISENDE).
  - Prénom composé : séparez par un **espace** (« Jean Pascal ») ; le joueur verra deux groupes
    de cases, sans tiret.
  - Homonyme : prénom + initiale (« Nicolas B ») ; l'initiale est une lettre de plus à retrouver,
    dans un groupe séparé.
- `id` (facultatif) : identifiant technique, déduit automatiquement de `name`.

### `data/words.json` : la banque de définitions

```json
[{ "answer": "Cheminée", "clue": "Le Père Noël y descend" }]
```

- `answer` : un seul mot de 2 à 12 lettres, sans espace, apostrophe ni tiret. Les accents
  sont acceptés et ignorés dans la grille (« Cheminée » s'écrit CHEMINEE).
- `clue` : la définition affichée. La longueur `(8)` est ajoutée automatiquement.

Chaque grille pioche 10 mots dans la banque (un même mot peut contenir plusieurs lettres du prénom). Plus elle est grande et variée, plus les
grilles sont différentes d'un joueur à l'autre. Pensez aux lettres rares (J, K, Q, W, X, Y, Z) :
un prénom ne peut pas être caché si aucun mot ne contient une de ses lettres.

## Architecture

```
data/                     Données éditables (joueurs, définitions)
scripts/generate-puzzles  Valide les données et génère une grille par joueur → src/generated/
src/core/                 Logique pure, sans React : génération de grille, normalisation du texte
src/features/
  player-select/          Écran « Qui es-tu ? »
  game/                   Écran de jeu, sauvegarde de la progression
  crossword/              Grille, barre de définition, clavier, état du jeu (reducer)
  mystery/                Reconstitution du prénom mystère
src/ui/                   Composants décoratifs
```

- Les grilles sont générées **au build** et de façon **déterministe** : un joueur retrouve
  toujours la même grille. Chaque grille est un petit fichier chargé à la demande.
- La progression est sauvegardée dans le navigateur (localStorage). Si une grille est
  régénérée, l'ancienne progression de ce joueur est ignorée.
- Clavier AZERTY intégré : le clavier natif du téléphone cacherait la grille.
- Indices : 2 par mot (1 seul pour les mots de 3 lettres ou moins). La lettre révélée est
  choisie au hasard parmi les cases vides ou fausses, s'affiche en doré et ne peut plus être
  effacée. Le total d'indices utilisés est affiché à la fin.

## Pendant que `npm run dev` tourne

Modifier `data/words.json` ou `data/players.json` régénère automatiquement les grilles : il
suffit de recharger la page. Les erreurs (JSON invalide, prénom impossible à cacher)
s'affichent dans le terminal.

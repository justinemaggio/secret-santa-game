import { execFile } from 'node:child_process'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/**
 * En développement : régénère les grilles dès qu'un fichier de data/ est modifié,
 * pour voir tout de suite le résultat d'une nouvelle définition ou d'un nouveau joueur.
 */
function regeneratePuzzlesOnDataChange(): Plugin {
  return {
    name: 'regenerate-puzzles',
    apply: 'serve',
    configureServer(server) {
      server.watcher.add('data')
      server.watcher.on('change', (file) => {
        if (!/[\\/]data[\\/].+\.json$/.test(file)) return
        execFile('npx', ['tsx', 'scripts/generate-puzzles.ts'], (error, stdout, stderr) => {
          const output = (stdout + stderr).trim()
          if (error) server.config.logger.error(output)
          else server.config.logger.info(output)
        })
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), regeneratePuzzlesOnDataChange()],
})

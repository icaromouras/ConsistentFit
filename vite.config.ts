import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/** O momento da compilação identifica a versão: na aba Dados e no que fica guardado no aparelho. */
const VERSAO = new Date().toISOString()

/** Gera o sw.js, que faz o app abrir sem internet: src/sw.js mais a lista do que foi compilado. */
const semInternet = (): Plugin => ({
  name: 'sem-internet',
  apply: 'build',
  writeBundle({ dir }) {
    const saida = dir!
    const arquivos = readdirSync(saida, { recursive: true, withFileTypes: true })
      .filter((f) => f.isFile() && f.name !== 'index.html' && f.name !== 'sw.js')
      .map((f) => relative(saida, join(f.parentPath, f.name)).replaceAll('\\', '/'))
      .sort()
    const constantes = {
      VERSAO,
      PAGINA: readFileSync(join(saida, 'index.html'), 'utf8'),
      ARQUIVOS: arquivos,
    }
    writeFileSync(join(saida, 'sw.js'), [
      ...Object.entries(constantes).map(([nome, valor]) => `const ${nome} = ${JSON.stringify(valor)};`),
      readFileSync('src/sw.js', 'utf8'),
    ].join('\n'))
  },
})

// https://vite.dev/config/
export default defineConfig({
  // caminhos relativos: funciona no GitHub Pages (servido em /ConsistentFit/)
  base: './',
  define: { __VERSAO__: JSON.stringify(VERSAO) },
  plugins: [react(), semInternet()],
})

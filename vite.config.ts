import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/** O momento da compilação identifica a versão: na aba Dados e no que fica guardado no aparelho. */
const VERSAO = new Date().toISOString()

const resumo = (conteudo: string | Buffer, letras: number) =>
  createHash('sha256').update(conteudo).digest('hex').slice(0, letras)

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
    const ehImagem = (a: string) => a.startsWith('exercicios/')
    // com o resumo de cada uma, o sw.js sabe quais das que já guardou continuam iguais
    const imagens = Object.fromEntries(arquivos.filter(ehImagem).map((a) => [a, resumo(readFileSync(join(saida, a)), 10)]))
    const constantes = {
      VERSAO,
      VERSAO_IMAGENS: resumo(JSON.stringify(imagens), 12),
      IMAGENS: imagens,
      PAGINA: readFileSync(join(saida, 'index.html'), 'utf8'),
      ARQUIVOS: arquivos.filter((a) => !ehImagem(a)),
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

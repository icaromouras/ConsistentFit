# ConsistentFit

App de acompanhamento de treinos com foco em **consistência**: marque o que treinou, monte os próximos treinos e acompanhe seu progresso no ano. Feito para o celular, adicionado à tela de início; funciona sem internet.

## Funcionalidades

- **Calendário mensal** — marque cada dia com os tipos de treino feitos: **Força**, **Core** e **Aeróbico**. O dia fica colorido com uma, duas ou três cores, e os dias com treino montado ganham um triângulo no canto.
- **Treino do dia** — monte um treino para qualquer dia, com repetição (toda semana, a cada 15 dias ou todo mês). Dá para juntar exercícios do catálogo, treinos salvos inteiros e texto livre; o que já entrou fica marcado com ✓, e tocar de novo tira. Cada exercício aparece com a foto: tocar nela, ou segurar o dedo na linha, mostra como executar, o comentário e a carga. Um treino em montagem não se perde ao trocar de dia, de aba ou ao fechar o app.
- **Durante o treino** — a tela cheia mostra o treino separado por grupo muscular e subgrupo. Marque o que já foi feito, anote o **peso** de cada exercício (com a data) e toque no ⓘ, ou segure o dedo no exercício, para ver como se executa e a evolução da carga. A tela não apaga enquanto o treino está aberto e, ao marcar o último exercício, o dia é marcado sozinho no calendário.
- **Catálogo de exercícios** — em Treinos → Exercícios, por área: membros inferiores, core, peito, ombro, bíceps, tríceps, costas, equilíbrio e agilidade e mobilidade; os grupos ficam fechados e abrem com um toque. Cada exercício pode ter um **subgrupo** (`[Superior] Supino inclinado`), que vira uma seção em ordem alfabética; ao criar, os subgrupos que a área já tem aparecem como botões, e `+ novo` cria outro. Renomear um exercício atualiza os treinos que o usam.
- **Exercícios que já vêm com o app** — 261, de todos os grupos: polia, polia dupla, smith, halteres, barra, máquinas, TRX, BOSU, peso do corpo, equilíbrio e mobilidade. Cada um tem uma imagem do início e outra do fim do movimento (altura da polia, ângulo do banco, direção, músculo em destaque) e um texto curto de como executar. Entram uma vez só no catálogo e formam uma lista única com os seus: os repetidos viram um, sem perder peso, foto nem treino, e o que você excluir não volta. Ao cadastrar outro, o app avisa se ele já está na lista.
- **Histórico de carga** — cada peso fica guardado com o dia em que foi usado, e um gráfico mostra a evolução de cada exercício, na ficha dele e no cadastro. Tocar no gráfico mostra o peso de cada dia, e a lista das anotações deixa apagar uma errada.
- **Fotos da execução** — até 6 por exercício (o ajuste do banco, a pegada, uma ilustração do movimento), no cadastro ou na hora do treino, pela câmera ou pela galeria. Tocar numa foto abre em tela cheia, e tocar de novo amplia. Elas são guardadas no tamanho da tela do iPhone: nítidas, sem pesar.
- **Biblioteca de treinos** — treinos guardados, divididos em Força (peito, costas, ombro, bíceps, tríceps e membros inferiores), Core, Aeróbico, Equilíbrio e agilidade, Mobilidade e **Combinado**. Um treino do dia vai para lá com **Guardar**.
- **Treinos que já vêm com o app** — seis de preparação para o ski: dois de força, dois de equilíbrio e agilidade, um extra no BOSU e o aquecimento antes da primeira descida. São seus: dá para mudar ou excluir, e o que for excluído só volta se você pedir, no fim da lista de treinos.
- **Resumo do mês** — dias treinados, comparação com o mesmo trecho do mês anterior, melhor sequência, barras por semana e totais por tipo.
- **Ano e meta** — dias treinados no ano (qualquer tipo conta como um dia), gráfico mensal por tipo, meta com indicador de ritmo e anotações.
- **Temas e cores** — quatro temas (Papel, Carbono, Névoa e Fita) e cores personalizáveis para Força, Core e Aeróbico. As cores padrão se distinguem por quem tem daltonismo, e o texto sobre elas é calculado para continuar legível com qualquer cor escolhida.
- **Backup** — na aba Dados, exporte tudo para um arquivo `.json` e importe de volta ao trocar de aparelho. Vão os dias marcados, os treinos, o catálogo com observações, histórico de pesos e fotos, a meta, as anotações e as cores. Um treino ainda em montagem não vai.

## Onde ficam os dados

Tudo fica só no aparelho, sem servidor nem conta: os dados no `localStorage` e as fotos no IndexedDB, que tem muito mais espaço. Apagar os dados do navegador apaga o app; por isso o backup.

## Versões e funcionamento sem internet

Depois da primeira visita, o app abre mesmo sem internet. Uma versão nova aparece na abertura seguinte à publicação; se o app tiver ficado aberto, um aviso acima das abas oferece **Atualizar**. A data da versão em uso está no fim da aba Dados.

Quem cuida disso é o `sw.js`, gerado na compilação a partir de `src/sw.js` e do `vite.config.ts`. Ele só existe no app compilado: para experimentar, use `npm run build` e `npm run preview`, não `npm run dev`.

## Ícone do app

O ícone é um único arquivo: `public/favicon.svg` (fundo escuro e três barras, uma por tipo de treino). Para trocar, edite esse SVG e gere os PNGs de novo — iOS e Android não aceitam SVG no ícone da tela de início:

```bash
npx playwright@latest install chromium   # só na primeira vez
node scripts/gerar-icones.mjs            # regenera os PNGs a partir do SVG
```

Isso atualiza `apple-touch-icon.png` (180x180, iOS), `icone-192.png` e `icone-512.png` (Android, via `manifest.webmanifest`).

Mantenha o desenho dentro da área central (raio de ~205 num quadro de 512): o Android recorta as bordas em telas que usam ícones circulares, e o sistema já arredonda os cantos sozinho, então o SVG é um quadrado sem borda arredondada.

Depois de publicar, **remova o app da tela de início e adicione de novo**: o ícone antigo fica guardado no aparelho. Exporte um backup antes: no iPhone, remover o app da tela de início pode apagar os dados dele.

## Desenvolvimento

```bash
npm install
npm run dev     # servidor de desenvolvimento
npm test        # testes da lógica e do contraste das cores
npm run lint
npm run build   # compila para dist/
```

Stack: Vite + React + TypeScript, sem outras dependências no app. Os testes rodam com o próprio Node (22.18 ou mais novo).

| Onde | O quê |
|---|---|
| `src/dados.ts` | leitura e gravação, recorrência, renomeação, backup |
| `src/treino-texto.ts`, `src/montagem.ts`, `src/areas.ts` | o treino como texto: ler, montar e agrupar |
| `src/fotos.ts`, `src/fotos-db.ts` | redução das fotos, depósito e miniaturas |
| `src/biblioteca.ts`, `src/biblioteca-itens.ts` | os exercícios que vêm com o app e como entram no catálogo |
| `src/treinos-prontos.ts` | os treinos que vêm com o app |
| `public/exercicios/`, `estudio/` | as imagens deles e a cena 3D que as gera |
| `src/temas.ts`, `src/index.css` | cores, medidas e estilos |
| `src/abas/` | as telas |
| `PROMPT.md` | a especificação completa do app |

A publicação no GitHub Pages é automática (`.github/workflows/deploy.yml`) a cada push na branch indicada naquele arquivo.

As fontes Archivo e IBM Plex Mono vão dentro do app, sob a licença OFL (textos em `src/fontes/`).

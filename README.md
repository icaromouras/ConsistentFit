# ConsistentFit

App de acompanhamento de treinos com foco em **consistência**: marque o que treinou, agende os próximos treinos e acompanhe seu progresso no ano.

## Funcionalidades

- **Calendário mensal** — marque cada dia com os tipos de treino feitos: **Força**, **Core** e **Aeróbico**. O dia fica colorido com uma, duas ou três cores.
- **Agendamento** — agende um treino para qualquer dia, com repetição (semanal em dias escolhidos, quinzenal ou mensal). Dias com treino agendado ficam destacados no calendário, e o texto do treino abre ao clicar no dia. O botão **abrir** mostra o treino em tela cheia, para ler e editar sem rolar dentro de uma caixa pequena.
- **Biblioteca de treinos** — salve treinos padrão divididos em Força (peito, costas, ombro, bíceps, tríceps e membros inferiores), Core, Aeróbico, Mobilidade e **Combinado** (treinos que juntam mais de um grupo muscular). O botão **Montar e salvar treino** monta um treino juntando treinos salvos inteiros, exercícios do catálogo e texto livre e reutilize-os ao agendar. O botão **abrir** mostra o treino salvo em tela cheia.
- **Catálogo de exercícios** — em Treinos → Exercícios, cadastre só o nome (e uma observação de execução, se quiser) por área: membros inferiores, core, peito, ombro, bíceps, tríceps, costas e mobilidade. Cada exercício pode ter um **subgrupo** (`[Superior] Supino inclinado`), que vira uma **seção** dentro da área, com os exercícios em ordem alfabética dentro de cada uma — o colchete some da lista, porque virou o título. Não precisa digitar o colchete: ao criar um exercício, os subgrupos que a área já tem aparecem como botões, e `+ novo` cria outro. Ao agendar, "montar com exercícios" adiciona cada exercício ao treino com um toque — agrupado automaticamente por área (COSTAS, BÍCEPS…) — e você completa séries e repetições no texto. O que já entrou no treino fica **marcado com ✓** na cor da área, com um `×` para tirar sem precisar caçar a linha no texto. A tela cheia mostra o treino formatado, com títulos por grupo muscular, subtítulos por subgrupo e séries alinhadas, e um botão **editar** para o texto livre. Exercícios com observação de execução ou foto cadastrada ganham um ⓘ — segure o dedo sobre eles para abrir a ficha de execução.
- **Fotos da execução** — cada exercício guarda até 6 fotos (o ajuste do banco, a pegada, uma ilustração do movimento). Dá para adicioná-las no cadastro ou direto na ficha que abre ao segurar o dedo sobre o exercício durante o treino, tirando na hora com a câmera ou escolhendo da galeria; tocar numa miniatura abre a foto em tela cheia. As fotos ficam num depósito próprio do navegador (IndexedDB), com muito mais espaço que o resto dos dados, e são reduzidas a 1600px antes de guardar para o texto de ilustrações continuar legível. Vão junto no backup, e, se faltar espaço, a foto é recusada com aviso em vez de derrubar o que já estava salvo.
- **Salvar como treino** — depois de montar um treino ao agendar (por exercícios ou digitando), "salvar como treino" grava aquele texto na Biblioteca com o nome e a categoria que você escolher (já sugerida a partir do grupo muscular usado), pronto para reutilizar em outro dia com "usar treino salvo". O mesmo botão **salvar** também aparece em cada treino já agendado, então dá para guardar como modelo mesmo depois de agendado.
- **Resumo mensal** — dias treinados no mês, comparação com o mês anterior, melhor sequência, barras por semana e totais por tipo.
- **Visão anual e metas** — total de dias treinados no ano (qualquer tipo conta como um dia), gráfico mensal por tipo, meta anual com barra de progresso e indicador de ritmo.
- **Temas e cores** — quatro temas (Papel, Carbono, Névoa e Fita) e cores personalizáveis para Força, Core e Aeróbico. As cores padrão de cada tema passam nos testes de daltonismo e contraste contra a superfície daquele tema.
- **Backup** — na aba Dados, exporte todos os dados para um arquivo `.json` e importe de volta quando trocar de aparelho ou limpar o navegador. Vai tudo: dias marcados, treinos agendados e salvos, catálogo de exercícios com observações, cargas e fotos, metas, anotações e as cores escolhidas. A aba também mostra quantas fotos existem e quanto ocupam, já que são quase todo o tamanho do arquivo.

Os dados ficam salvos localmente no navegador (localStorage).

## Ícone do app

O ícone é um único arquivo: `public/favicon.svg` (fundo escuro e três barras, uma por tipo de treino). Para trocar, edite esse SVG e gere os PNGs de novo — iOS e Android não aceitam SVG no ícone da tela de início:

```bash
npx playwright@latest install chromium   # só na primeira vez
node scripts/gerar-icones.mjs            # regenera os PNGs a partir do SVG
```

Isso atualiza `apple-touch-icon.png` (180x180, iOS), `icone-192.png` e `icone-512.png` (Android, via `manifest.webmanifest`).

Mantenha o desenho dentro da area central (raio de ~205 num quadro de 512): o Android recorta as bordas em telas que usam icones circulares, e o sistema ja arredonda os cantos sozinho, entao o SVG e um quadrado sem borda arredondada.

Depois de publicar, **remova e adicione o app a tela de inicio de novo**: o icone antigo fica em cache no aparelho.

## Desenvolvimento

```bash
npm install
npm run dev     # servidor de desenvolvimento
npm run build   # build de produção
```

Stack: Vite + React + TypeScript.

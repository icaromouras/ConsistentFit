# Prompt de especificação — ConsistentFit

> Este arquivo é o prompt completo para reconstruir o app do zero. Copie tudo
> abaixo da linha e entregue a uma IA de programação (ou a um desenvolvedor).

---

Construa um aplicativo web de acompanhamento de treinos chamado **ConsistentFit**,
em português do Brasil. A ideia central é **consistência antes de intensidade**:
o app deve tornar fácil ver, num relance, se a pessoa está treinando com
regularidade — não medir performance.

## 1. Stack e restrições

- **Vite + React + TypeScript**. Sem bibliotecas de UI, sem CSS framework, sem
  gerenciador de estado externo: só React com `useState`/`useMemo`/`useCallback`
  e estilos inline. Sem dependências além de `react` e `react-dom`.
- **Sem backend, sem login, sem nuvem.** Todos os dados vivem em um único objeto
  JSON no `localStorage`, sob a chave `consistentfit-v1`.
- **Mobile-first.** O alvo é um celular adicionado à tela de início. Deve
  funcionar sem rolagem horizontal a partir de **320px** de largura. Largura
  máxima de conteúdo: 620px, centralizado.
- Publicável como site estático (GitHub Pages). Use `base: './'` no
  `vite.config.ts` para os caminhos funcionarem em subdiretório.
- Idioma: todo o texto de interface em português do Brasil. Nomes de variáveis e
  arquivos também em português (`dias`, `salvos`, `exercicios`, `temas.ts`).

## 2. Modelo de dados

Um único objeto persistido. Este é o contrato — respeite os nomes dos campos:

```ts
type Tipo = "f" | "c" | "a";        // força, core, aeróbico
type Repet = "nunca" | "semanal" | "quinzenal" | "mensal";
type TemaId = "papel" | "carbono" | "nevoa" | "fita";

type Cat =
  | "peito" | "costas" | "ombro" | "biceps" | "triceps" | "inferiores"
  | "core" | "aerobico" | "mobilidade" | "combinado";

/** Áreas do catálogo: categorias menos as que não descrevem um exercício. */
type AreaEx = Exclude<Cat, "aerobico" | "combinado">;

interface DiaInfo  {
  f?: boolean; c?: boolean; a?: boolean;
  nota?: string;
  feitos?: string[];     // exercícios já feitos naquele dia, em minúsculas
}
interface Agendamento {
  id: string;
  texto: string;
  tipos: Tipo[];
  inicio: string;        // "AAAA-MM-DD"
  repet: Repet;
  diasSemana: number[];  // 0=domingo … 6=sábado (usado em semanal/quinzenal)
}
interface TreinoSalvo { id: string; cat: Cat; nome: string; texto: string }
interface Exercicio   {
  id: string; area: AreaEx; nome: string;
  obs?: string;          // dica de execução
  carga?: string;        // "20 kg", "placa 5" — texto livre
  cargaEm?: string;      // "AAAA-MM-DD" em que a carga foi anotada
  fotos?: string[];      // ids das fotos da execução no IndexedDB (§7.1)
}

interface Dados {
  dias: Record<string, DiaInfo>;   // chave "AAAA-MM-DD"
  agendamentos: Agendamento[];
  salvos: TreinoSalvo[];
  exercicios: Exercicio[];
  metaAno: number;                 // 0 = sem meta
  anotacoes: string;
  tema: TemaId;
  cores: Partial<Record<Tipo, string>>;  // sobrescreve a cor padrão do tema
}
```

**Persistência:** salve com _debounce_ de 350ms após qualquer mudança. **Além
disso**, grave imediatamente nos eventos `pagehide` e `visibilitychange`
(quando ficar oculto) — senão, fechar o app logo após marcar um treino perde o
dado. Use um `ref` para o handler enxergar o estado atual sem se re-registrar.

**Carregamento tolerante:** ao ler o `localStorage`, mescle sobre um objeto
vazio padrão e sanitize: tema inválido volta ao padrão, `cores` não-objeto vira
`{}`, `exercicios` não-array vira `[]`. Dados corrompidos ou storage
indisponível ⇒ começa vazio, sem quebrar.

**Um dia sem nada é apagado:** se ao desmarcar sobrar um dia sem nenhum tipo e
sem nota, remova a chave de `dias` em vez de guardar um objeto vazio.

## 3. Navegação

Barra de 5 abas no topo, sempre visível: **Mês · Ano · Treinos · Tema · Dados**.

Cabeçalho acima da barra: o wordmark `Consistent` + `Fit` (o "Fit" na cor do
tipo aeróbico), a linha `constância antes de intensidade`, e à direita o ano
corrente — que vira o aviso `não salvou` se a gravação falhar.

Em telas ≤420px, reduza a fonte das abas via CSS com `!important` (os estilos
inline do botão têm precedência sobre a classe).

## 4. Aba Mês — a tela principal

### Calendário
Grade de 7 colunas, células quadradas (`aspect-ratio: 1`), com navegação
‹ mês ›. Cada célula mostra o número do dia e comunica **três coisas ao mesmo
tempo**:

- **Tipos treinados** — o fundo recebe as cores dos tipos marcados. Com dois
  tipos, divida a célula em duas faixas diagonais a 135°; com três, em três
  faixas. Texto sobre cor recebe `text-shadow` para legibilidade.
- **Treino agendado** — se há agendamento naquele dia (inclusive por
  recorrência), o fundo fica num tom de destaque e um pequeno triângulo aparece
  no canto superior direito.
- **Nota escrita** — um ponto discreto no rodapé da célula.

O dia de hoje tem borda tracejada; o dia selecionado, borda grossa. Abaixo da
grade, uma legenda com as quatro convenções (agendado + os três tipos).

Se não houver nenhum dia marcado nem agendamento, mostre uma dica curta
ensinando a tocar num dia. Ao tocar num dia, abre o **painel do dia** logo
abaixo — que deve **rolar sozinho para dentro da tela** (`scrollIntoView`), pois
em telas baixas o usuário não percebe que abriu.

### Painel do dia
1. Cabeçalho com a data por extenso e o dia da semana.
2. Rótulo `marcar o que você treinou` + três botões-chip (Força, Core,
   Aeróbico) que alternam o que foi feito naquele dia. Chip ativo = preenchido
   com a cor do tipo.
3. Campo de nota livre de uma linha.
4. **Treino do dia** — os treinos montados/agendados daquele dia (ver §5).
5. Botão `+ montar treino do dia` (ou `+ montar outro treino`, se já houver um),
   que abre o montador (§5).

### Resumo do mês
Card abaixo do painel, com:
- Número grande de **dias treinados no mês** sobre o total de dias do mês, e a
  porcentagem.
- **Comparação com o mês anterior** (`+3 vs mês anterior` / `igual ao mês
  anterior`), em cor positiva ou de alerta.
- **Melhor sequência** de dias consecutivos no mês (só aparece se ≥ 2).
- **Barras por semana** do mês (as linhas do calendário): coluna por semana,
  altura proporcional a dias treinados ÷ dias daquela semana, rótulo `4/7`.
  A largura de cada coluna acompanha quantos dias aquela semana tem.
- Contadores por tipo, cada um com uma faixa da cor do tipo no topo.

Em telas estreitas, o cabeçalho do resumo deve quebrar (`flexWrap`) em vez de
colidir.

Por fim, uma linha compacta com o **acumulado do ano**.

## 5. O treino do dia

Montar o treino e agendá-lo são **a mesma coisa**: o usuário monta o treino que
vai fazer — na hora de treinar ou dias antes — e escolhe se aquilo se repete.

### O montador (componente único, §5.1)
O **mesmo** painel de montar treino serve o dia (aba Mês) e a biblioteca
(aba Treinos). Quem usa o app aprende um jeito só. Ele tem, na ordem:

1. **Caixa de texto** — escrita livre, sempre disponível.
2. Três botões iguais, um painel aberto por vez:
   - **`treino salvo`** — os treinos da biblioteca agrupados por categoria, com
     o quadrado colorido do grupo. Cada toque **acrescenta o treino inteiro**
     como mais uma seção; dá para somar **quantos quiser** (bíceps + tríceps +
     core num treino só). Se o treino de origem não tem cabeçalho próprio, ele
     entra sob o nome da sua categoria em maiúsculas.
   - **`exercício`** — sanfona com as áreas que têm exercícios cadastrados,
     inserindo **agrupado por área** (algoritmo abaixo). Dentro da área aberta,
     os exercícios saem **repartidos por subgrupo e em ordem alfabética**, como
     no catálogo (§7), com o nome sem o colchete. A observação de execução vai
     no `title` do botão. Sem catálogo, explique onde cadastrar.

     Ao inserir, o exercício procura os seus dentro da seção da área: entra
     logo depois do último irmão do **mesmo subgrupo**, de modo que a seção
     fique com a mesma forma do catálogo (os sem subgrupo primeiro, depois um
     bloco por subgrupo) em vez de intercalar `[Glúteo]` e `[Quadríceps]` na
     ordem dos toques. Sem irmão, um subgrupo novo abre bloco no fim da seção.

     Um chip cujo exercício **já está no texto** fica marcado: fundo na cor da
     área, `✓` antes do nome e um `×` depois; tocá-lo **tira** o exercício do
     treino (a linha sai, e a seção que esvazia perde o título), em vez de
     adicionar de novo. O cabeçalho da área conta quantos dela já entraram
     (`2 ✓`), visível com a sanfona fechada. Estar ou não no treino é lido **do
     próprio texto** a cada render — não há lista paralela —, então vale também
     o que foi digitado à mão e apagar a linha no `ajustar` desmarca o chip na
     hora. Sem `onRemover` (o seletor usado fora do montador), o chip só soma.
   - **`ajustar`** — desabilitado enquanto não há texto. Mostra o treino linha a
     linha: tocar numa linha edita **só aquela linha** (nome/séries); o `×`
     remove o exercício; o `×` de um **título remove a seção inteira**. Uma
     seção que fica sem itens perde o título sozinha.

### Formulário do dia (`+ montar treino do dia`)
Montador + **Repetir** (`Só neste dia` / `Toda semana` / `A cada 15 dias` /
`Todo mês`; nas duas do meio, o seletor de dias da semana D S T Q Q S S,
iniciado no dia escolhido) + **Salvar treino do dia** e **cancelar**.

**Não há chips de tipo aqui.** Força/Core/Aeróbico são deduzidos dos cabeçalhos
do próprio texto ao gravar — uma decisão a menos para o usuário. (Os chips de
"marcar o que você treinou" no topo do painel são outra coisa e continuam.)

Um treino **novo** fica em rascunho até `Salvar treino do dia` (sair pergunta
antes de descartar); um treino **já criado**, aberto em `alterar`, grava a cada
toque, como o resto do app — trocar de aba no meio não pode perder nada.

#### Algoritmo de inserção agrupada (importante)
Ao tocar num exercício, **não** acrescente no fim do texto. Em vez disso:
- Se ainda não existe uma linha com o nome da área em MAIÚSCULAS, crie a seção:
  duas quebras de linha, `NOME DA ÁREA`, e a linha `- Nome do exercício — `.
- Se a seção já existe, insira a nova linha **no fim daquela seção** — o fim é
  a primeira linha em branco ou o próximo cabeçalho de área.

Assim, montar tocando Costas → Bíceps → Costas produz um texto organizado:

```
COSTAS
- Remada curvada — 
- Puxada alta — 

BÍCEPS
- Rosca direta — 
```

O traço `—` no fim é onde o usuário completa séries e repetições. **Tudo continua
sendo texto puro** — nada de estrutura rígida: edição manual e backup seguem
simples.

#### Regras de recorrência
Dado um agendamento e uma data, ele aparece naquele dia se:
- `nunca` — a data é exatamente `inicio`;
- `mensal` — o dia do mês é igual ao de `inicio` (e a data ≥ `inicio`);
- `semanal` — o dia da semana está em `diasSemana`;
- `quinzenal` — idem, **e** o número de semanas entre o início da semana da data
  e o da semana de `inicio` é par.

Nunca mostre ocorrências antes de `inicio`.

### Card do treino do dia
Cada treino aparece num card destacado com:
- Linha de contexto: a recorrência por extenso (`toda semana · seg, qua`) e os
  tipos deduzidos. **Se não repete e não há tipos, a linha some** — nada de
  escrever "não repete".
- Botões **alterar**, **guardar**, **excluir**, de larguras iguais. Excluir pede
  confirmação, avisando quando vai remover todas as repetições. **alterar**
  reabre o montador no lugar do card.
- **Prévia formatada** do treino (não uma caixa de edição): cabeçalhos de área
  em maiúsculas, exercícios como linhas com as séries alinhadas à direita em
  fonte monoespaçada. Limite a 6 linhas e mostre `+N linhas — toque para ver
  tudo`. Tocar na prévia abre a tela cheia. O nome sai **sem o colchete** de
  subgrupo; aqui não entram subtítulos de subgrupo — é prévia, e cada subtítulo
  custaria uma das 6 linhas. Quem separa por subgrupo é a tela cheia (§6).
- **guardar** abre nome + categoria (pré-sugerida) e grava na biblioteca. Com
  vários treinos no mesmo dia, só um painel fica aberto por vez, e a mensagem de
  confirmação deve carregar o id do treino para aparecer sob o card certo.

#### Sugestão de categoria ao salvar
Conte os cabeçalhos de área distintos no texto: **dois ou mais ⇒ `combinado`**;
exatamente um ⇒ aquela área. Sem cabeçalho, se o único tipo do treino for
aeróbico use `aerobico`; senão `combinado`. A mesma função serve o treino do dia
e a biblioteca.

## 6. Tela cheia do treino (o "abrir")

É aqui que se **acompanha o treino enquanto ele acontece**: marcar o que já foi
feito e anotar a carga de cada exercício.

Modal que ocupa a tela inteira, respeitando os recortes do aparelho
(`env(safe-area-inset-*)`), com a rolagem do fundo travada enquanto aberto.

Cabeçalho: título (data ou nome do treino), subtítulo de contexto, e os botões
`editar`/`ver` e `Fechar`.

Logo abaixo do cabeçalho, quando o treino tem exercícios e o dia é conhecido,
uma **barra de progresso** com `N/M feitos` e um botão `limpar`. Reserve a altura
dessa faixa (`minHeight`) para a lista não pular quando o botão `limpar` surgir
ao marcar o primeiro exercício.

**Dois modos:**

- **Visualização** (padrão quando há texto): interpreta o texto e o formata.
  - Linha que corresponde ao nome de uma área ⇒ **título de seção**, com o
    quadrado colorido da área e uma régua horizontal.
  - Exercício cujo nome traz `[Subgrupo]` ⇒ **subtítulo** miúdo em maiúsculas
    antes dele, e o nome desenhado sem o colchete. O subtítulo sai uma vez por
    sequência, não a cada linha: anuncia quando o subgrupo muda e cala enquanto
    ele continua, e um cabeçalho zera o estado (cada área anuncia os seus).
    Anunciar por sequência, e não reagrupando, mantém a tela na mesma ordem do
    texto — quem edita o texto reconhece o que vê.
  - O colchete é só apresentação: **todas as comparações seguem no nome
    inteiro**, que é o que casa a linha com o catálogo (observação, carga) e o
    que vai para as marcações de feito.
  - Qualquer outra linha **toda em maiúsculas** (2–40 caracteres, sem começar
    com `-`) ⇒ também vira título — assim o usuário cria seções próprias como
    `OBSERVAÇÕES`.
  - Linha começando com `-` ⇒ item: nome à esquerda, o que vier depois do `—`
    à direita em fonte monoespaçada (as séries). Cada item ganha ainda:
    - uma **caixa de marcar** à esquerda (em **toda** linha de exercício, esteja
      ela no catálogo ou não). Marcado = caixa preenchida e nome riscado; tocar
      no nome também alterna. As marcações pertencem **ao dia**, não ao treino:
      guardadas em `dias[chave].feitos` pelo nome em minúsculas, começam limpas
      no dia seguinte e somem com o dia. Um treino aberto pela biblioteca marca
      no dia de **hoje** (diga isso no rótulo do progresso).
    - uma **etiqueta de carga** abaixo do nome, só para exercícios do catálogo:
      mostra `20 kg 14/ago` ou, vazia, um `+ peso` tracejado. Tocar abre um campo
      inline; gravar escreve no **catálogo**, carimbando a data do dia que está
      sendo visto (não necessariamente hoje).
  - Demais linhas ⇒ parágrafo simples.
- **Edição**: a caixa de texto crua, com fonte de **16px** (abaixo disso o iOS
  dá zoom automático ao focar). Salva automaticamente. Um treino vazio abre
  direto neste modo.

**Segurar para ver o exercício:** o marcador `ⓘ` aparece ao lado do nome quando
o exercício do catálogo **tem observação escrita ou foto**; segurar por ~450ms
abre uma folha inferior com área, nome, a **última carga com a data**, a
explicação e as **fotos da execução** (§7.1), que podem ser adicionadas ali
mesmo — é na frente do aparelho que dá vontade de registrar o ajuste. A folha
abre para **qualquer** exercício do catálogo — sem observação, ela diz onde
escrever uma e convida a guardar uma foto, em vez de o gesto morrer sem
resposta. Detalhes que fazem o gesto funcionar no celular:

- arrastar mais de ~12px cancela (é rolagem, não um "segurar");
- toque rápido não faz nada;
- suprima seleção de texto e menu de contexto nessas linhas
  (`user-select: none`, `-webkit-touch-callout: none`, `onContextMenu` cancelado)
  — senão o navegador dispara a própria interface de seleção;
- vibre brevemente onde houver suporte (`navigator.vibrate`);
- `Escape` fecha **primeiro** o visor de foto, depois a folha, depois o modal. O
  handler de teclado da folha deve ler o estado por `ref`, senão dispara
  `setState` durante a renderização de outro componente; o do visor escuta em
  **fase de captura** e interrompe a propagação, senão a folha fecharia por
  baixo dele;
- a folha guarda o **id** do exercício, não uma cópia: assim ela acompanha uma
  foto adicionada ali mesmo, em vez de mostrar o estado de quando foi aberta.

O vínculo é **por nome**, não por id: assim uma linha digitada à mão também
ganha a explicação e a carga, e editar qualquer um dos dois no catálogo atualiza
todos os treinos (não fica cópia congelada). O mesmo vale para a marcação de
feito, que é guardada por nome.

## 7. Aba Treinos — duas sub-abas

Um seletor no topo alterna entre **Treinos** e **Exercícios** (uma 6ª aba
principal não caberia em 320px).

### Sub-aba Treinos (biblioteca)
Treinos completos salvos, agrupados por:
- **Força** — com subcategorias Peito, Costas, Ombro, Bíceps, Tríceps, Membros
  inferiores;
- **Core**, **Aeróbico**, **Mobilidade** — cada um com uma categoria só;
- **Combinado** — treinos que juntam mais de um grupo muscular (ex: bíceps +
  tríceps + core + mobilidade num treino só).

Cada grupo tem um quadrado colorido: a cor do tipo correspondente; **Mobilidade
usa um tom neutro**, porque não é força/core/aeróbico (ver §9). **Combinado usa
as três cores** — o mesmo corte diagonal das células de calendário com três
tipos, dizendo visualmente "mistura". Na listra vertical de 3px à esquerda dos
itens, empilhe as três cores de cima para baixo: o corte diagonal some numa
faixa tão estreita.

#### Editor de treino
**Um único** botão `+ Novo treino` no topo da sub-aba — nada de um `+ novo` por
categoria. O editor é: nome + o **montador do §5.1** + `Guardar em` (categoria).

A **categoria se ajusta sozinha** ao conteúdo enquanto o treino é novo (duas ou
mais áreas ⇒ Combinado; uma só ⇒ aquela área) e para assim que o usuário
escolher uma à mão. Se depois o conteúdo divergir da categoria escolhida, mostre
uma sugestão discreta (`pelo conteúdo, seria X — mover`) — que só move se
tocada: um treino arquivado nunca muda de gaveta sozinho.

Tocar num treino salvo abre **esse mesmo editor no lugar do card** — com juntar
treinos, exercícios e ajustar lista, não só a caixa de texto. Botões **Pronto**,
**abrir** (tela cheia, §6) e **excluir** (com confirmação). O treino em edição
não aparece na própria lista de "treino salvo" (juntar consigo mesmo só
duplicaria).

Treino **novo** = rascunho até `Salvar treino` (exige nome e texto); treino **já
salvo** grava a cada toque.

**A lista mostra só o que existe**: grupos e categorias sem nenhum treino não
aparecem. Um item mostra o nome e um resumo de uma linha: **`N exercícios`**
(contando linhas iniciadas por `-`), ou a primeira linha que não seja cabeçalho.
Com a biblioteca vazia, **um único** card explica para que serve.

### Sub-aba Exercícios (catálogo)
Só nomes de exercícios, por área, nesta ordem: **Membros inferiores, Core,
Peito, Ombro, Bíceps, Tríceps, Costas, Mobilidade**. Cada área mostra a
contagem e um `+ novo`.

**Subgrupos pelo nome.** Um nome que começa com `[Algo]` — `[Superior] Supino
inclinado` — declara o subgrupo muscular daquele exercício. Dentro da área, os
exercícios com subgrupo viram **seções** com um título pequeno em maiúsculas
(`SUPERIOR`) e a contagem ao lado; os sem subgrupo abrem a lista, sem título. As
seções vêm em ordem alfabética, e os exercícios dentro de cada uma também, pelo
nome **já sem o colchete** — que é como o nome aparece na lista, já que o
subgrupo virou o título. Ordenação alfabética ignora acento e maiúscula e lê
número como número (`Prancha 2` antes de `Prancha 10`); `[Medio]` e `[Médio]`
são o mesmo subgrupo, exibido com a primeira grafia escrita. `[Superior]`
sozinho, sem nome depois, não é subgrupo: continua sendo o nome inteiro.
O colchete é só apresentação do catálogo — o **nome completo** é o que vai para
o texto do treino e o que casa com o catálogo na tela cheia (§6).

Enquanto um exercício está aberto para edição, agrupe e ordene pelo nome de
**quando a edição começou**: senão o card saltaria de seção, e de posição dentro
dela, a cada letra digitada. Ele se acomoda no lugar certo ao fechar com Pronto.

**O colchete não se digita.** O cartão de edição abre com uma linha **Subgrupo**:
um chip por subgrupo que a área já tem, mais `+ novo`. Tocar num chip põe o
colchete no nome; tocar no chip aceso tira. `+ novo` troca a linha por um campo
(Enter ou `ok` confirma, Esc ou `×` desiste). O campo de nome mostra e edita
**só o nome**, sem o colchete — quem digitar `[Tibial] ` ali mesmo continua
criando o subgrupo: ele é reconhecido na hora e sobe para os chips.

A lista de chips vem dos **outros** exercícios da área, nunca do que está sendo
editado: senão cada letra digitada dentro de um colchete viraria um chip novo
piscando embaixo do dedo. Um subgrupo digitado com outra grafia (`gluteo`) adota
a que a área já usa (`Glúteo`). E um exercício que ficou só com o subgrupo, sem
nome, é **descartado** ao fechar, como já acontece com o nome vazio.

Um exercício tem **nome**, **observação de execução** (opcional) — é essa
observação que aparece no "segurar" da tela cheia —, **fotos** (§7.1) e a
**carga** (opcional),
texto livre (`20 kg`, `placa 5`, `12 cada lado`) com a data em que foi anotada.
A carga é a memória de quanto se levantou da última vez: ela é a mesma vista e
editada na tela cheia do treino (§6), e a data se atualiza sozinha a cada
alteração. Na lista, a carga aparece como uma etiqueta à direita do nome.
Editar é inline, com **Pronto** e **excluir**. Se o usuário criar um exercício e
sair sem digitar nome, **descarte-o** em vez de guardar uma linha vazia.

**Caixa de busca** no topo (só quando há exercícios): filtra pelo nome a cada
tecla, **ignorando acento e maiúscula** e casando em qualquer parte do nome —
quem nomeia `[Quadríceps] Agachamento no Smith` acha por `smith` ou por
`quadriceps`. O trecho encontrado fica destacado na cor da área; áreas sem
resultado somem inteiras; `×` (ou Esc) limpa. Durante a busca, esconda os
`+ novo` — criar ali produziria um item vazio que o filtro esconderia na hora.
O exercício aberto para edição continua visível mesmo se o nome deixar de casar,
para o card não sumir embaixo do dedo.

Áreas vazias colapsam (só cabeçalho + `+ novo`); a dica de ajuda aparece uma
única vez, quando o catálogo inteiro está vazio.

### 7.1 Fotos da execução

Texto corrido não descreve o ajuste de um banco nem o ângulo de uma pegada: o
exercício guarda até **6 fotos**, vistas e adicionadas em dois lugares — o
cartão de cadastro e a folha de execução do treino (§6). É o **mesmo
componente** nos dois, para as telas não divergirem.

**As fotos NÃO moram no `localStorage`.** Esta é a regra que sustenta o resto, e
foi aprendida do jeito difícil: a primeira versão guardava as fotos como data
URI dentro do objeto de dados, e uma única foto de qualidade já encheu o
`localStorage` de um iPhone (o limite é de uns 5 MB para o app inteiro, que é
rescrito por completo a cada alteração). Elas vão para o **IndexedDB**
(`consistentfit-fotos`, uma loja `fotos`, chave = id, valor = data URI), e o
exercício guarda só a **referência**: `fotos?: string[]` é uma lista de ids.

- **Gravar antes de referenciar.** `addFoto(id, foto): Promise<string | null>`
  grava no depósito, **espera a transação completar** e só então põe o id no
  estado. Estourar a cota aborta a transação (o erro vem de `tx.onabort`); a foto
  é recusada com aviso e nada fica referenciado. Devolve a mensagem de erro, ou
  `null` se entrou.
- **Redução antes de guardar.** Desenhe num `canvas` com o lado maior em
  **1600px** e exporte JPEG tentando `0.85 → 0.76 → 0.66 → 0.55` até o data URI
  caber em ~450 mil caracteres. Muita foto de execução é um infográfico com texto
  miúdo, que a 1000px fica ilegível. Uma foto de celular de 2 MB vira ~400 KB.
- **Quem apaga o quê.** Apagar uma foto, excluir o exercício, "apagar tudo" e
  importar um backup removem as fotos do depósito. Na abertura, uma **faxina**
  varre ids que nenhum exercício referencia (sobra de gravação interrompida) —
  sem nunca tocar nos ids gravados na sessão corrente, para não apagar uma foto
  cujo id ainda não chegou ao estado.
- **Migração.** Uma referência que comece com `data:` é o formato antigo: continua
  aparecendo normalmente e, na abertura, é gravada no depósito e trocada pelo id
  (só depois de gravada). Isso também esvazia o `localStorage`.
- Peça `navigator.storage.persist()` na abertura, para o navegador não despejar
  o depósito quando faltar espaço.
- A tela lê o depósito de forma **assíncrona**: o componente de imagem mantém um
  cache em memória e, até a foto chegar, desenha uma caixa do mesmo tamanho (sem
  pulo de layout).

**O backup continua sendo um arquivo só.** Ao exportar, as fotos são lidas do
depósito e **embutidas** como data URI em `exercicios[].fotos`; ao importar, cada
data URI é gravada no depósito e vira referência (uma foto que não couber é
largada e contada, sem derrubar a importação). O formato do arquivo não mudou,
então backups da versão anterior importam normalmente.

Na interface: miniaturas quadradas com `×` para apagar (com confirmação), um
ladrilho tracejado `+ foto` que some ao chegar no teto, e um **visor em tela
cheia** ao tocar na miniatura (setas quando há mais de uma, fecha ao tocar em
qualquer lugar). O `<input type="file" accept="image/*" multiple>` fica
escondido; **não** use `capture`, que tiraria a opção de escolher da galeria.
Na lista do catálogo, quem tem foto ganha uma miniatura de 30px na linha. A aba
Dados mostra quantas fotos existem e quanto ocupam.

Na importação, só aceite `data:image/(jpeg|png|webp);base64,…` — o valor acaba num
`<img src>`; `svg` fica de fora de propósito.

## 8. Aba Ano

- Navegação ‹ ano ›.
- Card de destaque: **dias treinados no ano** (um dia com **qualquer** um dos
  três tipos conta como 1), campo numérico de **meta anual**, barra de
  progresso e um indicador de ritmo comparando o esperado até hoje: `no ritmo`
  / `12 à frente` / `12 atrás`.
- Lista dos 12 meses: sigla, barra empilhada com um segmento por tipo, e o
  total de dias do mês à direita (cinza quando zero).
- Legenda dos três tipos + explicação do número à direita.
- Três contadores anuais por tipo.
- Campo livre **Anotações e objetivos**.

## 9. Aba Tema — aparência

### Quatro temas
Não são só recolorações: variam superfícies, contraste, **raio dos cantos** e
peso do título. Todos os raios da interface devem derivar do tema — nada de
valores fixos espalhados pelo código, senão os temas não se distinguem.

| Tema | Caráter | raio card / pequeno | paper / panel / deep | ink / soft / line / onDark | agenda / agendaInk |
|---|---|---|---|---|---|
| **Papel** | Quente e editorial | 14 / 10 | `#E8E7DD` `#F4F3EB` `#DAD9CC` | `#1A1B17` `#66675B` `#C8C7B8` `#F7F5EA` | `#E2E3D0` `#75795C` |
| **Carbono** | Escuro, bom à noite | 14 / 10 | `#141519` `#1E1F23` `#2A2B30` | `#EDECE5` `#9B9B94` `#35363C` `#12130F` | `#282A22` `#A8AC8C` |
| **Névoa** | Claro, frio e suave | 20 / 14 | `#EBEEF3` `#F7F8FA` `#DDE2EA` | `#151A22` `#697384` `#D3D9E2` `#F9FAFC` | `#DFE7F2` `#5E6D85` |
| **Fita** | Alto contraste, geométrico | 4 / 3 | `#F2F2F2` `#FFFFFF` `#E2E2E2` | `#000000` `#5A5A5A` `#BFBFBF` `#FFFFFF` | `#E8E8E8` `#3D3D3D` |

Cada tema traz seu próprio trio de cores para Força / Core / Aeróbico:

| Tema | Força | Core | Aeróbico |
|---|---|---|---|
| Papel | `#41609F` | `#9B7A20` | `#AC2722` |
| Carbono | `#5794D8` | `#AE8C37` | `#C13D34` |
| Névoa | `#4482C4` | `#9B7A20` | `#AC2722` |
| Fita | `#1D4ED8` | `#9B7A20` | `#AC2722` |

> **Por que trios diferentes:** as cores são a codificação dos dados. Cada trio
> foi validado contra a superfície do seu tema para (a) manter separação
> perceptual suficiente sob simulação de daltonismo protan/deutan e (b) ter
> contraste ≥3:1 com o fundo. O tema escuro **não pode** reaproveitar as cores
> do claro: elas caem fora da faixa de luminosidade adequada e o par
> dourado/vermelho deixa de se distinguir. Se alterar as cores, valide de novo.

Os cards de escolha de tema devem mostrar uma **miniatura desenhada com as
cores e o raio daquele tema**, para a escolha ser visual.

### Cores personalizáveis
O usuário pode sobrescrever cada uma das três cores com um `<input type="color">`,
com opção de voltar uma cor ao padrão ou restaurar todas. A cor escolhida vale
em todo o app: calendário, gráficos, legendas, chips. Mostre uma prévia de
"como fica" com as combinações de 1, 2 e 3 tipos.

### Fontes e estilo geral
- Títulos e corpo: **Archivo**; números, rótulos e etiquetas: **IBM Plex Mono**.
- Rótulos pequenos em maiúsculas com `letter-spacing` largo (o "eyebrow" que
  aparece em todo o app).
- Botões escurecem levemente ao toque; células do calendário encolhem um pouco
  — tudo dentro de `@media (prefers-reduced-motion: no-preference)`.
- Foco visível por teclado em todos os controles.
- A cor de fundo do `body` e a `<meta name="theme-color">` acompanham o tema.

## 10. Aba Dados — backup

- Texto explicando com franqueza que **os dados ficam só neste navegador**.
- Quatro contadores: dias, agendados, salvos, exercícios — e, quando houver,
  uma linha com **quantas fotos de execução** existem e quanto ocupam (§7.1).
- **Exportar backup** — baixa `consistentfit-AAAA-MM-DD.json` contendo
  `{ app, versao, exportadoEm, dados }`. Use um `Blob` + link temporário.
- **Importar backup** — lê o arquivo, **valida**, mostra num `confirm` o que vai
  entrar e o que será substituído, e só então aplica.
- **Apagar tudo** — com confirmação. **Preserva tema e cores**: aparência não é
  dado de treino.
- Dica de que, no celular, o arquivo vai para os downloads ou para a folha de
  compartilhamento.

### Regras de validação da importação (não confie no arquivo)
- Aceite tanto o formato exportado quanto um objeto de dados puro.
- Se nenhuma chave conhecida existir, **rejeite** com mensagem clara ("escolha
  um backup exportado pelo ConsistentFit").
- Descarte **individualmente** entradas inválidas e **conte** os descartes, para
  informar o usuário — nunca deixe uma entrada ruim derrubar a importação toda.
- Chaves de dia devem casar `^\d{4}-\d{2}-\d{2}$`; dias sem nenhum tipo e sem
  nota são descartados.
- Categoria ou área desconhecida **descarta a entrada inteira** (um treino sem
  categoria válida não teria onde aparecer). Já valores desconhecidos em campos
  secundários **caem num padrão seguro**: tipos inválidos são filtrados da
  lista, recorrência inválida vira `nunca`, tema inválido volta ao padrão.
- Exercício ou treino sem nome utilizável é descartado (ou recebe um nome
  genérico, no caso do treino salvo).
- `id` ausente ou repetido é regerado — ids duplicados quebrariam a renderização.
- Um agendamento semanal/quinzenal que chegar **sem dias da semana** recebe o
  dia da data de início, senão nunca apareceria no calendário.
- `metaAno` só é aceito se for número finito positivo.
- Fotos: só `data:image/(jpeg|png|webp);base64,…`, no máximo 6 por exercício e
  com um teto de tamanho por foto. O valor vai para um `<img src>` — nunca
  aceite `javascript:`, `data:text/html` ou `svg`.

## 11. Instalação como app (PWA leve)

- `manifest.webmanifest` com `display: standalone`, `start_url` e `scope`
  relativos (`./`), cores de tema e ícones 192/512 (inclusive `maskable`).
- **`apple-touch-icon.png` de 180×180 é obrigatório**: o iOS ignora favicon SVG
  e, sem esse PNG, usa um print da página como ícone da tela de início.
- Metas `apple-mobile-web-app-capable` e `viewport-fit=cover` para abrir sem a
  barra do navegador e permitir o uso das áreas seguras.
- Ícone: fundo escuro, três barras horizontais de comprimentos diferentes nas
  cores dos três tipos. Desenhe **sem cantos arredondados** (o sistema arredonda)
  e mantenha o conteúdo dentro da área central segura (raio ~205 num quadro de
  512), que o Android recorta em ícones circulares.

## 12. Princípios de qualidade

- **Nunca perca dados do usuário.** Gravação com debounce + descarga ao sair;
  importação validada; "apagar tudo" sempre confirmado.
- **Texto puro como formato.** O treino é texto; a formatação é uma leitura
  esperta dele. Isso mantém edição manual, busca e backup triviais.
- **Estado vazio ensina.** Toda lista vazia explica o que fazer — uma vez só,
  não por categoria.
- **Alvos de toque generosos** e nada de gesto que brigue com o navegador.
- **Acessibilidade**: `aria-label` em botões só com ícone, `aria-pressed` nos
  alternáveis, `aria-expanded` nas sanfonas, `role="status"` em confirmações,
  `role="dialog"` + `aria-modal` nos modais. Cor nunca é a única pista: sempre
  há rótulo ou legenda junto.
- **Verifique em 320px** e nos quatro temas antes de considerar pronto.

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
  gerenciador de estado externo: só React com hooks e estilos inline. Sem
  dependências além de `react` e `react-dom`.
- **Sem backend, sem login, sem nuvem.** Os dados vivem em um único objeto JSON
  no `localStorage`; só as fotos ficam fora dele, no IndexedDB (§7.1).
- **Mobile-first.** O alvo é um celular na mão, com o app adicionado à tela de
  início. Deve funcionar sem rolagem horizontal a partir de **320px** de largura.
  Largura máxima de conteúdo: 620px, centralizado. As medidas de conforto estão
  na §9.
- **Abre sem internet** (§11): nada é buscado de outros sites, nem as fontes.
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
  | "core" | "aerobico" | "equilibrio" | "mobilidade" | "combinado";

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
interface Anotacao    { em: string; carga: string }  // uma carga e o dia dela
interface Exercicio   {
  id: string; area: AreaEx; nome: string;
  obs?: string;          // dica de execução
  carga?: string;        // a mais nova: "20 kg", "placa 5" — texto livre
  cargaEm?: string;      // "AAAA-MM-DD" em que ela foi anotada
  historico?: Anotacao[]; // as anteriores, da mais antiga à mais nova (§7.3)
  fotos?: string[];      // ids das fotos da execução no IndexedDB (§7.1)
  modelo?: string;       // exercício do app cujas imagens ele mostra (§7.2)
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
  biblioteca?: string[];           // ids dos exercícios do app já entregues (§7.2)
  unificado?: boolean;             // os repetidos do catálogo já foram juntados (§7.2)
  prontos?: string[];              // ids dos treinos do app já entregues (§7.4)
}
```

### Onde cada coisa fica

| Lugar | Chave | O que guarda |
|---|---|---|
| `localStorage` | `consistentfit-v1` | o objeto `Dados` |
| `localStorage` | `consistentfit-ilegivel` | cópia intocada de dados que não puderam ser lidos |
| `localStorage` | `consistentfit-antes-de-unificar` | cópia dos dados de antes de juntar os exercícios repetidos (§7.2) |
| `localStorage` | `consistentfit-rascunho:<onde>` | treino em montagem ainda não salvo (§5) |
| `localStorage` | `consistentfit-fundo` | a cor de fundo do tema, para pintar a tela antes de o app carregar (§11) |
| IndexedDB | `consistentfit-fotos` | as fotos de execução e as miniaturas delas (§7.1) |
| Cache Storage | `consistentfit-<versão>` | o próprio app, para abrir sem internet (§11) |
| Cache Storage | `consistentfit-imagens-<hash>` | as imagens dos exercícios do app (§7.2, §11) |

### Regras de gravação

- **Atraso curto, com descarga na saída.** Salve com _debounce_ de 350ms após
  qualquer mudança. **Além disso**, grave imediatamente nos eventos `pagehide` e
  `visibilitychange` (quando ficar oculto) — senão, fechar o app logo após marcar
  um treino perde o dado. Mantenha num `ref` o estado mais novo, atualizado antes
  mesmo de a tela redesenhar: é ele que essa descarga grava. Com o app já
  escondido, grave na hora, sem esperar o atraso.
- **Nada digitado depende de um "ok".** No iPhone, tocar num botão nem sempre
  tira o foco do campo, então `onBlur` não basta. Peso, nome de exercício,
  subgrupo novo e linha em ajuste valem mesmo que a pessoa troque de aba, de dia
  ou feche o app sem confirmar.
- **Falha ao gravar aparece.** Se o `localStorage` recusar, mostre um aviso preso
  à barra de abas (§3) — à vista em qualquer aba e em qualquer ponto da rolagem —
  pedindo para exportar um backup. A próxima mudança tenta de novo.
- **Dados ilegíveis nunca são sobrescritos.** Se o registro não puder ser lido,
  copie-o para `consistentfit-ilegivel` antes de abrir vazio, avise no topo e
  ofereça `Baixar original` e `Descartar`. Enquanto existir esse registro, não
  faça a faxina das fotos: elas parecem sem dono, mas não são.
- **Leitura tolerante.** Mescle sobre um objeto vazio padrão e sanitize: tema
  inválido volta ao padrão, `cores` não-objeto vira `{}`, listas não-array viram
  `[]`.
- **Duas abas do navegador.** Escute o evento `storage`: se outra aba gravou e
  esta não tem nada pendente, recarregue os dados — senão a próxima gravação
  daqui apagaria o que foi feito lá.
- **Um dia sem nada é apagado:** se não sobrar tipo, nota nem exercício feito,
  remova a chave de `dias` em vez de guardar um objeto vazio.

### Definições usadas em todo o app

- **Dia treinado** é o que tem pelo menos um dos três tipos. Um dia só com
  anotação (descanso, viagem) não conta, nem no calendário nem no backup.
- **Hoje** é a data no fuso do aparelho e acompanha a virada do dia com o app
  aberto: confira a cada minuto e ao voltar do segundo plano. Quem estava olhando
  o mês corrente continua nele quando o mês vira.

## 3. Navegação

**Barra de 5 abas fixa no rodapé**, ao alcance do polegar: **Mês · Ano · Treinos
· Tema · Dados**, cada uma com ícone de traço e nome (12px). A aba atual tem o
ícone numa pílula cheia. Altura de 60px mais a área do traço de início do iPhone,
numa variável CSS (`--barra`) que o resto da interface usa para não ficar
embaixo dela.

- **Nunca esconda a barra conforme o foco de um campo**: ao tocar em "Pronto" com
  o teclado aberto, ela reapareceria embaixo do dedo e roubaria o toque.
- Tocar na aba em que já se está sobe ao topo; no Mês, já no topo, volta para o
  mês de hoje.
- Cada aba guarda o ponto da rolagem e volta nele.
- **Avisos que não podem passar despercebidos** ficam presos em cima da barra:
  falha ao gravar (§2) e, na falta dela, versão nova do app (§11). Meça a altura
  do aviso e some-a à da barra: nada pode ficar atrás dele, nem o fim da página
  nem os botões presos ao pé da tela (§5.2).

No topo, só o wordmark `Consistent` + `Fit` (o "Fit" na cor do tipo aeróbico,
ajustada para ser legível). A linha `constância antes de intensidade` fecha a
página, no rodapé do conteúdo.

**Quando algo abre no meio da página, a tela acompanha.** O painel do dia, o
montador e os cartões que abrem para edição rolam até ficar à vista, com folga
em cima e acima da barra. Um cartão que abre no lugar do item tocado não pode
saltar, mesmo que outro cartão se feche acima dele; ao terminar, o item continua
à vista. Respeite `prefers-reduced-motion`.

## 4. Aba Mês — a tela principal

### Calendário
Grade de 7 colunas, células quadradas (no mínimo 44px de altura), número de 16px,
com navegação ‹ mês ›. Trocar de mês fecha o dia aberto. Cada célula comunica
**três coisas ao mesmo tempo**:

- **Tipos treinados** — o fundo recebe as cores dos tipos marcados. Com dois
  tipos, divida a célula em duas faixas diagonais a 135°; com três, em três. O
  número fica claro ou escuro, **o que tiver mais contraste em todas as faixas**
  (§9).
- **Treino do dia** — se há agendamento naquele dia (inclusive por recorrência),
  o fundo fica num tom de destaque e um pequeno triângulo aparece no canto
  superior direito.
- **Anotação** — um ponto discreto no rodapé da célula.

**Hoje** tem o número num círculo cheio, como no calendário do celular. O **dia
aberto** ganha um anel solto da célula, que aparece igual sobre qualquer cor.
Abaixo da grade, uma legenda: treino do dia + os três tipos. O rótulo de
acessibilidade de cada célula diz tudo por extenso ("Dia 22, hoje, força e core,
tem treino").

Se não houver nenhum dia marcado nem agendamento, mostre uma dica curta
ensinando a tocar num dia. Ao tocar, abre o **painel do dia** logo abaixo.

### Painel do dia
1. A data por extenso e o dia da semana.
2. `O que você treinou?` + três botões (Força, Core, Aeróbico) que alternam o que
   foi feito. Ligado = preenchido com a cor do tipo.
3. Campo de anotação de uma linha.
4. **Treino do dia** — os treinos montados ou agendados daquele dia (§5).
5. Botão `+ Montar treino do dia` (ou `+ Montar outro treino`, se já houver um).

### Resumo do mês
Cartão abaixo do painel, com:
- Número grande de **dias treinados**, o total de dias do mês e a porcentagem.
- **Comparação com o mês anterior** por extenso: `3 a mais que em novembro até o
  dia 22`. O mês corrente ainda não acabou, então compare com **o mesmo trecho**
  do anterior; um mês fechado compara inteiro com inteiro. Sem comparação para
  meses futuros nem entre dois meses em branco.
- **Melhor sequência** de dias seguidos (só aparece se ≥ 2).
- **Barras por semana** (as linhas do calendário): altura proporcional a dias
  treinados ÷ dias daquela semana, rótulo `4/7`. A largura acompanha quantos dias
  a semana tem.
- Contadores por tipo, cada um com uma faixa da cor do tipo no topo.

Por fim, um cartão compacto com o **acumulado do ano** e os totais por tipo, e a
nota de que um só tipo já conta como dia treinado.

## 5. O treino do dia

Montar o treino e agendá-lo são **a mesma coisa**: o usuário monta o treino que
vai fazer — na hora de treinar ou dias antes — e escolhe se aquilo se repete.

### 5.1 O montador
O **mesmo** painel de montar treino serve o dia (aba Mês) e a biblioteca
(aba Treinos). Quem usa o app aprende um jeito só. Ele tem, na ordem:

1. **Caixa de texto** — escrita livre, sempre disponível. Cresce com o conteúdo:
   num celular, rolar dentro de uma caixa que está numa página que rola é onde o
   texto se esconde.
2. Três botões, um painel aberto por vez:
   - **`+ Exercício`** — sanfona com as áreas que têm exercícios cadastrados,
     inserindo **agrupado por área** (algoritmo abaixo). Dentro da área aberta,
     os exercícios saem **repartidos por subgrupo e em ordem alfabética**, como
     no catálogo (§7), com o nome sem o colchete. O título da área aberta fica
     preso ao alto enquanto a lista rola. Sem catálogo, explique onde cadastrar.

     **Cada exercício é uma linha com a foto dele** (56px: a primeira da pessoa ou
     a imagem do app; sem nenhuma, um `ⓘ`). A linha tem dois botões: tocar na
     **foto**, ou **segurar o dedo** em qualquer ponto dela, abre a ficha (§6), com
     as imagens, o comentário, as fotos e a carga; tocar no **nome** põe no treino.
     Aqui a ficha ganha um botão `Adicionar ao treino` ou `Tirar do treino`, que
     também a fecha: dá para olhar e escolher sem voltar à lista.

     A linha cujo exercício **já está no texto** fica marcada: fundo na cor da
     área, `✓` e um `×` à direita; tocar no nome **tira** o exercício do treino (a
     linha do texto sai, e a seção que esvazia perde o título). O cabeçalho da
     área conta quantos dela já entraram (`2 ✓`), visível com a sanfona fechada.
     Estar ou não no treino é lido **do próprio texto** a cada render — não há
     lista paralela —, então vale também o que foi digitado à mão, e apagar a
     linha no `Ajustar` desmarca a da lista na hora.
   - **`+ Treino`** — os treinos da biblioteca agrupados por categoria. Cada toque
     **acrescenta o treino inteiro** como mais uma seção; dá para somar quantos
     quiser (bíceps + tríceps + core num treino só). Se o treino de origem não
     tem cabeçalho próprio, entra sob o nome da sua categoria em maiúsculas. O que
     já entrou fica marcado como os exercícios, também lido do texto (pelos nomes,
     de modo que mudar as séries não desmarca), e tocar de novo tira os exercícios
     dele — uma ocorrência de cada, para o que veio de outro treino ficar.
   - **`Ajustar`** — desabilitado enquanto não há texto. Mostra o treino linha a
     linha, sem o colchete: tocar numa linha edita **só aquela linha** (nome e
     séries), gravando a cada letra; o `×` remove o exercício; o `×` de um
     **título remove a seção inteira**. Uma linha esvaziada sai ao fechar, e uma
     seção sem itens perde o título sozinha.

**O botão tocado fica sob o dedo.** Ao somar exercícios, a caixa de texto cresce
acima da lista e a empurraria a cada toque: compense a rolagem. O mesmo vale para o
título de uma área, quando abri-la fecha outra comprida acima. Para medir o quanto
compensar, use a caixa em volta do título: ele, aberto, fica preso ao alto e engana.

### 5.2 Formulário do dia
Montador + **Repetir** (`Só neste dia` / `Toda semana` / `A cada 15 dias` /
`Todo mês`; nas duas do meio, os dias da semana D S T Q Q S S, começando pelo dia
aberto) + **Salvar treino** e **Cancelar**, que ficam **presos ao pé da tela,
acima das abas**, enquanto se monta: a lista de exercícios é comprida.

**Não há botões de tipo aqui.** Força/Core/Aeróbico são deduzidos dos cabeçalhos
do próprio texto ao gravar — uma decisão a menos para o usuário. (Os botões de
"O que você treinou?" no topo do painel são outra coisa e continuam.)

- Um treino **novo** é um rascunho, guardado por dia (§2): sobrevive a trocar de
  dia, de aba e a fechar o app, até ser salvo ou cancelado (com confirmação). Não
  aparece no calendário nem vai no backup.
- Um treino **já criado**, aberto em `Alterar`, grava a cada toque. Se ele se
  repete, avise que a mudança vale para todos os dias dele. O editor **não some**
  se a repetição nova o tirar do dia aberto: diga por escrito que ele não vai
  aparecer ali.
- Sem nenhum dia da semana marcado, o treino ficaria guardado sem aparecer em
  lugar nenhum: mantenha os dias anteriores e peça para escolher um.

#### Algoritmo de inserção agrupada (importante)
Ao tocar num exercício, **não** acrescente no fim do texto. Em vez disso:
- Se ainda não existe uma linha com o nome da área, crie a seção: duas quebras de
  linha, `NOME DA ÁREA`, e a linha `- Nome do exercício — `. Reconheça o título
  com ou sem acento, maiúsculas ou dois-pontos (`BICEPS`, `Bíceps:`).
- Se a seção já existe, insira a nova linha **dentro dela**, logo depois do último
  irmão do **mesmo subgrupo** — a seção fica com a mesma forma do catálogo em vez
  de intercalar `[Glúteo]` e `[Quadríceps]` na ordem dos toques. Sem irmão, um
  subgrupo novo abre bloco no fim da seção; exercício sem subgrupo entra na
  frente.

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

#### Como ler uma linha
- **Item** é a linha que começa com `-`, ou com os marcadores de quem cola de
  outro app (`•`, `–`, `*`).
- O travessão `—` separa o nome das séries e manda sempre. Sem ele, vale o que se
  digita num teclado de celular — `Supino reto - 4x10`, `Supino reto: 4x10`,
  `Supino reto 4x10`, `Prancha - 45s` —, desde que o que vem depois pareça mesmo
  séries ou tempo: `Remada - pegada neutra` é um nome só.
- **Cabeçalho** é a linha toda em maiúsculas (2–40 caracteres, que não seja item).

#### Regras de recorrência
Dado um agendamento e uma data, ele aparece naquele dia se:
- `nunca` — a data é exatamente `inicio`;
- `mensal` — o dia do mês é igual ao de `inicio`; num mês mais curto, vale o
  último dia (um treino do dia 31 cai no 30 de novembro);
- `semanal` — o dia da semana está em `diasSemana`;
- `quinzenal` — idem, **e** o número de semanas entre o início da semana da data
  e o da semana de `inicio` é par.

Nunca mostre ocorrências antes de `inicio`.

**Trocar a repetição** de um treino vale a partir do dia que está aberto: a regra
nova tem de incluí-lo. `Só neste dia`, escolhido no dia 22, é o 22 — não a data em
que a repetição começou. Mantenha o `inicio` original sempre que ele servir.

### 5.3 Cartão do treino do dia
- Linha de contexto: a recorrência por extenso e os tipos deduzidos (`Toda semana
  (seg, qua) · força`). **Se não repete e não há tipos, a linha some**.
- **Prévia formatada** (não uma caixa de edição): cabeçalhos em maiúsculas,
  exercícios como linhas com as séries à direita em fonte monoespaçada. Limite a
  6 linhas (`e mais 4 linhas`). O nome sai **sem o colchete** de subgrupo; aqui não
  entram subtítulos de subgrupo, que custariam as poucas linhas da prévia.
- A prévia inteira abre a tela cheia, e termina num botão cheio que diz em que pé
  está o treino: `Abrir treino`, `Continuar (3 de 8)` ou `Treino completo`.
- Botões **Alterar**, **Guardar** e **Excluir**, de larguras iguais. Excluir pede
  confirmação, avisando quando vai remover todas as repetições.
- **Guardar** abre nome + categoria (pré-sugerida) e grava na biblioteca. Com
  vários treinos no mesmo dia, só um painel fica aberto por vez, e a confirmação
  aparece sob o cartão certo.

#### Sugestão de categoria ao salvar
Conte os cabeçalhos de área distintos no texto (Aeróbico incluído): **dois ou mais
⇒ `combinado`**; exatamente um ⇒ aquela área. Sem cabeçalho, se o único tipo do
treino for aeróbico use `aerobico`; senão `combinado`. A mesma função serve o
treino do dia e a biblioteca.

## 6. Tela cheia do treino

É aqui que se **acompanha o treino enquanto ele acontece**, com o celular numa mão:
marcar o que já foi feito e anotar o peso de cada exercício.

Modal que ocupa a tela inteira, respeitando os recortes do aparelho
(`env(safe-area-inset-*)`), com a rolagem do fundo travada enquanto aberto.
Cabeçalho com título (data ou nome do treino), contexto, `Editar`/`Ver` e
`Fechar`; embaixo, uma **barra de progresso** com `3 de 8 feitos`.

**Dois modos:**

- **Visualização** (padrão quando há texto): interpreta o texto e o formata.
  - Nome de uma área ⇒ **título de seção**, com o quadrado colorido e uma régua.
    Qualquer outro cabeçalho também vira título — assim o usuário cria seções
    próprias como `OBSERVAÇÕES`.
  - Exercício cujo nome traz `[Subgrupo]` ⇒ **subtítulo** em maiúsculas antes
    dele, e o nome desenhado sem o colchete. O subtítulo sai uma vez por
    sequência: anuncia quando o subgrupo muda e cala enquanto ele continua, e um
    cabeçalho zera o estado. Anunciar por sequência, e não reagrupando, mantém a
    tela na mesma ordem do texto.
  - Cada exercício ocupa duas linhas: o **nome** (17px) sozinho na primeira; na
    segunda, as **séries** em fonte monoespaçada e o **peso** à direita. Se não
    couberem lado a lado, o peso desce, em vez de se espremer.
  - **Caixa de marcar** à esquerda (em toda linha de exercício, esteja ela no
    catálogo ou não). A margem esquerda inteira do exercício marca, não só o
    quadradinho; tocar no nome ou nas séries também. Marcado = caixa cheia e nome
    riscado. As marcações pertencem **ao dia**, não ao treino: guardadas em
    `dias[chave].feitos` pelo nome em minúsculas, começam limpas no dia seguinte.
    Um treino aberto pela biblioteca marca no dia de **hoje** (`3 de 8 feitos
    hoje`).
  - **Peso**, só para exercícios do catálogo: mostra `20 kg 14/ago` ou, vazio, um
    `+ peso` tracejado. É a anotação do dia que está sendo visto ou, se não houver,
    a mais nova. Tocar abre um campo ali mesmo; gravar **anota a carga naquele dia**
    (§7.3) — num dia que ainda não chegou, no de hoje. Vale mesmo sem o `ok`: ao
    abrir o peso de outro exercício ou uma ficha, fechar o treino ou sair do app. O
    `ok` sem mudança também anota: confirma que hoje o peso foi o mesmo. Em branco,
    o `ok` apaga a anotação que estava ali; sem ele, em branco não muda nada.
  - **Terminou, marcou o dia.** Ao marcar o último exercício, o dia ganha sozinho os
    tipos do treino (força, core, aeróbico): os dos cabeçalhos de área; sem eles, os
    das áreas dos exercícios no catálogo, menos os que estão sob o título
    `AQUECIMENTO`; por fim, o da categoria do treino guardado. Equilíbrio e
    mobilidade não marcam tipo nenhum.
    O cabeçalho confirma: `Treino concluído. Força marcado no calendário`. Desmarcar
    um exercício em seguida desfaz só o que foi marcado assim, nunca o que já estava.
  - **Tela acesa** (Wake Lock) enquanto o treino está aberto e não terminou. O sistema
    desfaz o pedido quando o app sai da frente: refaça na volta e no próximo toque.
  - No fim da lista, `Desmarcar tudo` — só os exercícios **deste** treino, porque o
    dia pode ter outros.
  - Demais linhas ⇒ parágrafo simples.
- **Edição**: a caixa de texto crua. Salva na hora. Um treino vazio abre direto
  neste modo.

**A ficha do exercício.** Um botão `ⓘ` aparece ao lado do nome quando o exercício tem
observação, imagem ou peso, e abre a ficha com um toque. **Segurar** por ~450ms
abre a ficha de **qualquer** exercício do catálogo — sem observação, ela diz onde
escrever uma e convida a guardar uma foto. É uma folha inferior com área,
subgrupo, nome, o **último peso com a data**, as imagens, a explicação, o
**histórico de carga** (§7.3) e as **fotos da execução** (§7.1), que podem ser
adicionadas ali mesmo — é na frente do aparelho que dá vontade de registrar o
ajuste. O que é comprido rola dentro da folha, com `Fechar` sempre à mão. **É a mesma
peça ao montar um treino** (§5.1). Detalhes que fazem o gesto funcionar no celular:

- arrastar mais de ~12px cancela (é rolagem, não um "segurar");
- soltar o dedo gera um clique, que cai no que a ficha recém-aberta pôs embaixo
  dele: o fundo a fecharia, e uma imagem abriria o visor. Na ficha só vale o toque
  que também começou nela; na lista, ignore o clique do toque que segurou;
- suprima seleção de texto e menu de contexto nessas linhas
  (`user-select: none`, `-webkit-touch-callout: none`, `onContextMenu` cancelado);
- vibre brevemente onde houver suporte (`navigator.vibrate`);
- `Escape` fecha **primeiro** o visor de foto, depois a ficha, depois o modal. O
  visor escuta no `document` em **fase de captura**, a ficha no `<html>` e o modal no
  `document`; cada um interrompe a propagação para o seguinte;
- a página de baixo não rola com uma tela aberta em cima; telas empilhadas contam
  juntas, e só a última a fechar devolve a rolagem;
- a ficha guarda o **id** do exercício, não uma cópia: assim ela acompanha uma
  foto adicionada ali mesmo.

### O vínculo entre o treino e o catálogo é o nome
Não há id no texto: assim uma linha digitada à mão também ganha a explicação e o
peso, e editar o catálogo atualiza todos os treinos. Procure nesta ordem:

1. o nome igual, sem distinguir maiúsculas;
2. o mesmo nome com outro acento (`[Medio]`/`[Médio]`);
3. o nome sem o subgrupo — é o que mantém ligados os treinos montados antes de o
   exercício ganhar ou trocar de subgrupo. Só com **candidato único**: entre
   `[Lateral] Elevação` e `[Frontal] Elevação`, a linha `Elevação` não é ligada a
   nenhum dos dois.

**Renomear no catálogo leva junto** os treinos agendados, os salvos e as marcações
de feito. Se o nome antigo era de dois exercícios, não mexa nos treinos: não dá
para saber de qual deles se trata.

## 7. Aba Treinos — duas sub-abas

Um seletor no topo alterna entre **Treinos** e **Exercícios**.

### Sub-aba Treinos (biblioteca)
Treinos completos salvos, agrupados por:
- **Força** — com subcategorias Peito, Costas, Ombro, Bíceps, Tríceps, Membros
  inferiores;
- **Core**, **Aeróbico**, **Equilíbrio e agilidade**, **Mobilidade** — cada um com
  uma categoria só;
- **Combinado** — treinos que juntam mais de um grupo muscular.

Cada grupo tem um quadrado colorido: a cor do tipo correspondente; **Equilíbrio e
agilidade e Mobilidade usam um tom neutro**, porque não são força/core/aeróbico. **Combinado usa as três
cores** — o mesmo corte diagonal das células de calendário com três tipos. Na
listra vertical de 4px à esquerda dos itens, empilhe as três cores de cima para
baixo: o corte diagonal some numa faixa tão estreita.

#### Editor de treino
**Um único** botão `+ Novo treino` no topo — nada de um `+ novo` por categoria. O
editor é: nome + o **montador da §5.1** + `Guardar em` (categoria).

A **categoria se ajusta sozinha** ao conteúdo enquanto o treino é novo e para
assim que o usuário escolher uma à mão. Se depois o conteúdo divergir, mostre uma
sugestão discreta (`Pelo conteúdo, seria Combinado. Mover?`) — que só move se
tocada: um treino arquivado nunca muda de gaveta sozinho.

Tocar num treino salvo abre **esse mesmo editor no lugar do cartão**, sem subir o
teclado. Botões **Pronto**, **Abrir** (tela cheia, §6) e **Excluir** (com
confirmação). O treino em edição não aparece na própria lista de `+ Treino`.

Treino **novo** = rascunho guardado até `Salvar treino` (exige nome e texto);
treino **já salvo** grava a cada toque.

**A lista mostra só o que existe**: grupos e categorias sem nenhum treino não
aparecem. Um item mostra o nome e um resumo de uma linha: `8 exercícios`, ou a
primeira linha que não seja cabeçalho. Com a biblioteca vazia, **um único** cartão
explica para que serve.

### Sub-aba Exercícios (catálogo)
Nesta ordem: **Membros inferiores, Core, Peito, Ombro, Bíceps, Tríceps, Costas,
Equilíbrio e agilidade, Mobilidade**. Cada área mostra a contagem e um botão `+ Novo`.

**Subgrupos pelo nome.** Um nome que começa com `[Algo]` — `[Superior] Supino
inclinado` — declara o subgrupo muscular daquele exercício. Dentro da área, os
exercícios com subgrupo viram **seções** com um título pequeno em maiúsculas
(`SUPERIOR`) e a contagem ao lado; os sem subgrupo abrem a lista, sem título. As
seções vêm em ordem alfabética, e os exercícios dentro de cada uma também, pelo
nome **já sem o colchete** — que é como ele aparece na lista. A ordenação ignora
acento e maiúscula e lê número como número (`Prancha 2` antes de `Prancha 10`);
`[Medio]` e `[Médio]` são o mesmo subgrupo, exibido com a primeira grafia escrita.
`[Superior]` sozinho, sem nome depois, não é subgrupo.
O colchete é só apresentação — o **nome completo** é o que vai para o texto do
treino e o que casa com o catálogo na tela cheia (§6).

**O colchete não se digita.** O cartão de edição abre com uma linha **Subgrupo**:
um botão por subgrupo que a área já tem, mais `+ novo`. Tocar num deles põe o
colchete no nome; tocar no aceso tira. `+ novo` troca a linha por um campo que
vale **desde a primeira letra** (`×` ou Esc volta ao subgrupo de antes). O campo de
nome mostra e edita **só o nome** — quem digitar `[Tibial] ` ali mesmo continua
criando o subgrupo. A lista vem dos **outros** exercícios da área, nunca do que
está sendo editado: senão cada letra digitada viraria um botão novo piscando
embaixo do dedo. Um subgrupo digitado com outra grafia (`gluteo`) adota a que a
área já usa (`Glúteo`).

Um exercício tem **nome**, **como executar** (opcional; é o que aparece na ficha
da §6), **peso da última vez** (texto livre, com a data em que foi anotado e o
histórico embaixo, §7.3) e **fotos** (§7.1). O peso é o mesmo visto e editado na tela
cheia do treino. Na lista, aparece à direita do nome, com a miniatura da primeira
foto ou, sem foto, da imagem do app (§7.2).

- O **nome e o peso só vão para o catálogo ao terminar** (Pronto, abrir outro cartão
  ou sair da tela): assim o cartão não salta de seção a cada letra, a troca de nome
  chega inteira aos treinos, e um peso pela metade não entra no histórico. Com o app
  indo para segundo plano, guarde os dois na hora. O peso que não mudou mantém a
  data. Os outros campos gravam a cada letra.
- Exercício novo que ficou **sem nome e sem nada anotado** é descartado. Se já
  tinha nome, mantém o de antes; se tem anotação ou foto, vira `Sem nome`.
- O teclado só sobe sozinho num exercício novo: ao tocar num que já existe, ele
  cobriria o que se quer ver.
- Se o nome digitado for outro jeito de dizer um exercício que já está no catálogo
  (§7.2), avise embaixo do campo: `Já está na lista: Prancha frontal`, com a área
  quando for outra. É só um aviso: quem quiser os dois pode ter.

**Caixa de busca** no topo (só quando há exercícios): filtra pelo nome a cada
tecla, **ignorando acento e maiúscula** e casando em qualquer parte do nome —
inclusive no subgrupo. O trecho encontrado fica destacado; áreas sem resultado
somem inteiras; `×` (ou Esc) limpa. Durante a busca, esconda os `+ Novo`. O
exercício aberto para edição continua visível mesmo se o nome deixar de casar.

**As áreas começam todas fechadas**, só com nome, contagem e `+ Novo`: tocar no
nome abre ou fecha, e várias podem ficar abertas. Trocar de aba e voltar não as
fecha. Aberta, o cabeçalho fica preso ao alto da tela enquanto se rola, para
fechá-la do meio da lista. `+ Novo` abre a área; a busca mostra os achados mesmo
nas fechadas; fechar uma área com um cartão em edição vale como "Pronto". A dica
de ajuda aparece uma única vez, quando o catálogo inteiro está vazio.

### 7.1 Fotos da execução

Texto corrido não descreve o ajuste de um banco nem o ângulo de uma pegada: o
exercício guarda até **6 fotos**, vistas e adicionadas em dois lugares — o
cartão de cadastro e a ficha de execução do treino (§6). É o **mesmo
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
- **O iPhone derruba a conexão** com o banco quando o app passa um tempo em
  segundo plano, às vezes sem avisar. Uma falha que não seja de espaço abre outra
  conexão e tenta mais uma vez — por isso toda operação precisa poder se repetir
  sem efeito dobrado.
- **O tamanho é o da tela do iPhone, sem sobra.** Desenhe num `canvas` com o lado
  maior em **1320px**, a largura do maior modelo (sobre fundo branco: o JPEG não
  tem transparência; com `imageSmoothingQuality = "high"`), e exporte JPEG tentando
  `0.72 → 0.62 → 0.52` até o data URI caber em ~280 mil caracteres. Uma foto de
  celular de 3 MB vira 150 a 200 KB. Comparadas naquela tela, 1320 e 1600px não se
  distinguem, nem ampliadas, e a menor pesa metade; a 1000px, o texto miúdo de um
  infográfico já sofre. Solte a memória do canvas ao terminar
  (`width = height = 0`): o iPhone limita a soma deles.
- **Miniaturas de verdade nas listas.** Uma foto inteira aberta num quadrado de
  40px custa uns 5 MB de memória; com dezenas de exercícios fotografados, isso
  derruba um celular. Gere uma versão de ~264px, **uma de cada vez**, e guarde-a no
  depósito ao lado da foto (chave `<id>:mini`): feita uma vez, a lista nunca mais
  abre a foto inteira. Em memória, das fotos inteiras, mantenha só as últimas 8.
- **Fotos maiores que o necessário** — guardadas por uma versão antiga do app ou
  vindas de um backup — são reduzidas em segundo plano na abertura e depois de
  importar, uma a uma, junto com a miniatura e **na mesma transação**: ou tudo fica
  gravado, ou a foto continua como estava. Fechar o app no meio não perde nada.
  Antes de gravar, confira se a foto ainda existe: ela pode ter sido apagada nesse
  meio-tempo.
- **Quem apaga o quê.** Apagar uma foto, excluir o exercício, "apagar tudo" e
  importar um backup removem do depósito as fotos e as miniaturas delas. Na
  abertura, uma **faxina** varre ids que nenhum exercício referencia (sobra de
  gravação interrompida) — sem nunca tocar nos ids gravados na sessão corrente.
- **Migração.** Uma referência que comece com `data:` é o formato antigo: continua
  aparecendo normalmente e, na abertura, é gravada no depósito e trocada pelo id
  (só depois de gravada).
- Peça `navigator.storage.persist()` na abertura, para o navegador não despejar
  o depósito quando faltar espaço.
- A tela lê o depósito de forma **assíncrona**: até a foto chegar, desenhe uma
  caixa do mesmo tamanho (sem pulo de layout). Uma foto que não existe mais no
  aparelho diz isso, em vez de ficar em branco.

**O backup continua sendo um arquivo só.** Ao exportar, as fotos são lidas do
depósito e **embutidas** como data URI em `exercicios[].fotos` (sem as miniaturas,
que se refazem); as que não puderem ser lidas são contadas e avisadas. Ao importar, cada data URI é gravada no depósito
e vira referência (uma foto que não couber é largada e contada, sem derrubar a
importação).

Na interface: miniaturas quadradas com `×` para apagar (com confirmação) e um
ladrilho tracejado com uma câmera, que some ao chegar no teto. O
`<input type="file" accept="image/*" multiple>` fica escondido; **não** use
`capture`, que tiraria a opção de escolher da galeria. A aba Dados mostra quantas
fotos existem e quanto ocupam.

**Visor em tela cheia** ao tocar na miniatura, sobre fundo preto: tocar na foto a
amplia 2,5× **no ponto tocado** (e arrasta-se para ver o resto); tocar de novo
volta. Setas quando há mais de uma. `Fechar`, ou tocar fora da foto, fecha.

Na importação, só aceite `data:image/(jpeg|png|webp);base64,…` — o valor acaba num
`<img src>`; `svg` fica de fora de propósito.

### 7.2 Exercícios que vêm com o app
São 261, em todas as áreas: polia, polia dupla, smith, halteres, barra, máquinas,
TRX, BOSU, peso do corpo, equilíbrio e mobilidade. Cada um tem id fixo, área, subgrupo, nome, **outros
nomes** pelos quais é conhecido, o texto de como executar (a primeira frase diz a
posição ou o ajuste: altura da polia, ângulo do banco) e duas imagens, início e fim,
em `public/exercicios`. As imagens saem de uma cena 3D própria (`estudio/`), sempre com
o mesmo boneco, a seta do movimento, o ângulo do banco, a altura da polia e o músculo
principal em vermelho.

**A entrega ao catálogo** acontece ao abrir o app, ao importar um backup e depois de
"apagar tudo", e **uma vez só por exercício**: `biblioteca` guarda os ids já
entregues. O que a pessoa excluir não volta; os que o app ganhar no futuro entram
sozinhos. Depois de entregue, é um exercício como outro qualquer.

**Não repita o que a pessoa já cadastrou.** Compare o conjunto de palavras do nome,
sem subgrupo, acento, plural, gênero, conectivos e ordem, e com equivalências
(cabo = polia, barra guiada = smith, "de baixo para cima" = polia baixa…), contra o
nome e os outros nomes. "Abdução com pé no cabo" é a "Abdução em pé no cabo";
"Corda", em tríceps, é o tríceps corda. O mesmo nome pode ser um exercício em cada
área ("Remada alta na polia" em costas, com os cotovelos abertos, e em ombro, rente
ao corpo): prefira o da área em que a pessoa o pôs. Achado um igual, não acrescente
nada: só preencha o texto se estiver vazio e ligue as imagens se ele não tiver foto.
Na dúvida ("Supino inclinado", sem dizer o aparelho), **não** é igual: imagem errada
no exercício da pessoa é pior do que um exercício a mais.

**Uma lista só, uma vez por catálogo** (`unificado`): antes da entrega, junte o que a
pessoa tem repetido. De cada grupo de iguais fica um: o dela antes da cópia do app e,
entre dois dela, o que está na área certa ou já tem o nome do app. Ele fica com as
anotações de carga e as fotos de todos e a observação que a pessoa escreveu. O nome dela
não muda, só ganha subgrupo se estava solto. **Os treinos e as marcações de feito
passam para o nome que ficou**; texto livre e exercícios que o app não reconhece não
são tocados. Como não tem volta, guarde antes uma cópia dos dados
(`consistentfit-antes-de-unificar`); se algo falhar, abra com tudo como estava.

**Repetidos que aparecerem depois:** quando a lista de outros nomes cresce, um
exercício da pessoa pode passar a ser reconhecido depois da entrega. Ao abrir, junte os
dois: fica o dela, com as imagens, e sai a cópia do app, só se ela estiver intocada
(sem peso, foto ou texto mudado) e fora de qualquer treino.

**Um nome que era apelido pode virar exercício.** Se o exercício da pessoa mostrava a
imagem de um parecido e agora há um só para ele, passe a imagem e o texto do app para
o certo (o que ela escreveu fica), uma vez só. O que emprestava a imagem constava como
entregue sem nunca ter entrado na lista: entra nessa hora.

**Subgrupos:** use a grafia que a área já tem ("Posteriores", "Medio") antes de criar
outra, e trate como um só os que dizem o mesmo ("Dorsal" e "DORSAL (latíssimo)").

**As imagens** aparecem lado a lado, `1. Início` e `2. Fim`, no alto da ficha de
execução (§6) e no cartão de edição. Lá, `Tirar estas imagens` e `Usar as imagens do
app` as ligam e desligam em qualquer exercício que o app reconheça, tenha ele foto da
pessoa ou não; só pergunte antes se o nome não for reconhecido, porque aí elas não
voltam. Tocar abre o visor. Na miniatura da lista, quem está deitado aparece inteiro,
e as etiquetas e os ângulos ficam de fora: ali não daria para ler. As imagens não
contam no limite de fotos nem entram no backup: o exercício guarda só o `modelo`,
que na importação precisa ser um id conhecido.

### 7.3 Histórico de carga
Cada carga fica guardada com o **dia em que foi usada**: `carga` e `cargaEm` são a mais
nova, e as anteriores vão para `historico`. Uma por dia: anotar de novo no mesmo dia
corrige. Num treino de um dia que passou, a carga entra naquele dia, sem mudar a atual.
Guarde no máximo 300 por exercício, largando as mais antigas. Só três funções puras
(`src/carga.ts`) escrevem nesses campos, para os três nunca discordarem.

Na ficha (§6) e no cartão do catálogo, embaixo do peso:

- **Gráfico** de linha com ponto, a partir de dois dias. A distância entre os pontos é a
  do calendário; o eixo vertical vai de um número redondo a outro, sem começar do zero.
  Em cima, a anotação mais nova com a data e a mudança desde a primeira (`+12,5 kg desde
  3/set`). Tocar ou arrastar o dedo no gráfico troca essa leitura pela do dia mais
  próximo. A linha tem a cor da área, com contraste corrigido; os textos, a cor do texto.
- **A carga é texto livre, e o gráfico lê o número dela**: `22,5 kg`, `placa 5`, `45 s`,
  `12kg (na polia) / 5 placas no pulley`. Séries (`3x`) não contam, um número sem medida
  acompanha os outros e, havendo vários, vale o maior. Medidas diferentes não se
  misturam: fica a que rende mais pontos entre as da anotação mais nova (no empate, o
  peso), e uma linha diz quantas ficaram só na lista. Segundos e minutos são a mesma:
  `45 s`, `1 min` e `1:30` viram 45, 60 e 90.
- **Com muitas anotações**, a linha passa por todas, mas só algumas ganham bolinha.
- **`Ver as 8 anotações`** abre a lista, da mais nova à mais antiga, com o texto como foi
  escrito. O `×` apaga uma, com confirmação; apagada a mais nova, volta a valer a de antes.
- Com uma anotação só, diga que o gráfico aparece quando houver peso em outro dia.

Quem já usava o app começa com uma anotação por exercício: antes só a última era guardada.

### 7.4 Treinos que vêm com o app
Seis treinos de preparação para o ski, em **Combinado**: dois de força (A e C), dois de
equilíbrio e agilidade (B e D), um extra no BOSU e um aquecimento para a montanha
(`src/treinos-prontos.ts`). Trazem séries, descanso e cadência em cada linha e, no fim,
uma progressão por semana, sem datas.

- **Entrega** como a dos exercícios (§7.2): ao abrir, ao importar e depois de "apagar
  tudo", uma vez só por treino. `prontos` guarda os ids já entregues: o que a pessoa
  excluir não volta sozinho, e o que ela mudar não é refeito. Um treino que o app ganhar
  depois entra no lugar dele entre os do app (o C logo depois do B), não no fim da lista.
- **Excluiu sem querer?** Enquanto faltar algum, o fim da lista de treinos mostra
  `1 treino do app excluído`, fechado para não incomodar quem excluiu de propósito.
  Aberto, cada um tem `Trazer de volta`: ele volta como veio, no lugar dele entre os
  treinos do app, e a tela vai até ele. Com o editor aberto, essa linha some.
- **No código, cada exercício é o id da biblioteca.** Na entrega, o id vira o nome que ele
  tem no catálogo **daquela pessoa**: se ela o chama de outro jeito ou o pôs em outro
  subgrupo, é assim que ele entra, e a ficha, o peso e as fotos já saem ligados.
- **Sob `AQUECIMENTO`, o nome vai sem o subgrupo**: não precisa de subtítulo, e um
  exercício que se repete na parte principal é marcado como feito em separado.
- `BOSU (OPCIONAL)` e `SEMANA A SEMANA` são títulos comuns, não áreas.

## 8. Aba Ano

- Navegação ‹ ano ›.
- Cartão de destaque: **dias treinados no ano**, campo numérico de **meta**, barra
  de progresso e um indicador de ritmo comparando com o esperado até hoje: `No
  ritmo da meta` / `12 dias à frente do ritmo` / `3 dias atrás do ritmo`.
- Três contadores anuais por tipo, com o quadrado da cor: servem de legenda para as
  barras logo abaixo.
- Lista dos 12 meses: sigla, barra empilhada com um segmento por tipo e, à
  direita, o total de dias (apagado quando zero). A barra soma **treinos por
  tipo** e o número é de **dias**: diga isso no cabeçalho das duas colunas.
- Campo livre **Anotações e objetivos**.

## 9. Aba Tema — aparência

### Quatro temas
Não são só recolorações: variam superfícies, contraste, **raio dos cantos** e
peso do título. Todos os raios da interface devem derivar do tema — nada de
valores fixos espalhados pelo código, senão os temas não se distinguem.

| | Papel | Carbono | Névoa | Fita |
|---|---|---|---|---|
| Caráter | Quente e editorial | Escuro, bom à noite | Claro, frio e suave | Alto contraste, geométrico |
| Raio do cartão / pequeno | 14 / 10 | 14 / 10 | 20 / 14 | 4 / 3 |
| Peso do título | 800 | 800 | 700 | 800 |
| `paper` — fundo da página | `#E8E7DD` | `#141519` | `#EBEEF3` | `#F2F2F2` |
| `panel` — cartões | `#F4F3EB` | `#1E1F23` | `#F7F8FA` | `#FFFFFF` |
| `deep` — trilhos | `#DAD9CC` | `#2A2B30` | `#DDE2EA` | `#E2E2E2` |
| `ink` — texto | `#1A1B17` | `#EDECE5` | `#151A22` | `#000000` |
| `soft` — texto secundário | `#5B5C51` | `#9B9B94` | `#586170` | `#5A5A5A` |
| `line` — divisórias | `#C8C7B8` | `#35363C` | `#D3D9E2` | `#BFBFBF` |
| `borda` — contorno do que se toca | `#7A7A6F` | `#747475` | `#7C818A` | `#7F7F7F` |
| `onDark` — texto sobre preenchimento | `#F7F5EA` | `#12130F` | `#F9FAFC` | `#FFFFFF` |
| `agenda` — dia com treino | `#E2E3D0` | `#282A22` | `#DFE7F2` | `#E8E8E8` |
| `agendaInk` — texto sobre ele | `#5A5D47` | `#A8AC8C` | `#546177` | `#3D3D3D` |
| `perigo` — excluir e erros | `#AC2722` | `#DF7784` | `#AC2722` | `#AC2722` |

`line` separa; `borda` contorna o que se toca (campos, caixinhas, botões) e por
isso precisa aparecer mais. `perigo` é a cor de excluir e de erro: não acompanha
as cores personalizadas, porque uma pessoa pode querer aeróbico verde.

Cada tema traz seu próprio trio de cores para Força / Core / Aeróbico:

| Tema | Força | Core | Aeróbico |
|---|---|---|---|
| Papel | `#41609F` | `#866C10` | `#9D1924` |
| Carbono | `#5794D8` | `#AE8B1D` | `#D6556D` |
| Névoa | `#3A6BB5` | `#866C10` | `#9D1924` |
| Fita | `#1D4ED8` | `#866C10` | `#9D1924` |

> **Por que trios diferentes:** as cores são a codificação dos dados. Cada trio foi
> validado contra a superfície do seu tema para (a) manter separação perceptual
> sob simulação de daltonismo protan/deutan, (b) ter contraste ≥ 3:1 com o fundo e
> (c) deixar ler o número do dia **sobre qualquer combinação** delas (≥ 4,5:1).
> O tema escuro **não pode** reaproveitar as cores do claro. Se alterar as cores,
> valide de novo.

Os cartões de escolha de tema devem mostrar uma **miniatura desenhada com as
cores e o raio daquele tema**, para a escolha ser visual.

### Cores personalizáveis
O usuário pode sobrescrever cada uma das três cores com um `<input type="color">`,
com opção de voltar uma cor ao padrão ou restaurar todas. A cor escolhida vale
em todo o app. Mostre uma prévia com as combinações de 1, 2 e 3 tipos.

Como a cor pode ser **qualquer uma**, o que se escreve com ela ou sobre ela é
calculado, nunca fixo:
- **Texto sobre a cor** (número do dia, botão ligado): claro ou escuro, o de maior
  contraste na pior das cores envolvidas. Se nenhum chegar a 4,5:1 — amarelo e
  azul-marinho na mesma célula —, ponha um halo da cor oposta.
- **A cor usada como texto** (o "Fit", o ✓ de um exercício): puxe-a para a cor do
  texto só o bastante para chegar a 4,5:1 em todos os fundos do tema.

### Conforto no celular
Estas medidas valem para **toda** tela, nos quatro temas, a 390 e a 320px:

- **Letra de no mínimo 12px**; texto corrido entre 14 e 17px. Nos campos, sempre
  **16px**: abaixo disso o iPhone dá zoom ao tocar.
- **Contraste** de pelo menos 4,5:1 para texto e 3:1 para o contorno do que se
  toca.
- **Área de toque de 44px**. Quando o desenho precisa ser menor (o × de uma foto, a
  caixinha de marcar), aumente só a área do dedo com um pseudo-elemento, e deixe
  espaço para que ela não invada a do vizinho.
- Os nomes longos quebram linha; nada empurra a tela para o lado.
- O teclado só sobe quando se vai digitar, nunca ao tocar em algo para ver.
- `touch-action: manipulation` nos botões: dois toques seguidos não dão zoom.

### Fontes e estilo geral
- Títulos e corpo: **Archivo**; números e rótulos: **IBM Plex Mono**. Os arquivos
  (`woff2`, subconjunto latino, licença OFL) vão **dentro do app**: sem internet
  ele continua igual, e nada é pedido ao Google.
- Rótulos curtos em maiúsculas monoespaçadas (o "eyebrow"), só para títulos de
  seção; frases usam letra normal.
- **Ícones de traço em SVG, desenhados no código.** Caracteres como ⌕, ＋ e ✓ vêm
  da fonte do aparelho e mudam de tamanho e alinhamento de um para outro.
- Botões clareiam ao toque; células do calendário encolhem um pouco — tudo dentro
  de `@media (prefers-reduced-motion: no-preference)`.
- Foco visível por teclado em todos os controles.
- O fundo da página e a `<meta name="theme-color">` acompanham o tema.

## 10. Aba Dados — backup

- Texto explicando com franqueza que **os dados ficam só neste aparelho**.
- Quatro contadores: dias treinados, treinos agendados, treinos guardados,
  exercícios — e, quando houver, uma linha com **quantas fotos de execução**
  existem e quanto ocupam (§7.1).
- **Exportar backup** — baixa `consistentfit-AAAA-MM-DD.json` contendo
  `{ app, versao, exportadoEm, dados }`. Use um `Blob` + link temporário, e só
  solte o endereço dele depois de um minuto: com fotos, o arquivo é grande.
- **Importar backup** — lê o arquivo, **valida**, mostra num `confirm` o que vai
  entrar e o que será substituído, e só então aplica. Grave os dados novos antes
  de apagar as fotos antigas: se não couberem, nada muda.
- **Apagar tudo** — com confirmação. **Preserva tema e cores**: aparência não é
  dado de treino. Ficam os exercícios e os treinos que vêm com o app.
- Dica de que, no celular, o arquivo vai para os downloads ou para a folha de
  compartilhamento.
- No fim, `Versão de 22/12/2026, 10:47`: a data em que o app foi compilado, para
  saber qual versão está no aparelho.

### Regras de validação da importação (não confie no arquivo)
- Aceite tanto o formato exportado quanto um objeto de dados puro.
- Se nenhuma chave conhecida existir, **rejeite** com mensagem clara ("escolha
  um backup exportado pelo ConsistentFit").
- Descarte **individualmente** entradas inválidas e **conte** os descartes, para
  informar o usuário — nunca deixe uma entrada ruim derrubar a importação toda.
- Chaves de dia devem ser uma data `AAAA-MM-DD` com mês e dia possíveis; dias sem tipo,
  sem nota e sem exercício feito são descartados.
- Cargas: texto de até 60 caracteres. No histórico, cada anotação sem data válida ou em
  branco é descartada; o resto volta em ordem, uma por dia.
- Categoria ou área desconhecida **descarta a entrada inteira** (um treino sem
  categoria válida não teria onde aparecer). Já valores desconhecidos em campos
  secundários **caem num padrão seguro**: tipos inválidos são filtrados da
  lista, recorrência inválida vira `nunca`, tema inválido volta ao padrão.
- Exercício sem nome e sem mais nada é descartado; treino salvo sem nome recebe um
  genérico.
- `id` ausente ou repetido é regerado — ids duplicados quebrariam a renderização.
- Em `biblioteca` e `prontos`, só ficam os ids que o app conhece.
- Um agendamento semanal/quinzenal que chegar **sem dias da semana** recebe o
  dia da data de início, senão nunca apareceria no calendário.
- `metaAno` só é aceito se for número finito positivo.
- Fotos: só `data:image/(jpeg|png|webp);base64,…`, no máximo 6 por exercício e
  com um teto de tamanho por foto. O valor vai para um `<img src>` — nunca
  aceite `javascript:`, `data:text/html` ou `svg`.

## 11. Instalação como app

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
- **Sem clarão ao abrir no tema escuro**: um script de poucas linhas no
  `index.html` pinta o fundo com a cor guardada em `consistentfit-fundo` antes de
  o app carregar.

### Abrir sem internet e trocar de versão
Um _service worker_ gerado na compilação (sem biblioteca) recebe a versão, o
`index.html` e a **lista exata** dos arquivos compilados, com as imagens dos
exercícios à parte. Guarda tudo na instalação, menos as imagens, e atende assim:

- **A página vem da rede**, com a cópia guardada na falta dela: sem internet, com o
  site fora do ar (404, 500) ou depois de 1,5 s de sinal ruim. Peça com
  `cache: "no-cache"`, senão valem os 10 minutos de cache do GitHub Pages.
- **O resto vem do que está guardado**: os nomes levam o conteúdo (hash), então a
  cópia nunca está velha.
- **As imagens dos exercícios** (uns 12 MB) são baixadas em segundo plano, quatro por
  vez, segundos depois de o app abrir; interrompido, continua na próxima vez. Ficam
  num depósito próprio, que só muda quando alguma imagem muda. Nesse caso, as que
  continuam iguais (confira pelo conteúdo) passam do depósito antigo para o novo, e só
  as novas são baixadas. O antigo sai quando o novo está completo: sem internet logo
  depois de atualizar, as figuras continuam aparecendo, e a que mudou aparece como era.
- **A cópia guardada pode falhar ou travar**: o iPhone às vezes derruba o
  armazenamento de um app que ficou em segundo plano. Trate a cópia e a rede como
  duas tentativas independentes; basta uma dar certo para o app abrir.
- **Publicação incompleta não estraga nada**: se faltar um arquivo, a instalação
  falha inteira e a versão anterior segue valendo.
- Na troca, apague só os caches com o prefixo do app: no GitHub Pages, o endereço é
  dividido com outros sites do mesmo dono.
- Registre com `updateViaCache: "none"` e procure versão nova sempre que o app
  volta à tela: na tela de início do iPhone ele costuma voltar da memória, sem
  recarregar. Se a versão instalada for mais nova que a da tela, mostre em cima da
  barra de abas `Chegou uma versão nova do app.` com um botão **Atualizar**.

## 12. Princípios de qualidade

- **Nunca perca dados do usuário.** Gravação com descarga ao sair, rascunhos
  guardados, importação validada, "apagar tudo" sempre confirmado.
- **Se uma tela quebrar, não deixe a página em branco.** Uma proteção em volta do
  app oferece `Abrir de novo` e `Baixar uma cópia dos dados`.
- **Texto puro como formato.** O treino é texto; a formatação é uma leitura
  esperta dele. Isso mantém edição manual, busca e backup triviais.
- **Estado vazio ensina.** Toda lista vazia explica o que fazer — uma vez só,
  não por categoria.
- **Alvos de toque generosos** e nada de gesto que brigue com o navegador. O que um
  gesto faz (segurar) também tem um botão (ⓘ).
- **Acessibilidade**: `aria-label` em botões só com ícone, `aria-pressed` nos
  alternáveis, `aria-expanded` nas sanfonas, `role="status"` em confirmações,
  `role="dialog"` + `aria-modal` nos modais. Cor nunca é a única pista: sempre
  há rótulo ou legenda junto.
- **Verifique a 390 e a 320px** e nos quatro temas antes de considerar pronto.
- **A lógica pura tem testes** (leitura das linhas, recorrência, renomeação,
  montagem, histórico de carga, backup, contraste das cores) que rodam com o próprio Node, sem
  dependência: `npm test`. Por isso ela fica em módulos sem React nem navegador.

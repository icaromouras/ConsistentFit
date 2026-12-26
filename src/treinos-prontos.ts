import { comBiblioteca, nomesNoCatalogo } from "./biblioteca.ts";
import { ehItem, ehLinhaCabecalho, partesDaLinha, partirSubgrupo, trocarNomeDaLinha } from "./treino-texto.ts";
import type { Dados, TreinoSalvo } from "./types";

/**
 * Os treinos que já vêm guardados na aba Treinos. Como os exercícios do app,
 * cada um é entregue uma vez só (`Dados.prontos` guarda os ids): dali em diante
 * é da pessoa, que pode mudar ou excluir, e o excluído só volta se ela pedir.
 *
 * No texto daqui, cada exercício é o id dele na biblioteca. O nome entra na
 * entrega, como está no catálogo da pessoa: é pelo nome que a linha se liga ao
 * peso, às imagens e à observação. O id de um treino nunca muda.
 */
export const PRONTOS: TreinoSalvo[] = [
  {
    id: "app-ski-a", cat: "combinado", nome: "Ski A: força e controle",
    texto: `AQUECIMENTO
- marcha-acelerada — 4 min · caminhada rápida ou trote leve
- mobilizacao-tornozelo — 10 de cada lado
- agachamento-sem-carga — 10
- afundo-sem-carga — 8 por perna
- deslocamento-lateral — 10 para cada lado
Antes do primeiro exercício, faça 2 séries leves no Smith, aumentando a carga.

MEMBROS INFERIORES
- agachamento-smith — 4x8 · desça em 4 s, pare 1 s, suba em 1 ou 2 s · descanso 2 min
- agachamento-bulgaro-halteres — 3x8 por perna · desça em 3 s · descanso 90 s
- stiff-halteres — 3x10 · desça em 3 s · descanso 90 s
- descida-lateral-step — 3x10 por perna · desça em 3 s, sem carga no começo · descanso 60 s
- leg-curl-bola — 3x10 a 12 · estique em 3 s · descanso 60 s
- panturrilha-sentado-halteres — 3x15 a 20 · descanso 45 s

CORE
- pallof-press — 3x12 de cada lado · joelhos dobrados, segure 2 s · descanso 45 s

MEMBROS INFERIORES
- agachamento-parede — 3x40 a 60 s · descanso 60 s

SEMANA A SEMANA
1ª semana: 2 séries de cada, com carga leve.
2ª semana: até 3 séries, cuidando da técnica.
3ª semana: todas as séries.
4ª semana: aumente um pouco a carga.
5ª semana: metade das séries, para chegar descansado.
Termine cada série com 2 ou 3 repetições sobrando. Deixe de 48 a 72 horas entre os treinos de perna.`,
  },
  {
    id: "app-ski-b", cat: "combinado", nome: "Ski B: potência e equilíbrio",
    texto: `AQUECIMENTO
- marcha-acelerada — 3 min · caminhada rápida ou trote leve
- agachamento-sem-carga — 10
- avanco-lateral-sem-carga — 10, alternando os lados
- equilibrio-uma-perna — 20 s por perna
- panturrilha-sem-carga — 10, curtas e rápidas
- transferencia-ski — 10, de um lado para o outro

EQUILÍBRIO E AGILIDADE
- saltos-laterais-pausa — 3x6 de cada lado · pare 2 s em cada salto · descanso 75 a 90 s
- saltos-linha — 3x15 a 20 s · pare se perder o ritmo · descanso 60 s

MEMBROS INFERIORES
- avanco-lateral-halter — 3x10 de cada lado · descanso 75 s
- stiff-unilateral — 3x8 de cada lado · descanso 60 s
- agachamento-unilateral-trx — 3x8 a 10 por perna · descanso 60 s
- prancha-copenhagen — 2 ou 3 séries de 15 a 25 s por lado · comece com pouco · descanso 45 s

EQUILÍBRIO E AGILIDADE
- transferencia-ski — 3x40 s · sem subir entre as trocas · descanso 45 s
- corda-naval-ski — 4x20 a 30 s · descanso 45 a 60 s

SEMANA A SEMANA
1ª semana: 2 séries de cada, com carga leve e saltos baixos.
2ª semana: até 3 séries, cuidando da técnica.
3ª semana: todas as séries.
4ª semana: aumente um pouco a carga.
5ª semana: metade das séries, para chegar descansado.
Aqui, a qualidade do movimento vale mais que a carga. Deixe de 48 a 72 horas entre os treinos de perna.`,
  },
  {
    id: "app-ski-c", cat: "combinado", nome: "Ski C: força e resistência",
    texto: `AQUECIMENTO
- marcha-acelerada — 2 min
- mobilizacao-tornozelo — 8 de cada lado
- agachamento-sem-carga — 8
- subida-frontal-pausa — 6 por perna, sem a pausa
Antes do primeiro exercício, ensaie o movimento sem carga.

MEMBROS INFERIORES
- agachamento-uma-e-meia — 3x6 · desça em 3 s · descanso 90 s
- subida-frontal-pausa — 3x8 por perna · pare 2 s em cima, desça em 3 s · descanso 75 s
- ponte-caminhada-calcanhares — 2x5 · ida e volta contam 1 · descanso 75 s
- extensora-unilateral — 2x10 por perna · volte em 3 s, com carga leve no começo · descanso 60 s

CORE
- marcha-halter-um-lado — 3x25 s de cada lado · descanso 45 s

MEMBROS INFERIORES
- afundo-isometrico — 2x20 a 30 s por perna · comece com 20 s · descanso 60 s

SEMANA A SEMANA
1ª semana: C e D, com até 2 séries de cada, carga leve e o menor tempo.
2ª semana: C e D com todas as séries e a mesma carga.
3ª semana: A e B, com as cargas que você já conhece.
4ª semana: C e D. Se o movimento estiver firme e sobrarem 2 repetições, aumente a carga de um exercício.
5ª semana: C e D leves, com 1 ou 2 séries de cada.
A cada semana, um treino de força (A ou C) e um de coordenação (B ou D), com 48 a 72 horas entre eles.
Só tem 20 minutos? Faça o aquecimento e 2 séries dos três primeiros exercícios.
Nos exercícios por lado, comece pelo menos firme e faça os dois antes de descansar.
Pare se sentir dor na articulação, inchaço ou o joelho falseando.`,
  },
  {
    id: "app-ski-d", cat: "combinado", nome: "Ski D: ritmo e equilíbrio",
    texto: `AQUECIMENTO
- marcha-acelerada — 2 min
- mobilizacao-tornozelo — 8 de cada lado
- agachamento-sem-carga — 8, curtos
- deslocamento-lateral — 6 passos para cada lado
Depois, faça duas passagens lentas dos dois primeiros exercícios.

EQUILÍBRIO E AGILIDADE
- descida-rapida-atletica — 3x5 · pare 2 s · descanso 45 s
- dois-passos-laterais — 3x4 de cada lado · pare 2 s · descanso 60 s
- equilibrio-tres-direcoes — 2x3 voltas por perna · descanso 45 s

COSTAS
- remada-unilateral-semiagachamento — 3x10 por braço · volte em 2 s · descanso 60 s

CORE
- dead-bug-bola — 2x6 de cada lado · solte o ar ao esticar · descanso 45 s

EQUILÍBRIO E AGILIDADE
- toques-alternados-step — 5x30 s · esforço de 6 a 7 em 10 · 45 s de marcha leve entre as rodadas

SEMANA A SEMANA
1ª semana: C e D, com até 2 séries de cada, carga leve e 3 rodadas no step.
2ª semana: C e D com todas as séries e a mesma carga.
3ª semana: A e B. Para evitar saltos, faça o D no lugar do B.
4ª semana: C e D, como na 2ª semana.
5ª semana: C e D leves, com 1 ou 2 séries de cada e 2 rodadas no step.
A cada semana, um treino de força (A ou C) e um de coordenação (B ou D), com 48 a 72 horas entre eles.
Só tem 20 minutos? Faça o aquecimento e 2 séries dos dois primeiros exercícios e da remada.
Nos exercícios por lado, comece pelo menos firme e faça os dois antes de descansar.
Pare se sentir dor na articulação, inchaço ou o joelho falseando.`,
  },
  {
    id: "app-ski-bosu", cat: "combinado", nome: "Ski extra: equilíbrio no BOSU",
    texto: `BOSU (OPCIONAL)
- equilibrio-bosu — 2x30 s de cada lado
- semiagachamento-bosu — 2x30 s · sem carga
- transferencia-bosu — 2x30 s · devagar
É um complemento dos treinos A e B. Não faça agachamento pesado nem salto em cima do BOSU.`,
  },
  {
    id: "app-ski-montanha", cat: "combinado", nome: "Ski na montanha: aquecimento",
    texto: `AQUECIMENTO
- marcha-acelerada — 60 s
- flexao-tornozelo-bota — 15
- agachamento-sem-carga — 15
- avanco-lateral-sem-carga — 8 de cada lado, com passo curto
- transferencia-ski — 30 s
- equilibrio-uma-perna — 20 s de cada lado, com um apoio por perto
- agachamento-isometrico — 20 s, sem halter
Faça antes da primeira descida, em lugar plano e seguro. Depois, comece por duas descidas em pistas fáceis.`,
  },
];

/**
 * Troca os ids pelos nomes. No aquecimento o nome vai sem o subgrupo: a tela não
 * ganha um subtítulo por linha, e o exercício que volta na parte principal é
 * marcado à parte (a marcação de feito é pelo nome escrito na linha).
 */
function comNomes(texto: string, nomeDe: (id: string) => string): string {
  let aquecendo = false;
  return texto.split("\n").map((linha) => {
    if (ehLinhaCabecalho(linha)) aquecendo = linha === "AQUECIMENTO";
    if (!ehItem(linha)) return linha;
    const nome = nomeDe(partesDaLinha(linha).nome);
    return trocarNomeDaLinha(linha, aquecendo ? partirSubgrupo(nome).nome : nome);
  }).join("\n");
}

/** A lista com o treino no lugar dele entre os do app: antes do próximo deles que ainda está nela. */
function comTreino(salvos: TreinoSalvo[], treino: TreinoSalvo): TreinoSalvo[] {
  const seguintes = new Set(PRONTOS.slice(PRONTOS.findIndex((t) => t.id === treino.id) + 1).map((t) => t.id));
  const i = salvos.findIndex((s) => seguintes.has(s.id));
  const onde = i < 0 ? salvos.length : i;
  return [...salvos.slice(0, onde), treino, ...salvos.slice(onde)];
}

function comTreinosProntos(dados: Dados): Dados {
  // um backup que passou por uma versão antiga do app perde a lista, mas não os treinos
  const entregues = new Set([...(dados.prontos ?? []), ...dados.salvos.map((s) => s.id)]);
  const novos = PRONTOS.filter((t) => !entregues.has(t.id));
  if (!novos.length) return dados;
  const nomeDe = nomesNoCatalogo(dados.exercicios);
  return {
    ...dados,
    salvos: novos.map((t) => ({ ...t, texto: comNomes(t.texto, nomeDe) })).reduce(comTreino, dados.salvos),
    prontos: PRONTOS.map((t) => t.id),
  };
}

/** Os dados com tudo o que vem com o app: os exercícios e, montados com eles, os treinos. */
export const comTudoDoApp = (dados: Dados): Dados => comTreinosProntos(comBiblioteca(dados));

/** Os treinos do app que a pessoa excluiu. Só voltam quando ela pede. */
export const prontosExcluidos = (salvos: TreinoSalvo[]): TreinoSalvo[] =>
  PRONTOS.filter((t) => !salvos.some((s) => s.id === t.id));

/** Traz um deles de volta, como veio e no lugar dele entre os treinos do app. */
export function trazerPronto(dados: Dados, id: string): Dados {
  const treino = prontosExcluidos(dados.salvos).find((t) => t.id === id);
  if (!treino) return dados;
  const texto = comNomes(treino.texto, nomesNoCatalogo(dados.exercicios));
  return { ...dados, salvos: comTreino(dados.salvos, { ...treino, texto }) };
}

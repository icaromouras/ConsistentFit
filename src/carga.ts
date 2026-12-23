import type { Anotacao, Exercicio } from "./types";
import { normalizar } from "./treino-texto.ts";

/**
 * O histórico de carga. A anotação mais nova fica em `carga` e `cargaEm`, que é o
 * que as listas mostram; as de antes ficam em `historico`. É uma por dia: anotar
 * de novo no mesmo dia corrige a que já estava. Lógica pura, sem navegador.
 */

/** Anos de treino, mesmo anotando toda semana. Passando disto, sai a mais antiga. */
export const MAX_ANOTACOES = 300;

/** Todas as anotações com data, da mais antiga à mais nova. */
export const anotacoesDe = (e: Exercicio): Anotacao[] => [
  ...(e.historico ?? []),
  ...(e.carga?.trim() && e.cargaEm ? [{ em: e.cargaEm, carga: e.carga }] : []),
];

/** O exercício com estas anotações, venham na ordem que vierem. Se um dia se repete, vale a primeira. */
export function comAnotacoes(e: Exercicio, lista: Anotacao[]): Exercicio {
  const porDia = new Map<string, Anotacao>();
  for (const a of lista) if (!porDia.has(a.em)) porDia.set(a.em, { em: a.em, carga: a.carga });
  const todas = [...porDia.values()].sort((a, b) => (a.em < b.em ? -1 : 1)).slice(-MAX_ANOTACOES);
  const ultima = todas.pop();
  const novo: Exercicio = { ...e, carga: ultima?.carga, cargaEm: ultima?.em, historico: todas };
  if (!todas.length) delete novo.historico;
  return novo;
}

export const anotarCarga = (e: Exercicio, carga: string, em: string): Exercicio =>
  comAnotacoes(e, [{ em, carga }, ...anotacoesDe(e)]);

/** Tira a anotação de um dia. Se era a mais nova, volta a valer a anterior a ela. */
export const apagarCarga = (e: Exercicio, em: string | undefined): Exercicio =>
  comAnotacoes(e, anotacoesDe(e).filter((a) => a.em !== em));

/** A carga a mostrar no treino de um dia: a anotada nele ou, sem isso, a mais nova. */
export const cargaNoDia = (e: Exercicio, em: string): Partial<Anotacao> | undefined =>
  e.historico?.find((a) => a.em === em) ?? (e.carga?.trim() ? { em: e.cargaEm, carga: e.carga } : undefined);

/* ---------- o gráfico: os números que há no texto ---------- */

/** O jeito de escrever cada medida, já sem acento, e como ela aparece na tela (uma, várias). */
const MEDIDAS: [id: string, escrita: string, um: string, varios: string][] = [
  ["kg", "kgs?|k|quilos?|kilos?", " kg", " kg"],
  ["lb", "lbs?|libras?", " lb", " lb"],
  ["placa", "placas?", " placa", " placas"],
  ["rep", "reps?|repeticao|repeticoes", " repetição", " repetições"],
  ["s", "s|segs?|segundos?", " s", " s"],
  ["min", "mins?|minutos?", " min", " min"],
];
/** "3x12" e "3 séries de 12": o 3 conta séries, não é carga. */
const CONTAGEM = "x|series?";

const VALOR = new RegExp(
  String.raw`(placas?\s*:?\s*)?(\d+(?:[.,]\d+)?)(?:\s*(${[...MEDIDAS.map((m) => m[1]), CONTAGEM].join("|")})(?![a-z]))?`, "g",
);
/** "1 min 30 s", "1min30" e "1:30" são um tempo só: 90 segundos. Em "20 min 8 km/h", o 8 é outra coisa. */
const MIN_E_SEG = new RegExp(
  String.raw`(\d+)\s*(?:mins?|minutos?)\s*(?:e\s*)?(\d{1,2})(?!\d|[.,:]\d)`
  + String.raw`(?:\s*(?:s|segs?|segundos?)(?![a-z])|(?!\s*(?!cada|por|lado)[a-z%/]))|(\d+):(\d\d)(?!\d)`, "g",
);
const ESCRITAS = MEDIDAS.map(([id, escrita]) => [id, new RegExp(`^(?:${escrita})$`)] as const);
const SO_CONTA = new RegExp(`^(?:${CONTAGEM})$`);

/** Os números de uma anotação, cada um com a sua medida ("" se não foi escrita). */
function valores(carga: string): { n: number; medida: string }[] {
  const texto = normalizar(carga).replace(MIN_E_SEG, (_, m1?: string, s1?: string, m2?: string, s2?: string) => (
    `${Number(m1 ?? m2) * 60 + Number(s1 ?? s2)} s`
  ));
  return [...texto.matchAll(VALOR)].flatMap(([, antes, numero, depois]) => {
    if (depois && SO_CONTA.test(depois)) return [];
    const medida = depois ? ESCRITAS.find(([, re]) => re.test(depois))?.[0] : antes ? "placa" : undefined;
    return [{ n: Number(numero.replace(",", ".")), medida: medida ?? "" }];
  });
}

export interface Ponto extends Anotacao {
  n: number;
}

/**
 * As anotações que cabem num mesmo gráfico. A medida é a da mais nova: "20 kg" e
 * "9 placas" não se comparam. Um número sem medida acompanha as outras, e quando
 * há vários ("20 kg, depois 30 kg") vale o maior.
 */
export function serieDe(anotacoes: Anotacao[]): { medida: string; pontos: Ponto[] } {
  const lidas = anotacoes.map((a) => ({ a, vs: valores(a.carga) }));
  // de "45 s" a "1 min" houve progresso: escritos dos dois jeitos, todos contam em segundos
  const usadas = new Set(lidas.flatMap(({ vs }) => vs.map((v) => v.medida)));
  if (usadas.has("s") && usadas.has("min")) {
    for (const { vs } of lidas) for (const v of vs) if (v.medida === "min") Object.assign(v, { n: v.n * 60, medida: "s" });
  }
  const daNova = lidas.findLast(({ vs }) => vs.some((v) => v.medida))?.vs.map((v) => v.medida);
  const medidas = daNova ? MEDIDAS.map(([id]) => id).filter((id) => daNova.includes(id)) : [""];
  const pontosEm = (medida: string): Ponto[] => lidas.flatMap(({ a, vs }) => {
    const iguais = vs.some((v) => v.medida) ? vs.filter((v) => v.medida === medida) : vs;
    return iguais.length ? [{ ...a, n: Math.max(...iguais.map((v) => v.n)) }] : [];
  });
  // "12,5 kg na polia / 7 placas no pulley" serve às duas: fica a que conta mais da história
  // e, no empate, o peso antes das repetições e do tempo
  return medidas
    .map((medida) => ({ medida, pontos: pontosEm(medida) }))
    .reduce((melhor, s) => (s.pontos.length > melhor.pontos.length ? s : melhor));
}

const numero = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 2 });

/** 22.5 e "kg" → "22,5 kg" */
export function comMedida(n: number, medida: string): string {
  const [, , um, varios] = MEDIDAS.find(([id]) => id === medida) ?? ["", "", "", ""];
  return numero(n) + (n === 1 ? um : varios);
}

/** Do primeiro ponto ao último: "+2,5 kg", "−1 placa", ou "" se não mudou. */
export function mudanca(pontos: Ponto[], medida: string): string {
  const d = pontos[pontos.length - 1].n - pontos[0].n;
  return d === 0 ? "" : `${d > 0 ? "+" : "−"}${comMedida(Math.abs(d), medida)}`;
}

/** Números redondos para o eixo, do menor ao maior, com todos os pontos entre eles. */
export function marcasDoEixo(ns: number[]): number[] {
  const min = Math.min(...ns);
  const max = Math.max(...ns);
  const minimo = (max - min) / 3 || max * 0.15 || 1;
  const grandeza = 10 ** Math.floor(Math.log10(minimo));
  const inteiros = ns.every(Number.isInteger); // entre 7 e 8 placas não existe 7,5
  const passo = [1, 2, 2.5, 5, 10].map((m) => m * grandeza)
    .find((p) => p >= minimo && (!inteiros || Number.isInteger(p)))!;
  let de = Math.floor(min / passo);
  let ate = Math.ceil(max / passo);
  if (de === ate) {
    de = Math.max(0, de - 1);
    ate++;
  }
  return Array.from({ length: ate - de + 1 }, (_, i) => Number(((de + i) * passo).toFixed(4)));
}

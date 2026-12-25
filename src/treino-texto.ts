/**
 * O treino é texto livre — é isso que o usuário escreve e edita. Este módulo
 * reúne a leitura desse texto (linhas, nomes, séries, subgrupos) e as
 * comparações de nome usadas para casar uma linha do treino com o catálogo.
 *
 * É lógica pura, sem React nem navegador: testes/logica.test.ts a exercita
 * direto no Node.
 */

import type { Dados } from "./types";

/** O "-" que o app escreve e os marcadores que vêm colados de outros apps. */
const MARCADOR = /^\s*(?:[-–—•·▪]+\s*|\*\s+)/;

/** Uma linha de exercício: começa com um marcador de lista. */
export const ehItem = (linha: string) => MARCADOR.test(linha);

/** O conteúdo de uma linha de item, sem o marcador. */
export const semMarcador = (linha: string) => linha.replace(MARCADOR, "").trim();

/** Chave de comparação de nomes de exercício — e a forma em que os "feitos" são gravados. */
export const chaveNome = (n: string) => n.trim().toLowerCase();

/** Uma linha é cabeçalho quando está toda em maiúsculas e não é item de lista. */
export const ehLinhaCabecalho = (linha: string) => {
  const t = linha.trim();
  return t.length >= 2 && t.length <= 40 && !ehItem(t) && t === t.toUpperCase() && /\p{Lu}/u.test(t);
};

/** "Supino reto - 4x10", "Supino reto: 4x10" e "Supino reto 4x10". */
const COM_SERIES = /^(.+?)(?:\s+[-–]\s+|\s*:\s*|\s+)(\d+\s*[x×].*)$/iu;
/** "Prancha - 45s", "Corrida: 20 min" — aqui o separador é obrigatório. */
const COM_MEDIDA =
  /^(.*[^\d\s])(?:\s+[-–]\s+|\s*:\s*)(\d+(?:[.,]\d+)?\s*(?:(?:s|segs?|segundos?|min|mins|minutos?|h|km|m|kg|reps?|repeti[çc][õo]es|s[ée]ries?)(?![\p{L}\d])|['"]).*)$/iu;

/**
 * Separa "- Nome — 4x10" em nome e detalhe. O travessão é o separador do app e
 * manda sempre; sem ele, vale o que se digita num teclado de celular (hífen,
 * dois-pontos ou só um espaço), desde que o que vem depois pareça mesmo séries
 * ou tempo — "Remada - pegada neutra" continua sendo um nome só.
 */
export const partesDaLinha = (linha: string): { nome: string; detalhe: string } => {
  const conteudo = semMarcador(linha);
  const sep = conteudo.indexOf("—");
  if (sep !== -1) return { nome: conteudo.slice(0, sep).trim(), detalhe: conteudo.slice(sep + 1).trim() };
  const m = conteudo.match(COM_SERIES) ?? conteudo.match(COM_MEDIDA);
  return m ? { nome: m[1].trim(), detalhe: m[2].trim() } : { nome: conteudo, detalhe: "" };
};

/** As séries como vão para a tela: na quebra de linha, o número não se separa da medida ("2 s", "3 min"). */
export const comMedidaJunta = (detalhe: string): string =>
  detalhe.replace(/(\d) (?=(?:s|min|h|m|km|kg)(?![\p{L}\d]))/giu, "$1\u00a0");

/** Troca só o nome de uma linha de item, mantendo o marcador e as séries como estão. */
export function trocarNomeDaLinha(linha: string, novo: string): string {
  const marcador = linha.match(MARCADOR)?.[0] ?? "";
  const { nome, detalhe } = partesDaLinha(linha);
  const trocada = `${marcador}${novo}${linha.slice(marcador.length + nome.length)}`;
  // um nome que pareça séries ("Agachamento 5x5") confundiria a leitura: aí o travessão separa
  return partesDaLinha(trocada).nome === novo ? trocada : `${marcador}${novo} — ${detalhe}`;
}

/**
 * Leva nomes novos para todo lugar que guarda o nome do exercício por extenso:
 * as linhas dos treinos (agendados e salvos) e as marcações de feito. `novo`
 * recebe o nome como está escrito e devolve o que pôr no lugar, ou undefined
 * para deixar como está.
 */
export function trocarNosTreinos(dados: Dados, novo: (nome: string) => string | undefined): Dados {
  const noTexto = (texto: string) =>
    texto.split("\n").map((linha) => {
      const nome = ehItem(linha) ? novo(partesDaLinha(linha).nome) : undefined;
      return nome === undefined ? linha : trocarNomeDaLinha(linha, nome);
    }).join("\n");
  return {
    ...dados,
    agendamentos: dados.agendamentos.map((a) => ({ ...a, texto: noTexto(a.texto) })),
    salvos: dados.salvos.map((s) => ({ ...s, texto: noTexto(s.texto) })),
    dias: Object.fromEntries(
      Object.entries(dados.dias).map(([k, d]) =>
        d.feitos?.some((n) => novo(n) !== undefined)
          ? [k, { ...d, feitos: [...new Set(d.feitos.map((n) => chaveNome(novo(n) ?? n)))] }]
          : [k, d]
      )
    ),
  };
}

/** Os exercícios de um treino, na chave usada para marcar feito. */
export const nomesDoTreino = (texto: string): string[] =>
  texto.split("\n").filter(ehItem).map((l) => chaveNome(partesDaLinha(l).nome)).filter(Boolean);

/** Quantos exercícios o treino tem e quantos já foram feitos. */
export function progresso(texto: string, feitos: string[]) {
  const nomes = nomesDoTreino(texto);
  const marcados = new Set(feitos);
  return { total: nomes.length, feitos: nomes.filter((n) => marcados.has(n)).length };
}

/**
 * Lê o subgrupo escrito no começo do nome — "[Superior] Supino inclinado" — e o
 * devolve separado. Só vale como subgrupo quando os colchetes e o resto do nome
 * têm conteúdo: "[Superior]" sozinho continua sendo o nome inteiro do exercício.
 */
export function partirSubgrupo(nome: string): { grupo: string | null; nome: string } {
  const m = nome.match(/^\s*\[([^\]]*)\]\s*(.*)$/);
  if (!m) return { grupo: null, nome };
  const grupo = m[1].trim();
  const resto = m[2].trim();
  if (!grupo || !resto) return { grupo: null, nome };
  return { grupo, nome: resto };
}

/**
 * Como `partirSubgrupo`, mas para quem está *escrevendo* o nome: aceita o
 * colchete ainda sem nome depois ("[Glúteo] "), que é o estado normal logo
 * depois de escolher o subgrupo e antes de digitar o exercício.
 */
export function partirSubgrupoEmEdicao(nome: string): { grupo: string | null; resto: string } {
  const m = nome.match(/^\s*\[([^\]]*)\]\s*(.*)$/);
  if (!m) return { grupo: null, resto: nome };
  const grupo = m[1].trim();
  return { grupo: grupo || null, resto: m[2] };
}

/** Um nome que é só o colchete ainda não nomeia exercício nenhum. */
export const semNome = (nome: string) => !partirSubgrupoEmEdicao(nome).resto.trim();

/**
 * Normaliza para busca e comparação: minúsculas e sem acento, preservando o mapa
 * de volta para o texto original (cada caractere normalizado sabe de que índice
 * veio), para conseguir destacar o trecho encontrado no nome com acentos.
 */
function normalizarComMapa(s: string): { txt: string; mapa: number[] } {
  let txt = "";
  const mapa: number[] = [];
  for (let i = 0; i < s.length; i++) {
    const c = s[i].normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
    for (const ch of c) {
      txt += ch;
      mapa.push(i);
    }
  }
  return { txt, mapa };
}

export const normalizar = (s: string) => normalizarComMapa(s).txt;

/** Posição do termo dentro do nome original, ou null se não bater. */
export function acharTrecho(nome: string, termo: string): [number, number] | null {
  const alvo = normalizar(termo);
  if (!alvo) return null;
  const { txt, mapa } = normalizarComMapa(nome);
  const i = txt.indexOf(alvo);
  if (i === -1) return null;
  return [mapa[i], mapa[i + alvo.length - 1] + 1];
}

/**
 * Ordem alfabética como se espera em português: sem pesar maiúsculas nem
 * acentos, e lendo número como número ("Prancha 2" antes de "Prancha 10").
 */
export const emOrdem = (a: string, b: string) =>
  a.localeCompare(b, "pt-BR", { sensitivity: "base", numeric: true });

const chaveSolta = (n: string) => normalizar(n).replace(/\s+/g, " ").trim();

/**
 * Procura exercícios do catálogo pelo nome escrito no treino. Vale o nome
 * igual; na falta dele, o mesmo nome com outro acento ("[Medio]"/"[Médio]"); e,
 * por fim, o nome sem o subgrupo — é o que mantém ligados os treinos montados
 * antes de o exercício ganhar (ou trocar de) subgrupo. Esse último passo só
 * aceita candidato único: entre "[Lateral] Elevação" e "[Frontal] Elevação",
 * uma linha "Elevação" não é ligada a nenhum dos dois.
 */
export function indiceDoCatalogo<T extends { nome: string }>(exercicios: T[]): (nome: string) => T | undefined {
  const exato = new Map<string, T>();
  const solto = new Map<string, T>();
  const semGrupo = new Map<string, T | null>(); // null = mais de um candidato
  for (const e of exercicios) {
    if (semNome(e.nome)) continue;
    const kExato = chaveNome(e.nome);
    if (!exato.has(kExato)) exato.set(kExato, e);
    const kSolto = chaveSolta(e.nome);
    if (!solto.has(kSolto)) solto.set(kSolto, e);
    const kSemGrupo = chaveSolta(partirSubgrupo(e.nome).nome);
    semGrupo.set(kSemGrupo, semGrupo.has(kSemGrupo) ? null : e);
  }
  return (nome) => {
    if (!nome.trim()) return undefined;
    return exato.get(chaveNome(nome))
      ?? solto.get(chaveSolta(nome))
      ?? semGrupo.get(chaveSolta(partirSubgrupo(nome).nome))
      ?? undefined;
  };
}

/**
 * Para cada linha, o subgrupo que precisa ser anunciado antes dela na
 * visualização — null quando a linha continua o subgrupo já anunciado, não é
 * item, ou não tem subgrupo. Um cabeçalho zera o estado: cada seção anuncia os
 * seus. Anuncia por sequência, não por agrupamento, para que a tela mostre o
 * treino na ordem em que ele está escrito.
 */
export function anunciosDeSubgrupo(linhas: string[]): (string | null)[] {
  let atual: string | null = null;
  return linhas.map((linha) => {
    if (!linha.trim()) return null; // linha em branco não encerra a sequência
    if (!ehItem(linha)) {
      atual = null;
      return null;
    }
    const { grupo } = partirSubgrupo(partesDaLinha(linha).nome);
    const chave = grupo && normalizar(grupo);
    if (chave === atual) return null;
    atual = chave || null;
    return grupo;
  });
}

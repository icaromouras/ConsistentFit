import type { AreaEx, Cat, Exercicio, Tipo } from "./types";
import {
  ehItem, ehLinhaCabecalho, emOrdem, nomesDoTreino, normalizar, partesDaLinha, partirSubgrupo,
} from "./treino-texto.ts";

/**
 * As áreas musculares do catálogo e o que se deduz delas no texto de um treino:
 * onde inserir um exercício, a categoria e os tipos (força/core/aeróbico).
 */

export interface Area {
  id: AreaEx;
  rot: string;
}

export const AREAS: Area[] = [
  { id: "inferiores", rot: "Membros inferiores" },
  { id: "core", rot: "Core" },
  { id: "peito", rot: "Peito" },
  { id: "ombro", rot: "Ombro" },
  { id: "biceps", rot: "Bíceps" },
  { id: "triceps", rot: "Tríceps" },
  { id: "costas", rot: "Costas" },
  { id: "equilibrio", rot: "Equilíbrio e agilidade" },
  { id: "mobilidade", rot: "Mobilidade" },
];

export const rotuloArea = (a: AreaEx) => AREAS.find((x) => x.id === a)!.rot;

/** Mobilidade e equilíbrio não são força/core/aeróbico: usam tom neutro em vez da cor de um tipo. */
export const tipoDaArea = (a: AreaEx): "f" | "c" | null =>
  a === "mobilidade" || a === "equilibrio" ? null : a === "core" ? "c" : "f";

/** "Bíceps", "BICEPS" e "Bíceps:" são o mesmo título. */
const chaveTitulo = (linha: string) => normalizar(linha.trim().replace(/\s*:$/, ""));

/** A área que uma linha anuncia como título, se anunciar. */
export const areaDaLinha = (linha: string): Area | undefined => {
  const t = chaveTitulo(linha);
  return t ? AREAS.find((a) => normalizar(a.rot) === t) : undefined;
};

const ehTituloAerobico = (linha: string) => chaveTitulo(linha) === "aerobico";

/** Subgrupo de uma linha de item do treino, normalizado; null se não tem. */
const subgrupoDaLinha = (linha: string) => {
  const { grupo } = partirSubgrupo(partesDaLinha(linha).nome);
  return grupo ? normalizar(grupo) : null;
};

/**
 * Insere um exercício no texto do treino agrupado pela área: cria o cabeçalho
 * (ex: "COSTAS") na primeira vez e, nas seguintes, entra na seção que já existe
 * — mesmo fora de ordem.
 *
 * Dentro da seção o exercício procura os seus: entra logo depois do último
 * irmão do mesmo subgrupo, para que a seção fique com a mesma forma do catálogo
 * (os sem subgrupo primeiro, depois um bloco por subgrupo) em vez de intercalar
 * [Glúteo] e [Quadríceps] na ordem dos toques.
 */
export function inserirNoTexto(texto: string, area: AreaEx, nome: string): string {
  const item = `- ${nome} — `;
  const linhas = texto ? texto.split("\n") : [];

  const idx = linhas.findIndex((l) => areaDaLinha(l)?.id === area);
  if (idx === -1) {
    const antes = texto.trim() ? texto.replace(/\n+$/, "") + "\n\n" : "";
    return `${antes}${rotuloArea(area).toUpperCase()}\n${item}`;
  }

  // fim da seção: linha em branco ou próximo cabeçalho de área
  let fim = idx + 1;
  while (fim < linhas.length && linhas[fim].trim() !== "" && !areaDaLinha(linhas[fim])) fim++;

  const alvo = subgrupoDaLinha(item);
  let pos = -1;
  for (let i = idx + 1; i < fim; i++) {
    if (ehItem(linhas[i]) && subgrupoDaLinha(linhas[i]) === alvo) pos = i + 1;
  }
  // sem irmão: um subgrupo novo abre bloco no fim; sem subgrupo, fica na frente
  if (pos === -1) pos = alvo === null ? idx + 1 : fim;

  linhas.splice(pos, 0, item);
  return linhas.join("\n");
}

/**
 * Categoria sugerida pelos cabeçalhos presentes no texto.
 * Mais de um grupo muscular ⇒ "combinado". Devolve null se não der para inferir.
 */
export function sugerirCategoria(texto: string): Cat | null {
  const linhas = texto.split("\n");
  const areas = new Set(linhas.map((l) => areaDaLinha(l)?.id).filter((a) => a !== undefined));
  const temAerobico = linhas.some(ehTituloAerobico);
  if (areas.size + (temAerobico ? 1 : 0) > 1) return "combinado";
  if (areas.size === 1) return [...areas][0];
  return temAerobico ? "aerobico" : null;
}

/** Força/core/aeróbico presentes no texto, lidos dos cabeçalhos de área. */
export function tiposDoTexto(texto: string): Tipo[] {
  const achados = new Set<Tipo | null>();
  for (const linha of texto.split("\n")) {
    const area = areaDaLinha(linha);
    if (area) achados.add(tipoDaArea(area.id));
    else if (ehTituloAerobico(linha)) achados.add("a");
  }
  return (["f", "c", "a"] as Tipo[]).filter((t) => achados.has(t));
}

/** O texto sem o que está sob o título "Aquecimento". */
function semAquecimento(texto: string): string {
  let aquecendo = false;
  return texto.split("\n").filter((linha) => {
    if (ehLinhaCabecalho(linha)) aquecendo = chaveTitulo(linha) === "aquecimento";
    return !aquecendo;
  }).join("\n");
}

/**
 * Os tipos de um treino, para marcar o dia quando ele termina. Sem cabeçalho de
 * área no texto, valem as áreas dos exercícios que estão no catálogo, menos os do
 * aquecimento: aquecer com um agachamento não faz do dia um dia de força.
 */
export function tiposDoTreino(texto: string, achar: (nome: string) => Exercicio | undefined): Tipo[] {
  const doTexto = tiposDoTexto(texto);
  if (doTexto.length) return doTexto;
  const achados = new Set<Tipo | null>(nomesDoTreino(semAquecimento(texto)).map((n) => {
    const ex = achar(n);
    return ex ? tipoDaArea(ex.area) : null;
  }));
  return (["f", "c"] as Tipo[]).filter((t) => achados.has(t));
}

/**
 * Exercícios repartidos em: os sem subgrupo, que abrem a lista, e uma seção por
 * subgrupo. Tudo em ordem alfabética — as seções entre si e os exercícios dentro
 * de cada uma, pelo nome já sem o colchete.
 */
export function repartirPorSubgrupo(itens: Exercicio[]) {
  const soltos: Exercicio[] = [];
  const grupos = new Map<string, { rot: string; itens: Exercicio[] }>();
  for (const e of itens) {
    const { grupo } = partirSubgrupo(e.nome);
    if (!grupo) {
      soltos.push(e);
      continue;
    }
    // "[Medio]" e "[Médio]" são o mesmo subgrupo; vale a primeira grafia escrita
    const chave = normalizar(grupo);
    const achado = grupos.get(chave);
    if (achado) achado.itens.push(e);
    else grupos.set(chave, { rot: grupo, itens: [e] });
  }
  const porNome = (a: Exercicio, b: Exercicio) =>
    emOrdem(partirSubgrupo(a.nome).nome, partirSubgrupo(b.nome).nome);
  soltos.sort(porNome);
  const secoes = [...grupos].map(([chave, g]) => ({ chave, ...g })).sort((a, b) => emOrdem(a.rot, b.rot));
  secoes.forEach((s) => s.itens.sort(porNome));
  return { soltos, secoes };
}

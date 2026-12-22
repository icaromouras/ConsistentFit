import { ITENS, type ItemBiblioteca } from "./biblioteca-itens.ts";
import { nomesDoTreino, normalizar, partirSubgrupo } from "./treino-texto.ts";
import type { AreaEx, Dados, Exercicio } from "./types";

/**
 * Leva os exercícios que vêm com o app para o catálogo da pessoa, sem repetir o
 * que ela já cadastrou. Cada um é entregue uma vez só (`Dados.biblioteca` guarda
 * os ids): o que ela excluir não volta, e os que o app ganhar no futuro entram
 * sozinhos. Também é lógica pura, sem navegador.
 */

const POR_ID = new Map(ITENS.map((i) => [i.id, i]));

export const itemDaBiblioteca = (id: string | undefined): ItemBiblioteca | undefined =>
  id === undefined ? undefined : POR_ID.get(id);

/* ---------- reconhecer o mesmo exercício escrito de outro jeito ---------- */

/** Jeitos diferentes de dizer a mesma coisa. Valem na ordem, sobre o texto já sem acento. */
const EQUIVALENTES: [RegExp, string][] = [
  [/cross[\s-]*over/g, "crossover"],
  [/pull[\s-]*over/g, "pullover"],
  [/pull[\s-]*down/g, "pulldown"],
  [/de baixo (?:para|pra) cima/g, "polia baixa"],
  [/de cima (?:para|pra) baixo/g, "polia alta"],
  [/(?:na )?altura d[oe]s? (?:peito|ombros?)/g, "polia media"],
  [/smith machine|barra guiada/g, "smith"],
  [/\bfly\b/g, "crucifixo"],
  [/hip[\s-]*thrust|elevacao (?:de|do) quadril/g, "elevacao pelvica"],
  [/(?:levantamento )?terra romeno/g, "stiff"],
  [/step[\s-]*up/g, "subida banco"],
  [/\bdumb+ells?\b/g, "halter"],
  [/\b(?:cabos?|pulley|roldana)\b/g, "polia"],
  [/\d+\s*(?:°|º|graus?\b)/g, " "],
];

const CONECTIVOS = new Set("a o as os e de da do das dos em no na nos nas com ao para pra por".split(" "));

/** Sem o plural e sem a vogal de gênero: "halteres" e "halter", "inclinado" e "inclinada". */
const raiz = (p: string) => (p.length > 3 ? p.replace(/(?:es|s)$/, "").replace(/[aeo]$/, "") : p);

/** O conjunto de palavras que importam no nome, em qualquer ordem. */
export function chaveDoExercicio(nome: string): string {
  let t = normalizar(nome);
  for (const [de, para] of EQUIVALENTES) t = t.replace(de, para);
  const palavras = t.split(/[^a-z0-9]+/).filter((p) => p && !CONECTIVOS.has(p)).map(raiz);
  return [...new Set(palavras)].sort().join(" ");
}

const POR_CHAVE = new Map(ITENS.flatMap((i) => [i.nome, ...i.outros].map((n) => [chaveDoExercicio(n), i] as const)));

/** Nessas áreas a palavra costuma ficar subentendida: "Corda", em tríceps, é "tríceps corda". */
const SUBENTENDIDO: Partial<Record<AreaEx, string>> = { triceps: "triceps", biceps: "rosca" };

/** No peito, é a inclinação que separa os subgrupos: sem ela no nome, vale a do subgrupo. */
const INCLINACAO = /inclinad|declinad|ret[oa]|baix|alt|medi/;

/** O exercício do app que corresponde a este, ou undefined se não houver um igual. */
export function itemEquivalente(e: Pick<Exercicio, "nome" | "area">): ItemBiblioteca | undefined {
  const { grupo, nome } = partirSubgrupo(e.nome);
  const contexto = SUBENTENDIDO[e.area];
  const item = POR_CHAVE.get(chaveDoExercicio(nome))
    ?? (contexto && POR_CHAVE.get(chaveDoExercicio(`${contexto} ${nome}`)));
  if (!item) return undefined;
  const outroAngulo = item.area === "peito" && e.area === "peito" && grupo
    && !mesmoSubgrupo(grupo, item.sub) && !INCLINACAO.test(normalizar(nome));
  return outroAngulo ? undefined : item;
}

/* ---------- usar os subgrupos que a pessoa já tem ---------- */

const semPlural = (g: string) => normalizar(g).trim().replace(/\s+/g, " ").replace(/e?s$/, "");

/** O primeiro de cada linha é o que representa os outros. */
const SINONIMOS_DE_SUBGRUPO = [
  ["dorsal", "dorsais", "grande dorsal", "latissimo", "largura"],
  ["meio das costas", "miolo das costas", "romboides", "espessura"],
  ["anterior", "frontal", "deltoide anterior", "ombro anterior"],
  ["lateral", "deltoide lateral", "ombro lateral"],
  ["posterior", "deltoide posterior", "posterior de ombro", "ombro posterior", "posterior de coxa", "isquiotibiais"],
  ["manguito rotador", "manguito"],
  ["quadriceps", "quadriceps femoral"],
  ["panturrilha", "gemeos"],
  ["abdomen", "abdominal", "abdominais", "abdome", "reto abdominal"],
].map((nomes) => nomes.map(semPlural));

const chaveSubgrupo = (g: string) => {
  const k = semPlural(g);
  return SINONIMOS_DE_SUBGRUPO.find((s) => s.includes(k))?.[0] ?? k;
};

const mesmoSubgrupo = (a: string, b: string) => chaveSubgrupo(a) === chaveSubgrupo(b);

/* ---------- a entrega ---------- */

/**
 * Junta o que se repetiu: um exercício da pessoa que não foi reconhecido na
 * entrega e agora é (a lista de outros nomes cresceu) e a cópia do app para ele.
 * Fica o da pessoa, com as imagens. A cópia só sai se estiver como o app a
 * entregou e fora de qualquer treino.
 */
function semRepetidos(dados: Dados): Dados {
  const semGrupo = (n: string) => normalizar(partirSubgrupo(n).nome);
  const emTreino = new Set([
    ...[...dados.agendamentos, ...dados.salvos].flatMap((t) => nomesDoTreino(t.texto)),
    ...Object.values(dados.dias).flatMap((d) => d.feitos ?? []),
  ].map(semGrupo));
  const copias = new Map<string, Exercicio>();
  for (const e of dados.exercicios) {
    const item = itemDaBiblioteca(e.modelo);
    if (item && e.id === `app-${item.id}` && !e.carga && !e.fotos?.length && e.obs === item.obs
      && partirSubgrupo(e.nome).nome === item.nome && !emTreino.has(semGrupo(e.nome))) copias.set(item.id, e);
  }
  if (!copias.size) return dados;

  const sobram = new Set<Exercicio>();
  const exercicios = dados.exercicios.map((e) => {
    if (e.modelo || e.id.startsWith("app-")) return e;
    const item = itemEquivalente(e);
    const copia = item && copias.get(item.id);
    if (!copia || copia.area !== e.area) return e;
    sobram.add(copia);
    return { ...e, obs: e.obs?.trim() ? e.obs : item.obs, modelo: e.fotos?.length ? undefined : item.id };
  });
  return sobram.size ? { ...dados, exercicios: exercicios.filter((e) => !sobram.has(e)) } : dados;
}

export function comBiblioteca(gravados: Dados): Dados {
  const dados = semRepetidos(gravados);
  const entregues = new Set(dados.biblioteca);
  const novos = ITENS.filter((i) => !entregues.has(i.id));
  if (!novos.length) return dados;

  // o que a pessoa já tem fica como está: só ganha o que ainda estava em branco
  const jaTem = new Set<string>();
  const exercicios = dados.exercicios.map((e) => {
    const item = itemDaBiblioteca(e.modelo) ?? itemEquivalente(e);
    if (!item || entregues.has(item.id)) return e;
    jaTem.add(item.id);
    return {
      ...e,
      obs: e.obs?.trim() ? e.obs : item.obs,
      modelo: e.modelo ?? (e.fotos?.length ? undefined : item.id),
    };
  });

  const subgrupos = dados.exercicios.map((e) => ({ area: e.area, grupo: partirSubgrupo(e.nome).grupo }));
  const nomeCom = (i: ItemBiblioteca) => {
    if (!i.sub) return i.nome;
    const dela = subgrupos.find((s) => s.area === i.area && s.grupo && mesmoSubgrupo(s.grupo, i.sub))?.grupo;
    return `[${dela ?? i.sub}] ${i.nome}`;
  };

  return {
    ...dados,
    exercicios: [
      ...exercicios,
      // o id fixo faz a entrega dar sempre no mesmo resultado, mesmo repetida antes de gravar
      ...novos.filter((i) => !jaTem.has(i.id)).map((i): Exercicio => (
        { id: `app-${i.id}`, area: i.area, nome: nomeCom(i), obs: i.obs, modelo: i.id }
      )),
    ],
    biblioteca: [...entregues, ...novos.map((i) => i.id)],
  };
}

/* ---------- as imagens ---------- */

/** Uma imagem que vem com o app, no mesmo formato de referência das fotos da pessoa. */
const PREFIXO = "app:";
export const imagemDoApp = (id: string, qual: 1 | 2 | "m") => `${PREFIXO}${id}-${qual}`;
export const ehDoApp = (ref: string) => ref.startsWith(PREFIXO);
/** Relativo à página, como tudo no app. */
export const enderecoDaImagem = (ref: string) => `exercicios/${ref.slice(PREFIXO.length)}.webp`;

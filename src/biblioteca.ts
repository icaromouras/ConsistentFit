import { ITENS, type ItemBiblioteca } from "./biblioteca-itens.ts";
import { anotacoesDe, comAnotacoes } from "./carga.ts";
import { indiceDoCatalogo, nomesDoTreino, normalizar, partirSubgrupo, trocarNosTreinos } from "./treino-texto.ts";
import type { AreaEx, Dados, Exercicio } from "./types";

/**
 * Leva os exercícios que vêm com o app para o catálogo da pessoa, sem repetir o
 * que ela já cadastrou. Cada um é entregue uma vez só (`Dados.biblioteca` guarda
 * os ids): o que ela excluir não volta, e os que o app ganhar no futuro entram
 * sozinhos. Na primeira vez, o que já estava repetido no catálogo vira um só
 * (`unificar`). Também é lógica pura, sem navegador.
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
  [/\b(?:dumb+ells?|alter(?:es)?)\b/g, "halter"],
  [/\bkick[\s-]*back\b/g, "coice"],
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

/** O mesmo nome pode servir a dois exercícios, um em cada área: "Remada alta na polia", em costas e em ombro. */
const POR_CHAVE = new Map<string, ItemBiblioteca[]>();
for (const item of ITENS) {
  for (const chave of new Set([item.nome, ...item.outros].map(chaveDoExercicio))) {
    POR_CHAVE.set(chave, [...(POR_CHAVE.get(chave) ?? []), item]);
  }
}

/** Nessas áreas a palavra costuma ficar subentendida: "Corda", em tríceps, é "tríceps corda". */
const SUBENTENDIDO: Partial<Record<AreaEx, string>> = { triceps: "triceps", biceps: "rosca" };

/** No peito, é a inclinação que separa os subgrupos: sem ela no nome, vale a do subgrupo. */
const INCLINACAO = /inclinad|declinad|ret[oa]|baix|alt|medi/;

/** O exercício do app que corresponde a este, ou undefined se não houver um igual. */
export function itemEquivalente(e: Pick<Exercicio, "nome" | "area">): ItemBiblioteca | undefined {
  const { grupo, nome } = partirSubgrupo(e.nome);
  const contexto = SUBENTENDIDO[e.area];
  const achados = [nome, ...(contexto ? [`${contexto} ${nome}`] : [])]
    .flatMap((n) => POR_CHAVE.get(chaveDoExercicio(n)) ?? []);
  const item = achados.find((i) => i.area === e.area) ?? achados[0];
  if (!item) return undefined;
  const outroAngulo = item.area === "peito" && e.area === "peito" && grupo
    && !mesmoSubgrupo(grupo, item.sub) && !INCLINACAO.test(normalizar(nome));
  return outroAngulo ? undefined : item;
}

/* ---------- usar os subgrupos que a pessoa já tem ---------- */

const semPlural = (g: string) => normalizar(g).trim().replace(/\s+/g, " ").replace(/e?s$/, "");

/** O primeiro de cada linha é o que representa os outros. */
const SINONIMOS_DE_SUBGRUPO = [
  ["dorsal (latissimo)", "dorsal", "dorsais", "grande dorsal", "latissimo", "largura"],
  [
    "escapulares (trapezio medio e romboides)", "escapulares", "meio das costas", "miolo das costas", "romboides",
    "trapezio", "espessura",
  ],
  ["anterior", "frontal", "deltoide anterior", "ombro anterior"],
  ["lateral", "deltoide lateral", "ombro lateral"],
  ["posterior", "deltoide posterior", "posterior de ombro", "ombro posterior", "posterior de coxa", "isquiotibiais"],
  ["manguito rotador", "manguito"],
  ["quadriceps", "quadriceps femoral"],
  ["panturrilha", "gemeos"],
  ["reto abdominal e transverso", "abdomen", "abdominal", "abdominais", "abdome", "reto abdominal"],
  ["obliquos e quadrado lombar", "obliquo", "obliquos"],
  ["eretores e multifidos", "eretores", "eretores da espinha", "lombar"],
].map((nomes) => nomes.map(semPlural));

const chaveSubgrupo = (g: string) => {
  const k = semPlural(g);
  return SINONIMOS_DE_SUBGRUPO.find((s) => s.includes(k))?.[0] ?? k;
};

const mesmoSubgrupo = (a: string, b: string) => chaveSubgrupo(a) === chaveSubgrupo(b);

const comSubgrupo = (grupo: string, nome: string) => (grupo ? `[${grupo}] ${nome}` : nome);

/** Onde pôr cada exercício do app: no subgrupo que estes já usam, com a grafia deles, ou no sugerido. */
function subgrupoPara(exercicios: Exercicio[]): (item: ItemBiblioteca) => string {
  const usados = exercicios.map((e) => ({ area: e.area, grupo: partirSubgrupo(e.nome).grupo }));
  return (item) =>
    (item.sub && usados.find((u) => u.area === item.area && u.grupo && mesmoSubgrupo(u.grupo, item.sub))?.grupo)
    || item.sub;
}

/** Como cada exercício do app se chama para esta pessoa: o nome no catálogo dela ou, sem ele lá, o do app. */
export function nomesNoCatalogo(exercicios: Exercicio[]): (id: string) => string {
  const nomes = new Map<string | undefined, string>();
  for (const e of exercicios) {
    const id = e.modelo ?? itemEquivalente(e)?.id;
    if (!nomes.has(id)) nomes.set(id, e.nome);
  }
  const subgrupo = subgrupoPara(exercicios);
  return (id) => {
    const item = POR_ID.get(id)!;
    return nomes.get(id) ?? comSubgrupo(subgrupo(item), item.nome);
  };
}

/* ---------- juntar os repetidos ---------- */

const ehCopia = (e: Exercicio) => e.id.startsWith("app-");

/** Subgrupos que o app sugeria antes da lista única e não são mais os dela. */
const SUBGRUPOS_DE_ANTES = new Set(["Dorsal", "Meio das costas", "Trapézio", "Posterior", "Abdômen", "Oblíquo"]);

/** Uma observação igual a uma destas foi o app que escreveu, não a pessoa. */
const TEXTOS_DO_APP = new Set(ITENS.map((i) => i.obs));

/**
 * Consta como entregue sem ter chegado: o app tomava o crucifixo inverso em pé,
 * com halteres, pelo do banco inclinado.
 */
const NAO_CHEGARAM = ["crucifixo-inverso-inclinado"];

/** Iguais nisto, dois nomes só diferem em maiúscula, acento, espaço ou no "alteres" sem h. */
const grafia = (nome: string) => normalizar(nome).replace(/\balteres\b/g, "halteres").replace(/\s+/g, " ").trim();

/**
 * Uma vez por catálogo: o que a pessoa cadastrou e o que o app trouxe viram uma
 * lista só. Entre dois que são o mesmo exercício fica o dela, com as anotações de
 * carga e as fotos de ambos, e os treinos e as marcações de feito passam para o
 * nome que ficou. Quem o app não reconhece não é tocado.
 */
function unificar(dados: Dados): Dados {
  const iguais = new Map<ItemBiblioteca, Exercicio[]>();
  for (const e of dados.exercicios) {
    const item = itemEquivalente(e);
    if (item) iguais.set(item, [...(iguais.get(item) ?? []), e]);
  }

  const dela = dados.exercicios.filter((e) => !ehCopia(e));
  const subgrupo = subgrupoPara(dela);
  /** o subgrupo que o app deu à cópia, e que a pessoa não usa em nada dela */
  const foiSugerido = (e: Exercicio, grupo: string) => ehCopia(e) && SUBGRUPOS_DE_ANTES.has(grupo)
    && !dela.some((x) => x.area === e.area && partirSubgrupo(x.nome).grupo === grupo);

  const mesmoNome = (e: Exercicio, item: ItemBiblioteca) => grafia(partirSubgrupo(e.nome).nome) === grafia(item.nome);
  const preferencia = (e: Exercicio, item: ItemBiblioteca) =>
    (ehCopia(e) ? 0 : 4) + (e.area === item.area ? 2 : 0) + (mesmoNome(e, item) ? 1 : 0);

  const nomeFinal = (e: Exercicio, item: ItemBiblioteca) => {
    const { grupo, nome } = partirSubgrupo(e.nome);
    const curto = mesmoNome(e, item) ? item.nome : nome.trim();
    if (e.area !== item.area) return comSubgrupo(grupo ?? "", curto);
    // o subgrupo que ela escolheu fica; quem está solto, ou num que só o app usava, vai para o da lista única
    const certo = subgrupo(item);
    const fica = grupo && !foiSugerido(e, grupo) && grafia(grupo) !== grafia(certo);
    return comSubgrupo(fica ? grupo : certo, curto);
  };

  const ficou = new Map<Exercicio, Exercicio>(); // cada um de antes → o que está no lugar dele
  for (const [item, todos] of iguais) {
    todos.sort((a, b) => preferencia(b, item) - preferencia(a, item));
    const fica = todos[0];
    const anotacoes = todos.flatMap(anotacoesDe);
    const carga = todos.find((e) => e.carga?.trim())?.carga; // só vale se nenhuma tiver data
    const fotos = [...new Set(todos.flatMap((e) => e.fotos ?? []))];
    const unido: Exercicio = {
      ...(anotacoes.length ? comAnotacoes(fica, anotacoes) : { ...fica, ...(carga && { carga }) }),
      nome: nomeFinal(fica, item),
      obs: todos.map((e) => e.obs?.trim()).find((o) => o && !TEXTOS_DO_APP.has(o)) ?? item.obs,
      ...(fotos.length > 0 && { fotos }),
      // quem já tem foto da pessoa continua só com ela
      modelo: fica.modelo || !fotos.length ? item.id : undefined,
    };
    todos.forEach((e) => ficou.set(e, unido));
  }

  const achar = indiceDoCatalogo(dados.exercicios);
  const treinos = trocarNosTreinos(dados, (nome) => {
    const antes = achar(nome);
    const agora = antes && ficou.get(antes)?.nome;
    return agora === antes?.nome.trim() ? undefined : agora;
  });

  const presentes = new Set([...iguais.keys()].map((i) => i.id));
  return {
    ...treinos,
    exercicios: [...new Set(dados.exercicios.map((e) => ficou.get(e) ?? e))],
    biblioteca: dados.biblioteca?.filter((id) => presentes.has(id) || !NAO_CHEGARAM.includes(id)),
    unificado: true,
  };
}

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
    if (item && ehCopia(e) && !e.carga && !e.fotos?.length && e.obs === item.obs
      && partirSubgrupo(e.nome).nome === item.nome && !emTreino.has(semGrupo(e.nome))) copias.set(item.id, e);
  }
  if (!copias.size) return dados;

  const sobram = new Set<Exercicio>();
  const exercicios = dados.exercicios.map((e) => {
    if (e.modelo || ehCopia(e)) return e;
    const item = itemEquivalente(e);
    const copia = item && copias.get(item.id);
    if (!copia || copia.area !== e.area) return e;
    sobram.add(copia);
    return { ...e, obs: e.obs?.trim() ? e.obs : item.obs, modelo: e.fotos?.length ? undefined : item.id };
  });
  return sobram.size ? { ...dados, exercicios: exercicios.filter((e) => !sobram.has(e)) } : dados;
}

export function comBiblioteca(gravados: Dados): Dados {
  const dados = gravados.unificado ? semRepetidos(gravados) : unificar(gravados);
  const entregues = new Set(dados.biblioteca);
  const novos = ITENS.filter((i) => !entregues.has(i.id));
  if (!novos.length) return dados;

  // o que a pessoa já tem fica como está: só ganha o que ainda estava em branco
  const jaTem = new Set<string>();
  const emprestados = new Set<string>();
  const exercicios = dados.exercicios.map((e) => {
    const igual = itemEquivalente(e);
    // o nome que servia de apelido a outro exercício ganhou o dele: a figura e o texto do app passam para o certo
    const trocou = !!igual && !!e.modelo && e.modelo !== igual.id && !entregues.has(igual.id);
    const item = trocou ? igual : itemDaBiblioteca(e.modelo) ?? igual;
    if (!item || entregues.has(item.id)) return e;
    jaTem.add(item.id);
    if (trocou) emprestados.add(e.modelo!);
    const emBranco = !e.obs?.trim() || (trocou && TEXTOS_DO_APP.has(e.obs));
    return {
      ...e,
      obs: emBranco ? item.obs : e.obs,
      modelo: e.modelo || !e.fotos?.length ? item.id : undefined,
    };
  });

  // quem emprestava a figura a outro nome constava como entregue sem nunca ter entrado na lista: entra agora
  const naLista = new Set(exercicios.map((e) => e.modelo ?? itemEquivalente(e)?.id));
  const chegam = ITENS.filter(({ id }) => (entregues.has(id) ? emprestados.has(id) && !naLista.has(id) : !jaTem.has(id)));
  const subgrupo = subgrupoPara(dados.exercicios);

  return {
    ...dados,
    exercicios: [
      ...exercicios,
      // o id fixo faz a entrega dar sempre no mesmo resultado, mesmo repetida antes de gravar
      ...chegam.map((i): Exercicio => (
        { id: `app-${i.id}`, area: i.area, nome: comSubgrupo(subgrupo(i), i.nome), obs: i.obs, modelo: i.id }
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

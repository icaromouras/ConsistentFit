import type { Agendamento, Anotacao, AreaEx, Cat, Cores, Dados, DiaInfo, Exercicio, Repet, TemaId, Tipo, TreinoSalvo } from "./types";
import { itemDaBiblioteca } from "./biblioteca.ts";
import { comAnotacoes } from "./carga.ts";
import { EH_FOTO, LIMITE_FOTO_CHARS, MAX_FOTOS } from "./fotos.ts";
import { chaveNome, indiceDoCatalogo, partirSubgrupoEmEdicao, semNome, trocarNosTreinos } from "./treino-texto.ts";
import { PRONTOS, comTudoDoApp } from "./treinos-prontos.ts";

export const KEY = "consistentfit-v1";
const KEY_ANTIGA = "treinos-v1";
/** cópia intocada de dados que não puderam ser lidos (ver `lerGravado`) */
const KEY_ILEGIVEL = "consistentfit-ilegivel";
/** como estava tudo antes de juntar os exercícios repetidos (ver `carregar`) */
const KEY_ANTES = "consistentfit-antes-de-unificar";

export const VAZIO: Dados = {
  dias: {}, agendamentos: [], salvos: [], exercicios: [], metaAno: 0, anotacoes: "",
  tema: "papel", cores: {},
};

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

export const iso = (y: number, m: number, d: number) =>
  `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

export const parseIso = (k: string) =>
  new Date(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10));

/** A data de hoje, "AAAA-MM-DD", no fuso do aparelho. */
export const hojeIso = () => {
  const d = new Date();
  return iso(d.getFullYear(), d.getMonth(), d.getDate());
};

/** Um dia só com nota (descanso, viagem) não é dia treinado. */
export const treinou = (d: DiaInfo | undefined): boolean => !!d && !!(d.f || d.c || d.a);

/** Um exercício sem nome só vale a pena guardar se já tem alguma coisa anotada. */
export const exercicioVazio = (e: Exercicio): boolean =>
  semNome(e.nome) && !e.obs?.trim() && !e.carga?.trim() && !e.fotos?.length;

/** O nome a guardar: quem tem coisas anotadas mas ficou sem nome não pode virar um cartão mudo. */
export const nomeOuSemNome = (nome: string): string => {
  if (!semNome(nome)) return nome.trim();
  const { grupo } = partirSubgrupoEmEdicao(nome);
  return grupo ? `[${grupo}] Sem nome` : "Sem nome";
};

const ehObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** Interpreta o que está gravado, ou lança se não for um registro do app. */
function interpretar(raw: string): Dados {
  const lido: unknown = JSON.parse(raw);
  if (!ehObj(lido)) throw new Error("formato inesperado");
  const d = { ...VAZIO, ...(lido as Partial<Dados>) };
  // um tema inválido (versão antiga, arquivo editado à mão) deixaria a tela sem cor
  if (!TEMAS_VALIDOS.includes(d.tema)) d.tema = VAZIO.tema;
  if (!ehObj(d.cores)) d.cores = {};
  if (!ehObj(d.dias)) d.dias = {};
  if (!Array.isArray(d.agendamentos)) d.agendamentos = [];
  if (!Array.isArray(d.salvos)) d.salvos = [];
  if (!Array.isArray(d.biblioteca)) d.biblioteca = undefined;
  if (!Array.isArray(d.prontos)) d.prontos = undefined;
  // o app pode ter fechado no meio de um cadastro: o cartão em branco sai, o que tem conteúdo ganha título
  d.exercicios = (Array.isArray(d.exercicios) ? d.exercicios : [])
    .filter((e) => !exercicioVazio(e))
    .map((e) => (semNome(e.nome) ? { ...e, nome: nomeOuSemNome(e.nome) } : e));
  return d;
}

/** O que está gravado, já com os exercícios e os treinos que vêm com o app. */
export function carregar(): Dados {
  const gravado = lerGravado();
  if (!gravado.unificado && gravado.exercicios.length) {
    // juntar os repetidos mexe em treinos prontos e não tem volta: fica uma cópia de como estava
    try {
      localStorage.setItem(KEY_ANTES, localStorage.getItem(KEY) ?? "");
    } catch {
      // sem espaço para a cópia: segue sem ela
    }
  }
  try {
    return comTudoDoApp(gravado);
  } catch (e) {
    // melhor abrir com tudo como estava do que não abrir
    console.error("não deu para atualizar o que vem com o app", e);
    return gravado;
  }
}

/** Para "apagar tudo": a cópia de antes também são dados da pessoa. */
export function esquecerCopiaDeAntes() {
  try {
    localStorage.removeItem(KEY_ANTES);
  } catch {
    // sem storage não há o que esquecer
  }
}

function lerGravado(): Dados {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      try {
        return interpretar(raw);
      } catch {
        // Nunca deixar o app vazio gravar por cima do que não se conseguiu ler:
        // o original vai para outra chave, e a tela avisa e oferece a cópia.
        try {
          localStorage.setItem(KEY_ILEGIVEL, raw);
        } catch {
          // não cabem os dois: a cópia toma o lugar do original
          localStorage.removeItem(KEY);
          localStorage.setItem(KEY_ILEGIVEL, raw);
        }
        return VAZIO;
      }
    }

    // migração do app antigo (musculação → força, cardio → aeróbico)
    const antigo = localStorage.getItem(KEY_ANTIGA);
    if (antigo) {
      const v = JSON.parse(antigo) as {
        dias?: Record<string, { m?: boolean; c?: boolean; nota?: string }>;
        plano?: string;
        objetivos?: string;
      };
      const dias: Record<string, DiaInfo> = {};
      Object.entries(v.dias ?? {}).forEach(([k, d]) => {
        dias[k] = { f: !!d.m, a: !!d.c, nota: d.nota || "" };
      });
      const anotacoes = [v.plano, v.objetivos].filter((t) => (t || "").trim()).join("\n\n");
      return { ...VAZIO, dias, anotacoes };
    }
  } catch {
    // storage indisponível: começa vazio
  }
  return VAZIO;
}

export function salvar(dados: Dados) {
  localStorage.setItem(KEY, JSON.stringify(dados));
}

/** O registro que `carregar` não conseguiu ler e guardou à parte, se houver. */
export function dadosIlegiveis(): string | null {
  try {
    return localStorage.getItem(KEY_ILEGIVEL);
  } catch {
    return null;
  }
}

export function esquecerIlegiveis() {
  try {
    localStorage.removeItem(KEY_ILEGIVEL);
  } catch {
    // sem storage não há o que esquecer
  }
}

const inicioSemana = (d: Date) => {
  const x = new Date(d);
  x.setDate(d.getDate() - d.getDay());
  x.setHours(0, 0, 0, 0);
  return x;
};

export const repeteNaSemana = (r: Repet) => r === "semanal" || r === "quinzenal";

export function agendadosNoDia(ags: Agendamento[], k: string): Agendamento[] {
  const d = parseIso(k);
  // dia 31 num mês de 30: vale o último dia do mês, senão o mês ficaria sem treino
  const ultimoDoMes = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  return ags.filter((a) => {
    const ini = parseIso(a.inicio);
    if (d < ini) return false;
    if (a.repet === "nunca") return k === a.inicio;
    if (a.repet === "mensal") return d.getDate() === Math.min(ini.getDate(), ultimoDoMes);
    if (!a.diasSemana.includes(d.getDay())) return false;
    if (a.repet === "semanal") return true;
    const semanas = Math.round((inicioSemana(d).getTime() - inicioSemana(ini).getTime()) / 604800000);
    return semanas % 2 === 0;
  });
}

/**
 * O que gravar ao trocar a repetição de um treino enquanto se está no dia `k`:
 * a regra nova tem de incluir esse dia. "Só neste dia", escolhido no dia 22,
 * vale para o 22 — e não para a data em que a repetição tinha começado.
 */
export function patchRepeticao(
  a: Agendamento, repet: Repet, k: string
): Pick<Agendamento, "repet" | "diasSemana" | "inicio"> {
  const diaSem = parseIso(k).getDay();
  let diasSemana = a.diasSemana;
  if (repeteNaSemana(repet) && !diasSemana.includes(diaSem)) {
    // vindo de "só neste dia"/"todo mês", os dias guardados são só o resto de uma escolha antiga
    diasSemana = repeteNaSemana(a.repet) ? [...diasSemana, diaSem].sort() : [diaSem];
  }
  // mantém o começo original sempre que der; na semana ímpar de um quinzenal, o começo anda uma semana
  const ini = parseIso(a.inicio);
  const mais7 = new Date(ini.getFullYear(), ini.getMonth(), ini.getDate() + 7);
  const umaSemanaDepois = iso(mais7.getFullYear(), mais7.getMonth(), mais7.getDate());
  const inicio = [a.inicio, umaSemanaDepois].find(
    (i) => agendadosNoDia([{ ...a, repet, diasSemana, inicio: i }], k).length > 0
  ) ?? k;
  return { repet, diasSemana, inicio };
}

/**
 * Troca o nome de um exercício e leva a mudança para os treinos (agendados e
 * salvos) e para as marcações de feito, que guardam o nome por extenso: sem
 * isso, mudar o subgrupo no catálogo desligaria peso, observação e fotos dos
 * treinos prontos.
 */
export function renomearExercicio(dados: Dados, id: string, para: string): Dados {
  const de = dados.exercicios.find((e) => e.id === id)?.nome;
  if (de === undefined || de === para) return dados;
  const exercicios = dados.exercicios.map((e) => (e.id === id ? { ...e, nome: para } : e));

  // o nome antigo era de dois exercícios: não dá para saber de qual deles o treino fala
  const ambiguo = dados.exercicios.some((e) => e.id !== id && chaveNome(e.nome) === chaveNome(de));
  if (semNome(de) || semNome(para) || ambiguo) return { ...dados, exercicios };

  // procura pelo catálogo de antes, para pegar também as linhas ligadas de forma tolerante
  const achar = indiceDoCatalogo(dados.exercicios);
  return { ...trocarNosTreinos(dados, (nome) => (achar(nome)?.id === id ? para : undefined)), exercicios };
}

/* ---------- backup: exportar e importar ---------- */

const VERSAO_BACKUP = 1;
const CHAVE_DIA = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const REPETS: Repet[] = ["nunca", "semanal", "quinzenal", "mensal"];
const TIPOS_VALIDOS: Tipo[] = ["f", "c", "a"];
const CATS: Cat[] = ["aerobico", "core", "biceps", "triceps", "ombro", "costas", "peito", "inferiores", "equilibrio", "mobilidade", "combinado"];
const AREAS_EX: AreaEx[] = ["inferiores", "core", "peito", "ombro", "biceps", "triceps", "costas", "equilibrio", "mobilidade"];
const TEMAS_VALIDOS: TemaId[] = ["papel", "carbono", "nevoa", "fita"];
const HEX = /^#[0-9a-fA-F]{6}$/;

/** Uma carga é texto livre, mas curto; em branco não é carga. */
const lerCarga = (v: unknown) => (typeof v === "string" && v.trim() ? v.slice(0, 60) : undefined);

/** Uma anotação de carga do arquivo, ou nada se faltar o dia ou o texto. */
const lerAnotacao = (v: unknown): Anotacao[] => {
  if (!ehObj(v) || typeof v.em !== "string" || !CHAVE_DIA.test(v.em)) return [];
  const carga = lerCarga(v.carga);
  return carga ? [{ em: v.em, carga }] : [];
};

export function nomeArquivoBackup(d = new Date()): string {
  return `consistentfit-${iso(d.getFullYear(), d.getMonth(), d.getDate())}.json`;
}

export function baixarBackup(dados: Dados) {
  baixarArquivo(nomeArquivoBackup(), JSON.stringify(
    { app: "consistentfit", versao: VERSAO_BACKUP, exportadoEm: new Date().toISOString(), dados },
    null,
    2
  ));
}

export function baixarArquivo(nome: string, conteudo: string) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // com folga: um backup com fotos é grande, e soltar o endereço cedo demais cortaria o download
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export interface ResultadoImport {
  dados: Dados;
  resumo: { dias: number; agendamentos: number; salvos: number; exercicios: number };
  descartados: number;
}

/** Lê um arquivo de backup, descartando entradas inválidas. Devolve null se o arquivo não for do app. */
export function lerBackup(texto: string): ResultadoImport | null {
  let bruto: unknown;
  try {
    bruto = JSON.parse(texto);
  } catch {
    return null;
  }
  if (!ehObj(bruto)) return null;

  // aceita tanto o arquivo exportado quanto um dump direto do estado
  const raiz = ehObj(bruto.dados) ? bruto.dados : bruto;
  if (!["dias", "agendamentos", "salvos", "metaAno", "anotacoes"].some((k) => k in raiz)) return null;

  let descartados = 0;
  const ids = new Set<string>();
  const idUnico = (v: unknown) => {
    const base = typeof v === "string" && v.trim() && !ids.has(v) ? v : uid();
    ids.add(base);
    return base;
  };

  const dias: Record<string, DiaInfo> = {};
  if (ehObj(raiz.dias)) {
    Object.entries(raiz.dias).forEach(([k, v]) => {
      if (!CHAVE_DIA.test(k) || !ehObj(v)) {
        descartados++;
        return;
      }
      const dia: DiaInfo = {};
      if (v.f === true) dia.f = true;
      if (v.c === true) dia.c = true;
      if (v.a === true) dia.a = true;
      if (typeof v.nota === "string" && v.nota.trim()) dia.nota = v.nota;
      if (Array.isArray(v.feitos)) {
        const feitos = v.feitos.filter((n): n is string => typeof n === "string" && !!n.trim()).slice(0, 200);
        if (feitos.length) dia.feitos = feitos;
      }
      if (dia.f || dia.c || dia.a || dia.nota || dia.feitos) dias[k] = dia;
      else descartados++;
    });
  }

  const agendamentos: Agendamento[] = [];
  if (Array.isArray(raiz.agendamentos)) {
    raiz.agendamentos.forEach((a) => {
      if (!ehObj(a) || typeof a.texto !== "string" || typeof a.inicio !== "string" || !CHAVE_DIA.test(a.inicio)) {
        descartados++;
        return;
      }
      const repet = REPETS.includes(a.repet as Repet) ? (a.repet as Repet) : "nunca";
      const diasSemana = Array.isArray(a.diasSemana)
        ? a.diasSemana.filter((d): d is number => typeof d === "number" && d >= 0 && d <= 6)
        : [];
      agendamentos.push({
        id: idUnico(a.id),
        texto: a.texto,
        tipos: Array.isArray(a.tipos) ? a.tipos.filter((t): t is Tipo => TIPOS_VALIDOS.includes(t as Tipo)) : [],
        inicio: a.inicio,
        repet,
        // uma repetição semanal sem dias marcados nunca apareceria no calendário
        diasSemana:
          (repet === "semanal" || repet === "quinzenal") && diasSemana.length === 0
            ? [parseIso(a.inicio).getDay()]
            : diasSemana,
      });
    });
  }

  const salvos: TreinoSalvo[] = [];
  if (Array.isArray(raiz.salvos)) {
    raiz.salvos.forEach((s) => {
      if (!ehObj(s) || !CATS.includes(s.cat as Cat)) {
        descartados++;
        return;
      }
      salvos.push({
        id: idUnico(s.id),
        cat: s.cat as Cat,
        nome: typeof s.nome === "string" && s.nome.trim() ? s.nome : "Treino sem nome",
        texto: typeof s.texto === "string" ? s.texto : "",
      });
    });
  }

  const metaAno =
    typeof raiz.metaAno === "number" && Number.isFinite(raiz.metaAno) && raiz.metaAno > 0
      ? Math.floor(raiz.metaAno)
      : 0;

  const exercicios: Exercicio[] = [];
  if (Array.isArray(raiz.exercicios)) {
    raiz.exercicios.forEach((e) => {
      if (!ehObj(e) || !AREAS_EX.includes(e.area as AreaEx) || typeof e.nome !== "string") {
        descartados++;
        return;
      }
      const historico: unknown[] = Array.isArray(e.historico) ? e.historico : [];
      const deAntes = historico.flatMap(lerAnotacao);
      descartados += historico.length - deAntes.length;
      // a atual vem na frente: se o histórico repetir o dia dela, é ela que vale
      const anotacoes = [...lerAnotacao({ em: e.cargaEm, carga: e.carga }), ...deAntes];
      // só entram data URIs de imagem: o valor vai direto para um <img src>
      const brutas: unknown[] = Array.isArray(e.fotos) ? e.fotos : [];
      const fotos = brutas
        .filter((f): f is string => typeof f === "string" && f.length <= LIMITE_FOTO_CHARS && EH_FOTO.test(f))
        .slice(0, MAX_FOTOS);
      descartados += brutas.length - fotos.length;
      const base: Exercicio = {
        id: "",
        area: e.area as AreaEx,
        nome: e.nome,
        obs: typeof e.obs === "string" && e.obs.trim() ? e.obs : undefined,
        carga: lerCarga(e.carga),
        fotos: fotos.length ? fotos : undefined,
        modelo: typeof e.modelo === "string" ? itemDaBiblioteca(e.modelo)?.id : undefined,
      };
      const lido = anotacoes.length ? comAnotacoes(base, anotacoes) : base;
      if (exercicioVazio(lido)) descartados++;
      else exercicios.push({ ...lido, id: idUnico(e.id) });
    });
  }

  // só os ids que existem; sem a lista (backup antigo), quem importa entrega a biblioteca de novo
  const biblioteca = Array.isArray(raiz.biblioteca)
    ? raiz.biblioteca.filter((i): i is string => typeof i === "string" && !!itemDaBiblioteca(i))
    : undefined;
  const prontos = Array.isArray(raiz.prontos) ? PRONTOS.map((t) => t.id).filter((i) => (raiz.prontos as unknown[]).includes(i)) : undefined;

  const cores: Cores = {};
  if (ehObj(raiz.cores)) {
    TIPOS_VALIDOS.forEach((t) => {
      const v = raiz.cores as Record<string, unknown>;
      if (typeof v[t] === "string" && HEX.test(v[t] as string)) cores[t] = v[t] as string;
    });
  }

  return {
    dados: {
      dias,
      agendamentos,
      salvos,
      exercicios,
      metaAno,
      anotacoes: typeof raiz.anotacoes === "string" ? raiz.anotacoes : "",
      tema: TEMAS_VALIDOS.includes(raiz.tema as TemaId) ? (raiz.tema as TemaId) : "papel",
      cores,
      biblioteca,
      prontos,
      unificado: raiz.unificado === true || undefined,
    },
    resumo: {
      dias: Object.values(dias).filter(treinou).length,
      agendamentos: agendamentos.length,
      salvos: salvos.length,
      exercicios: exercicios.length,
    },
    descartados,
  };
}

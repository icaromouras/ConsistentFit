import type { Dados } from "./types";
import { ajustarFoto, bytesDaFoto } from "./fotos.ts";

/**
 * Depósito das fotos de execução, no IndexedDB.
 *
 * Elas não podem morar no localStorage: ele tem uns 5 MB para o app inteiro (no
 * iPhone, menos na prática), é rescrito por completo a cada alteração, e uma
 * única foto de qualidade já o enche. O IndexedDB comporta centenas de MB e
 * grava cada foto isoladamente.
 *
 * O exercício guarda só a *referência* (`Exercicio.fotos`: uma lista de ids).
 * Referências no formato antigo — o próprio data URI — continuam válidas:
 * aparecem normalmente e são migradas para cá na abertura do app.
 *
 * Ao lado de cada foto fica a miniatura dela, para as listas: abrir a foto
 * inteira só para desenhar um quadradinho custa uns 5 MB de memória cada.
 *
 * O backup segue o mesmo formato de sempre, com os data URIs embutidos
 * (`embutirFotos` / `internalizarFotos`), então arquivos antigos e novos se
 * leem entre si.
 */

const NOME_DB = "consistentfit-fotos";
const LOJA = "fotos";
const SUFIXO_MINI = ":mini";
const chaveMini = (id: string) => id + SUFIXO_MINI;

/** Fotos inteiras lidas por último: só o bastante para passar de uma à outra no visor sem piscar. */
const cache = new Map<string, string>();
const MAX_CACHE = 8;
/** Miniaturas já lidas nesta sessão (uns 20 KB cada). */
const minis = new Map<string, string>();
/** Tamanho de cada foto já vista, em caracteres do data URI. */
const tamanhos = new Map<string, number>();
/** ids gravados nesta sessão: a faxina nunca os apaga, mesmo antes de o estado alcançá-los. */
const recentes = new Set<string>();

function lembrar(id: string, dataUri: string) {
  cache.delete(id);
  cache.set(id, dataUri);
  tamanhos.set(id, dataUri.length);
  if (cache.size > MAX_CACHE) cache.delete(cache.keys().next().value!);
}

export const ehDataUri = (ref: string) => ref.startsWith("data:");

/** Todas as fotos referenciadas pelos exercícios. */
export const fotosDe = (dados: Dados): string[] => dados.exercicios.flatMap((e) => e.fotos ?? []);

export function novoIdFoto(): string {
  const base = globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36);
  return `f-${base}`;
}

let conexao: Promise<IDBDatabase> | null = null;

function abrir(): Promise<IDBDatabase> {
  if (conexao) return conexao;
  const nova = new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB indisponível"));
      return;
    }
    const req = indexedDB.open(NOME_DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(LOJA);
    req.onsuccess = () => {
      const db = req.result;
      // outra aba pediu para atualizar o banco: solta a conexão e reabre na próxima
      db.onversionchange = () => {
        db.close();
        soltar();
      };
      // o sistema derrubou a conexão
      db.onclose = soltar;
      resolve(db);
    };
    req.onerror = () => reject(req.error);
  });
  const soltar = () => {
    if (conexao === nova) conexao = null;
  };
  // uma falha de abertura não pode ficar guardada: a próxima chamada tenta de novo
  nova.catch(soltar);
  conexao = nova;
  return nova;
}

const faltouEspaco = (err: unknown) => (err as { name?: string } | null)?.name === "QuotaExceededError";

/**
 * Roda uma operação e só resolve quando a transação foi de fato gravada.
 * `operar` devolve como colher o resultado depois que ela completa.
 *
 * O iPhone derruba a conexão com o banco quando o app passa um tempo em segundo
 * plano, às vezes sem avisar, e aí a primeira operação na volta falha. Por isso
 * uma falha que não seja de espaço abre outra conexão e tenta mais uma vez —
 * todas as operações daqui podem se repetir sem efeito dobrado.
 */
async function transacao<T>(modo: IDBTransactionMode, operar: (loja: IDBObjectStore) => () => T): Promise<T> {
  const tentar = async () => {
    const db = await abrir();
    return new Promise<T>((resolve, reject) => {
      const tx = db.transaction(LOJA, modo);
      // estourar a cota aborta a transação: o erro vem dela, não do pedido
      tx.onabort = () => reject(tx.error ?? new Error("transação interrompida"));
      const colher = operar(tx.objectStore(LOJA));
      tx.oncomplete = () => resolve(colher());
    });
  };
  try {
    return await tentar();
  } catch (err) {
    if (faltouEspaco(err)) throw err;
    conexao = null;
    return tentar();
  }
}

/** Mensagem para a tela quando guardar uma foto falha. */
export function mensagemDeFalha(err: unknown): string {
  return faltouEspaco(err)
    ? "Sem espaço no navegador para mais fotos. Apague alguma foto antiga para abrir espaço."
    : "Este navegador não conseguiu guardar a foto. Se estiver em aba privada, abra o app normalmente.";
}

export async function guardarFoto(id: string, dataUri: string): Promise<void> {
  recentes.add(id);
  await transacao("readwrite", (l) => {
    l.put(dataUri, id);
    return () => undefined;
  });
  lembrar(id, dataUri);
}

/** O que está guardado sob uma chave; null se não houver nada ou se o depósito falhar. */
async function ler(chave: string): Promise<string | null> {
  const dado = await transacao<unknown>("readonly", (l) => {
    const req = l.get(chave);
    return () => req.result;
  }).catch(() => null);
  return typeof dado === "string" ? dado : null;
}

const chavesGuardadas = (): Promise<string[]> =>
  transacao("readonly", (l) => {
    const req = l.getAllKeys();
    return () => req.result.map(String);
  });

/** Devolve o data URI da referência, ou null se ela não existir mais. */
export async function lerFoto(ref: string): Promise<string | null> {
  const emMemoria = fotoEmMemoria(ref);
  if (emMemoria) return emMemoria;
  const guardada = await ler(ref);
  if (guardada) lembrar(ref, guardada);
  return guardada;
}

/**
 * Faz a miniatura de uma foto e a guarda ao lado dela. De passagem, troca pela
 * versão do tamanho do iPhone a foto que veio maior. As duas entram na mesma
 * transação: ou tudo fica gravado, ou a foto continua exatamente como estava.
 */
async function ajustar(ref: string): Promise<string | null> {
  const cheia = await lerFoto(ref);
  if (!cheia) return null;
  try {
    const { mini, menor } = await ajustarFoto(cheia);
    if (!ehDataUri(ref)) await gravarAjuste(ref, mini, menor).catch(() => {}); // sem espaço: refaz na próxima vez
    return mini;
  } catch {
    return cheia; // este navegador não reduz esta imagem: mostra ela mesma
  }
}

async function gravarAjuste(id: string, mini: string, menor: string | null) {
  const gravou = await transacao("readwrite", (l) => {
    // ela pode ter sido apagada enquanto era ajustada: não a traz de volta
    const existe = l.getKey(id);
    existe.onsuccess = () => {
      if (existe.result === undefined) return;
      l.put(mini, chaveMini(id));
      if (menor) l.put(menor, id);
    };
    return () => existe.result !== undefined;
  });
  if (gravou && menor) lembrar(id, menor);
}

let filaDeAjustes: Promise<unknown> = Promise.resolve();
const minisPedidas = new Map<string, Promise<string | null>>();

/**
 * Miniatura de uma foto. A que ainda não existe é feita aqui, uma de cada vez:
 * abrir dezenas de fotos inteiras ao mesmo tempo é o que derruba um celular com
 * pouca memória.
 */
export function lerMini(ref: string): Promise<string | null> {
  const emMemoria = miniEmMemoria(ref);
  if (emMemoria) return Promise.resolve(emMemoria);
  const pedida = minisPedidas.get(ref);
  if (pedida) return pedida;

  const nova = (async () => {
    const guardada = ehDataUri(ref) ? null : await ler(chaveMini(ref));
    const mini = guardada ?? (await proximoDaFila(() => ajustar(ref)));
    if (mini) minis.set(ref, mini);
    return mini;
  })();
  minisPedidas.set(ref, nova);
  nova.finally(() => minisPedidas.delete(ref));
  return nova;
}

function proximoDaFila<T>(tarefa: () => Promise<T>): Promise<T> {
  const vez = filaDeAjustes.then(tarefa);
  filaDeAjustes = vez.catch(() => {});
  return vez;
}

/**
 * Ajusta em segundo plano as fotos que ainda não passaram por isso: as guardadas
 * por versões antigas do app e as que chegam num backup. Cada uma passa uma vez
 * só; fechar o app no meio não perde nada, o resto fica para a próxima abertura.
 */
export async function ajustarFotos(refs: string[]): Promise<void> {
  const prontas = new Set(await chavesGuardadas());
  for (const ref of refs) {
    if (ehDataUri(ref) || prontas.has(chaveMini(ref))) continue;
    await lerMini(ref);
    await new Promise((ok) => setTimeout(ok, 50)); // deixa a tela responder entre uma e outra
  }
}

/** Leitura síncrona do que já está em memória — para o primeiro desenho não piscar. */
export const fotoEmMemoria = (ref: string): string | null => (ehDataUri(ref) ? ref : cache.get(ref) ?? null);
export const miniEmMemoria = (ref: string): string | null => minis.get(ref) ?? null;

export async function apagarFotos(refs: string[]): Promise<void> {
  const ids = refs.filter((r) => !ehDataUri(r));
  if (!ids.length) return;
  ids.forEach((i) => {
    cache.delete(i);
    minis.delete(i);
    tamanhos.delete(i);
  });
  await transacao("readwrite", (l) => {
    ids.forEach((i) => {
      l.delete(i);
      l.delete(chaveMini(i));
    });
    return () => undefined;
  });
}

/** Apaga tudo — usado por "apagar tudo". */
export async function limparFotos(): Promise<void> {
  cache.clear();
  minis.clear();
  tamanhos.clear();
  await transacao("readwrite", (l) => {
    l.clear();
    return () => undefined;
  });
}

/** Quanto as fotos referenciadas ocupam, em bytes aproximados. */
export async function tamanhoDasFotos(refs: string[]): Promise<number> {
  const ids = refs.filter((r) => !ehDataUri(r));
  if (ids.some((i) => !tamanhos.has(i))) {
    await transacao("readonly", (l) => {
      const cursor = l.openCursor();
      cursor.onsuccess = () => {
        const c = cursor.result;
        if (!c) return;
        if (typeof c.value === "string") tamanhos.set(String(c.key), c.value.length);
        c.continue();
      };
      return () => undefined;
    }).catch(() => undefined);
  }
  return refs.reduce(
    (total, r) => total + (ehDataUri(r) ? bytesDaFoto(r) : Math.round((tamanhos.get(r) ?? 0) * 0.75)),
    0
  );
}

/**
 * Apaga as fotos que nenhum exercício referencia mais (sobras de uma gravação
 * interrompida, de um backup substituído...). Nunca toca nas gravadas agora.
 */
export async function coletarLixo(referenciadas: Set<string>): Promise<void> {
  const donos = new Set((await chavesGuardadas()).map((k) => (k.endsWith(SUFIXO_MINI) ? k.slice(0, -SUFIXO_MINI.length) : k)));
  await apagarFotos([...donos].filter((id) => !referenciadas.has(id) && !recentes.has(id)));
}

/**
 * Cópia dos dados com cada foto trocada pelo próprio data URI — o formato do
 * backup. `faltaram` conta as que não puderam ser lidas, para a tela avisar.
 */
export async function embutirFotos(dados: Dados): Promise<{ dados: Dados; faltaram: number }> {
  let faltaram = 0;
  const exercicios = [];
  for (const e of dados.exercicios) {
    if (!e.fotos?.length) {
      exercicios.push(e);
      continue;
    }
    const lidas = (await Promise.all(e.fotos.map(lerFoto))).filter((f): f is string => !!f);
    faltaram += e.fotos.length - lidas.length;
    exercicios.push({ ...e, fotos: lidas.length ? lidas : undefined });
  }
  return { dados: { ...dados, exercicios }, faltaram };
}

/**
 * O caminho inverso, ao importar: grava cada data URI no depósito e deixa só a
 * referência. Uma foto que não couber é largada e contada em `perdidas`, sem
 * derrubar o resto da importação.
 */
export async function internalizarFotos(dados: Dados): Promise<{ dados: Dados; perdidas: number }> {
  let perdidas = 0;
  const exercicios = [];
  for (const e of dados.exercicios) {
    if (!e.fotos?.length) {
      exercicios.push(e);
      continue;
    }
    const refs: string[] = [];
    for (const f of e.fotos) {
      if (!ehDataUri(f)) {
        refs.push(f);
        continue;
      }
      const id = novoIdFoto();
      try {
        await guardarFoto(id, f);
        refs.push(id);
      } catch {
        perdidas++;
      }
    }
    exercicios.push({ ...e, fotos: refs.length ? refs : undefined });
  }
  return { dados: { ...dados, exercicios }, perdidas };
}

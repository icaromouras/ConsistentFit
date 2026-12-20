import type { Dados } from "./types";
import { bytesDaFoto } from "./fotos";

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
 * O backup segue o mesmo formato de sempre, com os data URIs embutidos
 * (`embutirFotos` / `internalizarFotos`), então arquivos antigos e novos se
 * leem entre si.
 */

const NOME_DB = "consistentfit-fotos";
const LOJA = "fotos";

/** data URIs já lidos, para a foto não piscar a cada tela que a mostra. */
const cache = new Map<string, string>();
/** ids gravados nesta sessão: a faxina nunca os apaga, mesmo antes de o estado alcançá-los. */
const recentes = new Set<string>();

export const ehDataUri = (ref: string) => ref.startsWith("data:");

export function novoIdFoto(): string {
  const base = globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36);
  return `f-${base}`;
}

let conexao: Promise<IDBDatabase> | null = null;

function abrir(): Promise<IDBDatabase> {
  if (!conexao) {
    conexao = new Promise<IDBDatabase>((resolve, reject) => {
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
          conexao = null;
        };
        resolve(db);
      };
      req.onerror = () => reject(req.error);
    });
    // uma falha de abertura não pode ficar guardada: a próxima chamada tenta de novo
    conexao.catch(() => {
      conexao = null;
    });
  }
  return conexao;
}

/** Roda uma operação e só resolve quando a transação foi de fato gravada. */
function executar<T>(modo: IDBTransactionMode, fn: (loja: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return abrir().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(LOJA, modo);
        const req = fn(tx.objectStore(LOJA));
        let valor: T;
        req.onsuccess = () => {
          valor = req.result;
        };
        tx.oncomplete = () => resolve(valor);
        // estourar a cota aborta a transação: o erro vem dela, não do pedido
        tx.onabort = () => reject(tx.error ?? req.error);
        tx.onerror = () => reject(tx.error ?? req.error);
      })
  );
}

/** Mensagem para a tela quando guardar uma foto falha. */
export function mensagemDeFalha(err: unknown): string {
  const nome = (err as { name?: string } | null)?.name;
  return nome === "QuotaExceededError"
    ? "Sem espaço no navegador para mais fotos. Apague alguma foto antiga para abrir espaço."
    : "Este navegador não conseguiu guardar a foto. Se estiver em aba privada, abra o app normalmente.";
}

export async function guardarFoto(id: string, dataUri: string): Promise<void> {
  recentes.add(id);
  await executar("readwrite", (l) => l.put(dataUri, id));
  cache.set(id, dataUri);
}

/** Devolve o data URI da referência, ou null se ela não existir mais. */
export async function lerFoto(ref: string): Promise<string | null> {
  if (ehDataUri(ref)) return ref;
  const guardada = cache.get(ref);
  if (guardada) return guardada;
  try {
    const dado = await executar<string | undefined>("readonly", (l) => l.get(ref));
    if (typeof dado !== "string") return null;
    cache.set(ref, dado);
    return dado;
  } catch {
    return null;
  }
}

/** Leitura síncrona do que já está em memória — para o primeiro desenho não piscar. */
export const fotoEmMemoria = (ref: string): string | null => (ehDataUri(ref) ? ref : cache.get(ref) ?? null);

export async function apagarFotos(refs: string[]): Promise<void> {
  const ids = refs.filter((r) => !ehDataUri(r));
  ids.forEach((i) => cache.delete(i));
  if (!ids.length) return;
  const db = await abrir();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(LOJA, "readwrite");
    const loja = tx.objectStore(LOJA);
    ids.forEach((i) => loja.delete(i));
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
  });
}

/** Apaga tudo — usado por "apagar tudo". */
export async function limparFotos(): Promise<void> {
  cache.clear();
  await executar("readwrite", (l) => l.clear());
}

/** Tamanho (em caracteres do data URI) de cada foto guardada. */
function tamanhosGuardados(): Promise<Map<string, number>> {
  return abrir().then(
    (db) =>
      new Promise<Map<string, number>>((resolve, reject) => {
        const tx = db.transaction(LOJA, "readonly");
        const mapa = new Map<string, number>();
        const cur = tx.objectStore(LOJA).openCursor();
        cur.onsuccess = () => {
          const c = cur.result;
          if (!c) return;
          mapa.set(String(c.key), typeof c.value === "string" ? c.value.length : 0);
          c.continue();
        };
        tx.oncomplete = () => resolve(mapa);
        tx.onabort = () => reject(tx.error);
      })
  );
}

/** Quanto as fotos referenciadas ocupam, em bytes aproximados. */
export async function tamanhoDasFotos(refs: string[]): Promise<number> {
  let guardadas: Map<string, number> | null = null;
  let total = 0;
  for (const r of refs) {
    if (ehDataUri(r)) {
      total += bytesDaFoto(r);
      continue;
    }
    guardadas ??= await tamanhosGuardados().catch(() => new Map<string, number>());
    total += Math.round((guardadas.get(r) ?? 0) * 0.75);
  }
  return total;
}

/**
 * Apaga as fotos que nenhum exercício referencia mais (sobras de uma gravação
 * interrompida, de um backup substituído...). Nunca toca nas gravadas agora.
 */
export async function coletarLixo(referenciadas: Set<string>): Promise<void> {
  const chaves = await executar<IDBValidKey[]>("readonly", (l) => l.getAllKeys());
  const sobras = chaves.map(String).filter((k) => !referenciadas.has(k) && !recentes.has(k));
  await apagarFotos(sobras);
}

/** Cópia dos dados com cada foto trocada pelo próprio data URI — o formato do backup. */
export async function embutirFotos(dados: Dados): Promise<Dados> {
  const exercicios = await Promise.all(
    dados.exercicios.map(async (e) => {
      if (!e.fotos?.length) return e;
      const lidas = (await Promise.all(e.fotos.map(lerFoto))).filter((f): f is string => !!f);
      return { ...e, fotos: lidas.length ? lidas : undefined };
    })
  );
  return { ...dados, exercicios };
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

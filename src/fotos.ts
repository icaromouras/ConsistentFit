/**
 * Fotos de execução: a foto escolhida é reduzida e recomprimida antes de ser
 * guardada (src/fotos-db.ts). Uma foto de celular tem 2 a 5 MB; guardá-la crua
 * encheria o armazenamento e deixaria o backup gigante.
 *
 * O teto é generoso de propósito: muita foto de execução é uma ilustração ou
 * infográfico com texto miúdo, que fica ilegível a 1000 px. 1600 px no lado
 * maior ainda é leve (algumas centenas de KB) e o texto continua lendo.
 */

/** Teto de fotos por exercício. */
export const MAX_FOTOS = 6;

const LADO_MAX = 1600;
/** Alvo de tamanho do data URI, em caracteres (≈ 3/4 disso em bytes de JPEG). */
const ALVO_CHARS = 450_000;
/** Qualidades tentadas, da melhor para a pior, até caber no alvo. */
const QUALIDADES = [0.85, 0.76, 0.66, 0.55];

/** Formatos aceitos de volta na importação de um backup (svg fica de fora de propósito). */
export const EH_FOTO = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
/** Teto por foto na importação — generoso, só para barrar um registro absurdo. */
export const LIMITE_FOTO_CHARS = 1_000_000;

export class ErroFoto extends Error {}

/** A imagem redesenhada na escala pedida (nunca ampliada); null se o navegador não desenhar. */
function desenhar(img: HTMLImageElement, escala: number): HTMLCanvasElement | null {
  const e = Math.min(1, escala);
  const tela = document.createElement("canvas");
  tela.width = Math.max(1, Math.round(img.naturalWidth * e));
  tela.height = Math.max(1, Math.round(img.naturalHeight * e));
  const ctx = tela.getContext("2d");
  if (!ctx) return null;
  // o JPEG não tem transparência: sem este fundo, uma imagem recortada sairia sobre preto
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, tela.width, tela.height);
  ctx.drawImage(img, 0, 0, tela.width, tela.height);
  return tela;
}

/** Lado menor da miniatura: cobre o maior quadrado em que ela aparece, em tela de alta densidade. */
const LADO_MINI = 264;

/**
 * Versão pequena de uma foto guardada, para as listas. Desenhar a foto inteira
 * num quadrado de 30 px custa uns 7 MB de memória cada — com dezenas de
 * exercícios fotografados, isso pesa num celular.
 */
export async function miniaturaDe(foto: string): Promise<string> {
  const img = new Image();
  img.src = foto;
  await img.decode();
  const mini = desenhar(img, LADO_MINI / Math.min(img.naturalWidth, img.naturalHeight))?.toDataURL("image/jpeg", 0.75);
  return mini?.startsWith("data:image/jpeg") ? mini : foto;
}

/**
 * Lê o arquivo escolhido e devolve um data URI JPEG já reduzido, pronto para
 * guardar. Lança ErroFoto com mensagem pronta para a tela.
 */
export async function prepararFoto(arquivo: File): Promise<string> {
  if (arquivo.type && !arquivo.type.startsWith("image/")) {
    throw new ErroFoto("Isso não é uma imagem.");
  }

  const url = URL.createObjectURL(arquivo);
  try {
    const img = new Image();
    img.src = url;
    try {
      await img.decode();
    } catch {
      // formato que o navegador não abre (HEIC antigo, arquivo corrompido)
      throw new ErroFoto("Não foi possível abrir essa imagem. Tente outra.");
    }

    const lado = Math.max(img.naturalWidth, img.naturalHeight);
    if (!lado) throw new ErroFoto("Essa imagem está vazia.");

    const tela = desenhar(img, LADO_MAX / lado);
    if (!tela) throw new ErroFoto("Este navegador não consegue reduzir a imagem.");

    let saida = "";
    for (const q of QUALIDADES) {
      saida = tela.toDataURL("image/jpeg", q);
      if (saida.length <= ALVO_CHARS) break;
    }
    // navegador sem codificador JPEG devolveria PNG, que é grande demais para isto
    if (!saida.startsWith("data:image/jpeg")) {
      throw new ErroFoto("Este navegador não consegue comprimir a imagem.");
    }
    return saida;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Tamanho aproximado de um data URI, em bytes. */
export const bytesDaFoto = (foto: string) => Math.round((foto.length - foto.indexOf(",") - 1) * 0.75);

/** "0,4 MB" / "860 KB" — para mostrar o quanto as fotos ocupam. */
export function tamanhoLegivel(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
}

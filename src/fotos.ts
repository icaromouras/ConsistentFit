/**
 * Fotos de execução: a foto escolhida é reduzida e recomprimida antes de entrar
 * nos dados, porque tudo vive no localStorage do navegador — alguns megabytes no
 * total — e é rescrito inteiro a cada alteração. Uma foto de celular tem 2 a 5 MB
 * e, em base64, cresce mais um terço: guardada crua, enche o armazenamento na
 * primeira ou segunda tentativa.
 *
 * Foto de execução é referência (o ajuste do banco, a pegada, o fim do movimento),
 * não arquivo: 1000 px no lado maior é mais do que a tela do celular mostra.
 */

/** Teto de fotos por exercício. */
export const MAX_FOTOS = 3;

const LADO_MAX = 1000;
/** Alvo de tamanho do data URI, em caracteres (≈ 3/4 disso em bytes de JPEG). */
const ALVO_CHARS = 130_000;
/** Qualidades tentadas, da melhor para a pior, até caber no alvo. */
const QUALIDADES = [0.72, 0.62, 0.52, 0.44];

/** Formatos aceitos de volta na importação de um backup (svg fica de fora de propósito). */
export const EH_FOTO = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
/** Teto por foto na importação — generoso, só para barrar um registro absurdo. */
export const LIMITE_FOTO_CHARS = 400_000;

export class ErroFoto extends Error {}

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

    const escala = Math.min(1, LADO_MAX / lado);
    const tela = document.createElement("canvas");
    tela.width = Math.max(1, Math.round(img.naturalWidth * escala));
    tela.height = Math.max(1, Math.round(img.naturalHeight * escala));

    const ctx = tela.getContext("2d");
    if (!ctx) throw new ErroFoto("Este navegador não consegue reduzir a imagem.");
    ctx.drawImage(img, 0, 0, tela.width, tela.height);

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

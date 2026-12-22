/**
 * Fotos de execução: a foto escolhida é reduzida e recomprimida antes de ser
 * guardada (src/fotos-db.ts). Uma foto de celular tem 2 a 5 MB; guardá-la crua
 * encheria o armazenamento e deixaria o backup gigante.
 *
 * A medida é a tela onde o app é usado: 1320 px é a largura do maior iPhone.
 * Comparadas nessa tela, 1320 e 1600 px não se distinguem, nem ampliadas no
 * visor, e a menor pesa metade. A 1000 px, o texto miúdo de um infográfico já
 * sofre.
 */

/** Teto de fotos por exercício. */
export const MAX_FOTOS = 6;

const LADO_MAX = 1320;
/** Alvo de tamanho do data URI, em caracteres (≈ 3/4 disso em bytes de JPEG). */
const ALVO_CHARS = 280_000;
/** Qualidades tentadas, da melhor para a pior, até caber no alvo. */
const QUALIDADES = [0.72, 0.62, 0.52];

/** Lado menor da miniatura: cobre o maior quadrado em que ela aparece, em tela de alta densidade. */
const LADO_MINI = 264;

/** Formatos aceitos de volta na importação de um backup (svg fica de fora de propósito). */
export const EH_FOTO = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
/** Teto por foto na importação — generoso, só para barrar um registro absurdo. */
export const LIMITE_FOTO_CHARS = 1_000_000;

export class ErroFoto extends Error {}

const maiorLado = (img: HTMLImageElement) => Math.max(img.naturalWidth, img.naturalHeight);

/**
 * A imagem em JPEG na escala pedida (nunca ampliada), na melhor das qualidades
 * que couber em `alvo` caracteres. null se este navegador não souber fazer isso.
 */
function emJpeg(img: HTMLImageElement, escala: number, qualidades: number[], alvo = Infinity): string | null {
  const e = Math.min(1, escala);
  const tela = document.createElement("canvas");
  tela.width = Math.max(1, Math.round(img.naturalWidth * e));
  tela.height = Math.max(1, Math.round(img.naturalHeight * e));
  const ctx = tela.getContext("2d");
  if (!ctx) return null;
  // o JPEG não tem transparência: sem este fundo, uma imagem recortada sairia sobre preto
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, tela.width, tela.height);
  ctx.imageSmoothingQuality = "high"; // o texto miúdo sobrevive melhor à redução
  ctx.drawImage(img, 0, 0, tela.width, tela.height);

  let saida = "";
  for (const q of qualidades) {
    saida = tela.toDataURL("image/jpeg", q);
    if (saida.length <= alvo) break;
  }
  // o iPhone limita a memória somada dos canvas e demora a recolher os abandonados
  tela.width = tela.height = 0;
  // navegador sem codificador JPEG devolveria PNG, que é grande demais para isto
  return saida.startsWith("data:image/jpeg") ? saida : null;
}

const paraGuardar = (img: HTMLImageElement) => emJpeg(img, LADO_MAX / maiorLado(img), QUALIDADES, ALVO_CHARS);

/**
 * O que falta a uma foto já guardada: a miniatura das listas e, se ela for maior
 * que o necessário (veio de uma versão antiga do app ou de um backup), a versão
 * reduzida. Abrir a foto inteira é a parte cara, por isso as duas saem juntas.
 */
export async function ajustarFoto(foto: string): Promise<{ mini: string; menor: string | null }> {
  const img = new Image();
  img.src = foto;
  await img.decode();
  const mini = emJpeg(img, LADO_MINI / Math.min(img.naturalWidth, img.naturalHeight), [0.75]);
  if (!mini) throw new ErroFoto("Este navegador não consegue reduzir a imagem.");
  const menor = maiorLado(img) > LADO_MAX ? paraGuardar(img) : null;
  return { mini, menor: menor && menor.length < foto.length ? menor : null };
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
    if (!maiorLado(img)) throw new ErroFoto("Essa imagem está vazia.");
    const foto = paraGuardar(img);
    if (!foto) throw new ErroFoto("Este navegador não consegue reduzir a imagem.");
    return foto;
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

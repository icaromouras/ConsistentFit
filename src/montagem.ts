import type { TreinoSalvo } from "./types";
import { ROT_CAT } from "./categorias.ts";
import {
  chaveNome, ehItem, ehLinhaCabecalho, nomesDoTreino, partesDaLinha, partirSubgrupo, semMarcador,
} from "./treino-texto.ts";

/** Operações sobre o texto de um treino em montagem: mudar e tirar linhas, juntar treinos salvos. */

/** Um "-" sozinho: a linha que o usuário esvaziou. */
const itemVazio = (linha: string) => /^\s*[-–•*]\s*$/.test(linha);

const semBuracos = (linhas: string[]) => linhas.join("\n").replace(/\n{3,}/g, "\n\n").trim();

/** Texto pronto para guardar: sem item em branco e sem sobra de linha vazia. */
export const arrumarTexto = (texto: string) => semBuracos(texto.split("\n").filter((l) => !itemVazio(l)));

/** Remonta o texto descartando também os cabeçalhos que ficaram sem nenhum conteúdo embaixo. */
export function limparTexto(linhas: string[]): string {
  const fica = linhas.filter((l, i) => {
    if (itemVazio(l)) return false;
    if (!ehLinhaCabecalho(l)) return true;
    for (let j = i + 1; j < linhas.length; j++) {
      if (!linhas[j].trim() || itemVazio(linhas[j])) continue; // linha em branco não encerra a seção
      if (ehLinhaCabecalho(linhas[j])) break;
      return true;
    }
    return false;
  });
  return semBuracos(fica);
}

export function removerLinha(texto: string, i: number): string {
  const l = texto.split("\n");
  l.splice(i, 1);
  return limparTexto(l);
}

/** Tira o cabeçalho e tudo que está sob ele, até o próximo cabeçalho. */
export function removerSecao(texto: string, i: number): string {
  const l = texto.split("\n");
  let fim = i + 1;
  while (fim < l.length && !ehLinhaCabecalho(l[fim])) fim++;
  l.splice(i, fim - i);
  return limparTexto(l);
}

/** Uma linha da lista sendo editada: `valor` é o que aparece no campo; `prefixo` volta sozinho ao gravar. */
export interface LinhaEmEdicao {
  i: number;
  valor: string;
  /** o marcador e o subgrupo ("- [Glúteo] "): quem edita vê só o exercício e as séries */
  prefixo: string;
  cab: boolean;
}

export function abrirLinha(texto: string, i: number): LinhaEmEdicao {
  const l = texto.split("\n")[i] ?? "";
  const cab = ehLinhaCabecalho(l);
  if (cab || !ehItem(l)) return { i, valor: l.trim(), prefixo: "", cab };
  // "Supino reto — " espera as séries: o espaço depois do travessão evita ter de digitá-lo
  const conteudo = semMarcador(l).replace(/—$/, "— ");
  const { grupo } = partirSubgrupo(partesDaLinha(l).nome);
  return grupo
    ? { i, valor: conteudo.replace(/^\[[^\]]*\]\s*/, ""), prefixo: `- [${grupo}] `, cab }
    : { i, valor: conteudo, prefixo: "- ", cab };
}

/** O que uma linha mostra na lista: sem o marcador, o colchete do subgrupo e o travessão à espera das séries. */
export const textoDaLinha = (linha: string) => abrirLinha(linha, 0).valor.replace(/\s*—\s*$/, "");

/**
 * Grava o valor na linha, sem mexer nas outras — os índices continuam valendo
 * enquanto se digita. Uma linha esvaziada vira um "-" solto, que a limpeza tira.
 */
export function escreverLinha(texto: string, { i, prefixo, cab }: LinhaEmEdicao, valor: string): string {
  const l = texto.split("\n");
  if (!valor.trim()) l[i] = prefixo && "- ";
  else if (cab) l[i] = valor.toUpperCase(); // em minúsculas deixaria de ser título
  else l[i] = (prefixo && valor.startsWith("[") ? "- " : prefixo) + valor;
  return l.join("\n");
}

const corpoDe = (s: TreinoSalvo) => (s.texto || "").trim() || s.nome;

/** Anexa um treino salvo inteiro como mais uma seção do treino sendo montado. */
export function juntarTreino(texto: string, s: TreinoSalvo): string {
  const corpo = corpoDe(s);
  // sem cabeçalho próprio, o bloco entra sob o nome da categoria de origem
  const bloco = corpo.split("\n").some(ehLinhaCabecalho)
    ? corpo
    : `${(ROT_CAT[s.cat] || s.cat).toUpperCase()}\n${corpo}`;
  return texto.trim() ? `${texto.replace(/\n+$/, "")}\n\n${bloco}` : bloco;
}

/** As linhas de um treino que não são exercício nem título ("5 km em ritmo de conversa"). */
const linhasLivres = (texto: string) =>
  texto.split("\n").map((l) => l.trim()).filter((l) => l && !ehItem(l) && !ehLinhaCabecalho(l));

/**
 * O treino salvo já está inteiro no texto? Lido do próprio texto, pelos nomes
 * dos exercícios, como nos botões de exercício: vale também o que foi digitado,
 * e mudar as séries não o "desmarca".
 */
export function temTreino(texto: string, s: TreinoSalvo): boolean {
  const corpo = corpoDe(s);
  const nomes = nomesDoTreino(corpo);
  const [procurados, presentes] = nomes.length > 0
    ? [nomes, new Set(nomesDoTreino(texto))]
    : [linhasLivres(corpo), new Set(linhasLivres(texto))];
  return procurados.length > 0 && procurados.every((n) => presentes.has(n));
}

/**
 * Desfaz `juntarTreino`: tira os exercícios e as linhas livres que vieram daquele
 * treino. Uma ocorrência de cada: o mesmo exercício vindo de outro treino fica.
 */
export function tirarTreino(texto: string, s: TreinoSalvo): string {
  const corpo = corpoDe(s);
  const nomes = nomesDoTreino(corpo);
  const livres = linhasLivres(corpo);
  return limparTexto(
    texto.split("\n").filter((l) => {
      const [falta, chave] = ehItem(l) ? [nomes, chaveNome(partesDaLinha(l).nome)] : [livres, l.trim()];
      const i = falta.indexOf(chave);
      if (i !== -1) falta.splice(i, 1);
      return i === -1;
    })
  );
}

import { createContext, useContext } from "react";
import type { Tipo } from "./types";
import {
  TEMAS,
  acharTema,
  chipEst,
  corLegivel,
  coresEmUso,
  criarEstilos,
  pilulaEst,
  primarioEst,
  tabEst,
  textoSobre,
  type Estilos,
  type InfoTipo,
  type Paleta,
  type Tema,
} from "./temas";

export interface CtxTema {
  tema: Tema;
  /** paleta já com as cores personalizadas aplicadas */
  C: Paleta;
  est: Estilos;
  primario: (ativo?: boolean) => React.CSSProperties;
  tab: (on: boolean) => React.CSSProperties;
  chip: (on: boolean, cor: string) => React.CSSProperties;
  pilula: (on: boolean, cor?: string) => React.CSSProperties;
  tipos: InfoTipo[];
  cor: (t: Tipo) => string;
  /** texto legível sobre um preenchimento com essas cores */
  sobre: (cores: string[]) => React.CSSProperties;
  /** a cor ajustada para ser lida como texto */
  legivel: (cor: string) => string;
}

export function montarCtx(idTema: string | undefined, cores: Partial<Record<Tipo, string>> | undefined): CtxTema {
  const tema = acharTema(idTema as never);
  const usadas = coresEmUso(tema, cores);
  const C: Paleta = { ...tema.p, forca: usadas.f, core: usadas.c, aero: usadas.a };
  const temaResolvido: Tema = { ...tema, p: C };
  return {
    tema: temaResolvido,
    C,
    est: criarEstilos(temaResolvido),
    primario: (ativo = true) => primarioEst(temaResolvido, ativo),
    tab: (on) => tabEst(temaResolvido, on),
    chip: (on, cor) => chipEst(temaResolvido, on, cor),
    pilula: (on, cor = C.ink) => pilulaEst(temaResolvido, on, cor),
    tipos: [
      { id: "f", rot: "Força", cor: usadas.f },
      { id: "c", rot: "Core", cor: usadas.c },
      { id: "a", rot: "Aeróbico", cor: usadas.a },
    ],
    cor: (t) => usadas[t],
    sobre: (cores) => textoSobre(cores, C),
    legivel: (cor) => corLegivel(cor, C),
  };
}

export const TemaCtx = createContext<CtxTema>(montarCtx(TEMAS[0].id, undefined));

export const useTema = () => useContext(TemaCtx);

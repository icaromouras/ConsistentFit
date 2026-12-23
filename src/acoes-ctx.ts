import { createContext, useContext } from "react";
import type { Exercicio } from "./types";

/** O que qualquer tela pode mudar num exercício do catálogo. */
export interface Acoes {
  upEx: (id: string, patch: Partial<Exercicio>) => void;
  /** guarda uma foto de execução; devolve mensagem de erro, ou null se entrou */
  addFoto: (id: string, foto: string) => Promise<string | null>;
  /** anota a carga usada no dia `em`; as anotações dos outros dias ficam no histórico */
  anotarCarga: (id: string, carga: string, em: string) => void;
  apagarCarga: (id: string, em: string | undefined) => void;
}

export const AcoesCtx = createContext<Acoes | null>(null);

export function useAcoes(): Acoes {
  const acoes = useContext(AcoesCtx);
  if (!acoes) throw new Error("useAcoes fora do App");
  return acoes;
}

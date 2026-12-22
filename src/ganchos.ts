import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { hojeIso } from "./dados";

/** A data de hoje, acompanhando a virada do dia com o app aberto ou voltando do segundo plano. */
export function useHoje(): string {
  const [hoje, setHoje] = useState(hojeIso);
  useEffect(() => {
    const conferir = () => setHoje(hojeIso());
    const relogio = setInterval(conferir, 60_000);
    document.addEventListener("visibilitychange", conferir);
    window.addEventListener("pageshow", conferir);
    window.addEventListener("focus", conferir);
    return () => {
      clearInterval(relogio);
      document.removeEventListener("visibilitychange", conferir);
      window.removeEventListener("pageshow", conferir);
      window.removeEventListener("focus", conferir);
    };
  }, []);
  return hoje;
}

/**
 * Chama `fn` quando a tela sai de cena ("fechou": trocou de aba, de dia, de
 * modal) ou quando o app vai para segundo plano ("escondeu"). É a rede que
 * guarda o que foi digitado num campo sem o toque final em "ok": no iPhone,
 * tocar num botão nem sempre tira o foco do campo, então `onBlur` não basta.
 *
 * Os ouvintes são de captura para rodarem antes dos do App, que grava no aparelho.
 */
export function useAoSair(fn: (como: "fechou" | "escondeu") => void) {
  const ref = useRef(fn);
  useLayoutEffect(() => {
    ref.current = fn;
  });
  useEffect(() => {
    const escondeu = () => {
      if (document.visibilityState === "hidden") ref.current("escondeu");
    };
    const saiu = () => ref.current("escondeu");
    document.addEventListener("visibilitychange", escondeu, true);
    window.addEventListener("pagehide", saiu, true);
    return () => {
      document.removeEventListener("visibilitychange", escondeu, true);
      window.removeEventListener("pagehide", saiu, true);
      ref.current("fechou");
    };
  }, []);
}

const PREFIXO_RASCUNHO = "consistentfit-rascunho:";

/**
 * Um treino que ainda não foi salvo. Fica fora dos dados do app — não aparece no
 * calendário nem vai no backup —, mas sobrevive a trocar de dia ou de aba e a
 * fechar o app no meio. `null` = não há rascunho aberto.
 */
export function useRascunho<T extends object>(chave: string, temConteudo: (v: T) => boolean) {
  const [valor, setValor] = useState<T | null>(() => {
    try {
      const lido: unknown = JSON.parse(localStorage.getItem(PREFIXO_RASCUNHO + chave) ?? "null");
      return typeof lido === "object" ? (lido as T | null) : null;
    } catch {
      return null;
    }
  });
  const conteudoRef = useRef(temConteudo);
  const mudar = useCallback((v: T | null) => {
    setValor(v);
    try {
      if (v && conteudoRef.current(v)) localStorage.setItem(PREFIXO_RASCUNHO + chave, JSON.stringify(v));
      else localStorage.removeItem(PREFIXO_RASCUNHO + chave);
    } catch {
      // sem espaço ou sem storage: o rascunho segue valendo só enquanto a tela estiver aberta
    }
  }, [chave]);
  return [valor, mudar] as const;
}

export function esquecerRascunhos() {
  try {
    Object.keys(localStorage).filter((k) => k.startsWith(PREFIXO_RASCUNHO)).forEach((k) => localStorage.removeItem(k));
  } catch {
    // sem storage não há rascunho guardado
  }
}

/**
 * Mantém sob o dedo o botão tocado quando o toque faz crescer o conteúdo acima
 * dele — ao somar exercícios, a caixa do treino ganha linhas e empurraria a
 * lista a cada toque. Alguns navegadores compensam sozinhos; o Safari, não.
 */
export function useFixarSobODedo() {
  const alvo = useRef<{ el: Element; topo: number } | null>(null);
  useLayoutEffect(() => {
    if (!alvo.current) return;
    const { el, topo } = alvo.current;
    alvo.current = null;
    const desvio = el.isConnected ? el.getBoundingClientRect().top - topo : 0;
    if (Math.abs(desvio) > 1) window.scrollBy(0, desvio);
  });
  return useCallback((el: Element) => {
    alvo.current = { el, topo: el.getBoundingClientRect().top };
  }, []);
}

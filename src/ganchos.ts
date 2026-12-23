import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { hojeIso } from "./dados";

/** Rolagem animada, menos para quem pediu ao aparelho para reduzir movimento. */
export const rolagemSuave = (): ScrollBehavior =>
  matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";

/**
 * Ao abrir ou fechar algo no meio da página (o painel do dia, um cartão em
 * edição), leva a rolagem ao que interessa ver. `aberto` diz o que está aberto e
 * `qual` devolve o elemento a mostrar, com a classe .trazer; só age quando
 * `aberto` muda, nunca ao montar a tela.
 *
 * Devolve uma função para o toque que abre: ela segura o cartão no lugar do botão
 * tocado, mesmo que outro cartão se feche acima dele. Com `aoAlto`, o que abre vai
 * para o alto da tela mesmo já cabendo nela: é um painel que ainda vai crescer.
 */
export function useAcompanhar(
  aberto: string | null,
  qual: (aberto: string | null, antes: string | null) => Element | null,
  aoAlto = false,
) {
  const antes = useRef(aberto);
  const tocado = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (aberto === antes.current) return;
    const el = qual(aberto, antes.current);
    if (el && tocado.current !== null) window.scrollBy(0, el.getBoundingClientRect().top - tocado.current);
    antes.current = aberto;
    tocado.current = null;
    if (!el) return;
    const { top, height } = el.getBoundingClientRect();
    el.scrollIntoView({
      // ao fechar, a página já encolheu de uma vez: animar faria dois movimentos
      behavior: aberto ? rolagemSuave() : "auto",
      block: (aberto && aoAlto) || top < 0 || height > window.innerHeight - 90 ? "start" : "nearest",
    });
  });
  return useCallback((botao: Element) => {
    tocado.current = botao.getBoundingClientRect().top;
  }, []);
}

let travas = 0;
let overflowAntes = "";

/** Com uma tela aberta por cima, a de baixo não rola. Telas empilhadas contam juntas. */
export function useTravarRolagem() {
  useEffect(() => {
    if (travas++ === 0) {
      overflowAntes = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }
    return () => {
      if (--travas === 0) document.body.style.overflow = overflowAntes;
    };
  }, []);
}

const SEGURAR_MS = 450;
const TOLERANCIA_PX = 12; // arrastar mais que isso é rolagem, não "segurar"

/** Vai com `segurar`: sem isto, o iPhone seleciona o texto ou abre o menu da imagem. */
export const PARADO: React.CSSProperties = {
  userSelect: "none", WebkitUserSelect: "none", WebkitTouchCallout: "none", touchAction: "pan-y",
};

/**
 * Segurar o dedo num exercício, que em todo o app abre a ficha dele. `segurar(v)`
 * dá as propriedades de cada pedaço que responde ao gesto; `raiz`, as do elemento
 * que envolve todos eles. Ao soltar o dedo vem ainda um clique, que não é um toque
 * novo: enquanto `segurou.current` for verdade, quem o recebe o ignora.
 */
export function useSegurar<T>(aoSegurar: (v: T, el: Element) => void) {
  const relogio = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const inicio = useRef<{ x: number; y: number } | null>(null);
  const segurou = useRef(false);

  const cancelar = () => {
    clearTimeout(relogio.current);
    inicio.current = null;
  };
  useEffect(() => cancelar, []);

  const segurar = (v: T | undefined): React.HTMLAttributes<HTMLElement> => v === undefined ? {} : {
    onPointerDown: (e) => {
      cancelar();
      const el = e.currentTarget;
      inicio.current = { x: e.clientX, y: e.clientY };
      relogio.current = setTimeout(() => {
        segurou.current = true;
        navigator.vibrate?.(15);
        cancelar();
        aoSegurar(v, el);
      }, SEGURAR_MS);
    },
    onPointerMove: (e) => {
      const i = inicio.current;
      if (i && Math.hypot(e.clientX - i.x, e.clientY - i.y) > TOLERANCIA_PX) cancelar();
    },
    onPointerUp: cancelar,
    onPointerLeave: cancelar,
    onPointerCancel: cancelar,
    onContextMenu: (e) => e.preventDefault(),
  };
  const raiz = { onPointerDownCapture: () => { segurou.current = false; } };
  return { segurar, raiz, segurou };
}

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

/**
 * Enquanto `ativa`, pede ao aparelho para não apagar a tela. O sistema desfaz o
 * pedido quando o app sai da frente, e pode recusá-lo sem um toque recente: por
 * isso ele se repete na volta e, se preciso, no próximo toque.
 */
export function useTelaAcesa(ativa: boolean) {
  useEffect(() => {
    if (!ativa || !("wakeLock" in navigator)) return;
    let saiu = false;
    let pedindo = false;
    let trava: WakeLockSentinel | null = null;
    const pedir = async () => {
      if (saiu || pedindo || document.visibilityState !== "visible" || (trava && !trava.released)) return;
      pedindo = true;
      try {
        trava = await navigator.wakeLock.request("screen");
        if (saiu) await trava.release();
      } catch {
        // recusado (bateria fraca, por exemplo): a tela apaga como sempre
      }
      pedindo = false;
    };
    pedir();
    document.addEventListener("visibilitychange", pedir);
    document.addEventListener("click", pedir, true);
    return () => {
      saiu = true;
      document.removeEventListener("visibilitychange", pedir);
      document.removeEventListener("click", pedir, true);
      trava?.release().catch(() => {});
    };
  }, [ativa]);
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
 * Mantém sob o dedo o botão tocado quando o toque muda o tamanho do conteúdo
 * acima dele — ao somar exercícios, a caixa do treino ganha linhas e empurraria a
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

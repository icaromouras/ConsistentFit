import { useEffect, useState } from "react";

/** O momento em que esta versão foi compilada; vem do vite.config.ts. */
declare const __VERSAO__: string;
export const VERSAO = __VERSAO__;

/**
 * Liga o sw.js, que faz o app abrir sem internet, e devolve `true` quando uma
 * versão mais nova que a da tela terminou de ser baixada. Ao abrir, o app já vem
 * na versão nova; o aviso é para quem volta a um app que ficou aberto.
 */
export function useVersaoNova(): boolean {
  const [nova, setNova] = useState(false);

  useEffect(() => {
    if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
    const sw = navigator.serviceWorker;
    let registro: ServiceWorkerRegistration | undefined;

    const perguntar = () => sw.controller?.postMessage("versao");
    // as imagens dos exercícios são baixadas aos poucos, depois que o app já abriu
    const pedirImagens = () => sw.controller?.postMessage("imagens");
    const espera = setTimeout(pedirImagens, 4000);
    const ouvir = (e: MessageEvent) => {
      if (e.data?.versao) setNova(e.data.versao !== VERSAO);
    };
    const procurar = () => {
      if (document.visibilityState === "visible") registro?.update().catch(() => {}); // sem rede, fica para a próxima
    };

    sw.addEventListener("controllerchange", perguntar);
    sw.addEventListener("controllerchange", pedirImagens);
    sw.addEventListener("message", ouvir);
    document.addEventListener("visibilitychange", procurar);
    // sem suporte ou sem permissão, o app funciona como antes: só com internet
    sw.register("./sw.js", { updateViaCache: "none" }).then((r) => { registro = r; }, () => {});

    return () => {
      clearTimeout(espera);
      sw.removeEventListener("controllerchange", perguntar);
      sw.removeEventListener("controllerchange", pedirImagens);
      sw.removeEventListener("message", ouvir);
      document.removeEventListener("visibilitychange", procurar);
    };
  }, []);

  return nova;
}

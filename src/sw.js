/*
 * Guarda o app no aparelho, para ele abrir sem internet. A cada compilação, o
 * vite.config.ts põe no começo deste arquivo três constantes: VERSAO, PAGINA (o
 * index.html) e ARQUIVOS (todo o resto). Os dados do usuário não passam por aqui:
 * ficam no localStorage e no IndexedDB.
 *
 * - A página vem da rede, para uma versão nova aparecer assim que é publicada.
 *   Sem rede, ou com sinal ruim, vale a guardada.
 * - Os outros arquivos têm o conteúdo no nome: o guardado nunca está velho.
 *
 * Para desligar isto um dia, publique um sw.js que só apague os caches e chame
 * self.registration.unregister(). Tirar o arquivo do ar não basta.
 */
const PREFIXO = "consistentfit-";
const CACHE = PREFIXO + VERSAO;
/** quanto se espera por uma das duas fontes, a rede e o que está guardado, antes de tentar a outra */
const ESPERA_MS = 1500;

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // faltando um arquivo, a instalação toda falha, e a versão anterior segue valendo
    await cache.addAll(ARQUIVOS.map((a) => (
      // ícones e manifesto não têm o conteúdo no nome: precisam vir do servidor
      new Request(a, { cache: a.startsWith("assets/") ? "default" : "reload" })
    )));
    await cache.put("./", new Response(PAGINA, { headers: { "content-type": "text/html; charset=utf-8" } }));
    // o app carrega inteiro ao abrir: o que está na tela não precisa mais dos arquivos antigos
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    // o endereço é dividido com outros sites do mesmo dono: só mexe no que é deste app
    const velhos = (await caches.keys()).filter((n) => n.startsWith(PREFIXO) && n !== CACHE);
    await Promise.all(velhos.map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

/* O iPhone às vezes derruba o armazenamento de um app que ficou em segundo plano: a
   cópia guardada pode falhar ou nunca responder. Por isso ela e a rede são sempre
   duas tentativas independentes, e basta uma dar certo para o app abrir. */
const guardado = (pedido) => caches.open(CACHE).then((c) => c.match(pedido, { ignoreVary: true })).catch(() => undefined);
const espera = () => new Promise((ok) => setTimeout(ok, ESPERA_MS));

async function arquivo(pedido) {
  const copia = guardado(pedido);
  return (await Promise.race([copia, espera()])) ?? fetch(pedido).catch(async (erro) => (await copia) ?? Promise.reject(erro));
}

async function pagina(pedido) {
  const copia = guardado("./");
  // "no-cache" pergunta ao servidor se mudou, em vez de confiar nos 10 minutos do GitHub Pages
  const daRede = fetch(pedido.url, { cache: "no-cache" })
    .then(async (r) => (r.ok && !r.redirected ? r : (await copia) ?? fetch(pedido)));
  const cansou = espera().then(async () => (await copia) ?? daRede);
  return Promise.race([daRede, cansou]).catch(async () => (await copia) ?? fetch(pedido));
}

self.addEventListener("fetch", (e) => {
  const pedido = e.request;
  if (pedido.method !== "GET" || !pedido.url.startsWith(self.registration.scope)) return;
  e.respondWith(pedido.mode === "navigate" ? pagina(pedido) : arquivo(pedido));
});

// a tela pergunta qual versão está guardada, para saber se é mais nova que a dela
self.addEventListener("message", (e) => {
  if (e.data === "versao") e.source.postMessage({ versao: VERSAO });
});

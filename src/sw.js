/*
 * Guarda o app no aparelho, para ele abrir sem internet. A cada compilação, o
 * vite.config.ts põe no começo deste arquivo as constantes: VERSAO, PAGINA (o
 * index.html), IMAGENS (as dos exercícios, com um resumo do conteúdo de cada uma),
 * VERSAO_IMAGENS e ARQUIVOS (todo o resto). Os dados do usuário não passam por aqui:
 * ficam no localStorage e no IndexedDB.
 *
 * - A página vem da rede, para uma versão nova aparecer assim que é publicada.
 *   Sem rede, ou com sinal ruim, vale a guardada.
 * - Os outros arquivos têm o conteúdo no nome: o guardado nunca está velho.
 * - As imagens dos exercícios são muitas: ficam num depósito à parte, que só é
 *   refeito quando alguma delas muda, e chegam depois, sem atrasar a abertura.
 *   As que continuam iguais passam do depósito antigo para o novo, sem baixar.
 *
 * Para desligar isto um dia, publique um sw.js que só apague os caches e chame
 * self.registration.unregister(). Tirar o arquivo do ar não basta.
 */
const PREFIXO = "consistentfit-";
const CACHE = PREFIXO + VERSAO;
const DEPOSITO = `${PREFIXO}imagens-`;
const CACHE_IMAGENS = DEPOSITO + VERSAO_IMAGENS;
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
    // o endereço é dividido com outros sites do mesmo dono: só mexe no que é deste app.
    // as imagens de antes ficam até baixarImagens: apagar tantas aqui atrasaria a abertura
    const velhos = (await caches.keys()).filter((n) => n.startsWith(PREFIXO) && !n.startsWith(DEPOSITO) && n !== CACHE);
    await Promise.all(velhos.map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

/* O iPhone às vezes derruba o armazenamento de um app que ficou em segundo plano: a
   cópia guardada pode falhar ou nunca responder. Por isso ela e a rede são sempre
   duas tentativas independentes, e basta uma dar certo para o app abrir. */
const guardado = (pedido, onde = CACHE) => caches.open(onde).then((c) => c.match(pedido, { ignoreVary: true })).catch(() => undefined);
const espera = () => new Promise((ok) => setTimeout(ok, ESPERA_MS));

async function arquivo(pedido) {
  const copia = guardado(pedido);
  return (await Promise.race([copia, espera()])) ?? fetch(pedido).catch(async (erro) => (await copia) ?? Promise.reject(erro));
}

const ehImagem = (url) => url.startsWith(`${self.registration.scope}exercicios/`);

/** os depósitos de imagens de versões anteriores */
const deAntes = async () => (await caches.keys()).filter((n) => n.startsWith(DEPOSITO) && n !== CACHE_IMAGENS);

const resumo = async (corpo) => {
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", corpo));
  return [...bytes.slice(0, 5)].map((b) => b.toString(16).padStart(2, "0")).join("");
};

/** A imagem que uma versão anterior guardou, se ela não mudou: passa para o depósito de agora. */
async function aproveitar(url) {
  const certo = IMAGENS[url.slice(self.registration.scope.length)];
  for (const nome of await deAntes()) {
    const r = await guardado(url, nome);
    if (!r || (await resumo(await r.clone().arrayBuffer())) !== certo) continue;
    await caches.open(CACHE_IMAGENS).then((c) => c.put(url, r.clone())).catch(() => {});
    return r;
  }
}

/** A que uma versão anterior guardou, mesmo que tenha mudado: sem internet, é melhor que nenhuma. */
async function aDeAntes(url) {
  for (const nome of await deAntes()) {
    const r = await guardado(url, nome);
    if (r) return r;
  }
}

async function imagem(pedido) {
  const copia = guardado(pedido, CACHE_IMAGENS).then((r) => r ?? aproveitar(pedido.url)).catch(() => undefined);
  const pronta = await Promise.race([copia, espera()]);
  if (pronta) return pronta;
  // o nome não muda quando a imagem muda: "no-cache" confere com o servidor
  return fetch(pedido.url, { cache: "no-cache" })
    .catch(async (erro) => (await copia) ?? (await aDeAntes(pedido.url)) ?? Promise.reject(erro));
}

/** Guarda as imagens que ainda faltam, poucas de cada vez. Interrompido, continua na próxima abertura. */
let baixando = null;
async function baixarImagens() {
  const cache = await caches.open(CACHE_IMAGENS);
  const faltam = async () => {
    const tem = new Set((await cache.keys()).map((p) => p.url));
    return Object.keys(IMAGENS).map((a) => new URL(a, self.registration.scope).href).filter((u) => !tem.has(u));
  };
  const cadaUma = async (fazer) => {
    const fila = await faltam();
    await Promise.all(Array.from({ length: 4 }, async () => {
      for (let u = fila.shift(); u; u = fila.shift()) await fazer(u);
    }));
  };
  const antigos = await deAntes();
  if (antigos.length) await cadaUma(aproveitar);
  await cadaUma(async (u) => {
    const r = await fetch(u, { cache: "no-cache" });
    if (r.ok) await cache.put(u, r);
  });
  // só com todas no lugar os depósitos de antes podem sair
  if (!(await faltam()).length) await Promise.all(antigos.map((n) => caches.delete(n)));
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
  e.respondWith(pedido.mode === "navigate" ? pagina(pedido) : ehImagem(pedido.url) ? imagem(pedido) : arquivo(pedido));
});

// a tela pergunta qual versão está guardada, para saber se é mais nova que a dela,
// e avisa quando é boa hora de baixar as imagens
self.addEventListener("message", (e) => {
  if (e.data === "versao") e.source.postMessage({ versao: VERSAO });
  if (e.data === "imagens") {
    // sem rede ou sem espaço, fica para a próxima
    baixando ??= baixarImagens().catch(() => {}).finally(() => { baixando = null; });
    e.waitUntil(baixando);
  }
});

// node fotografar.mjs [ids separados por vírgula] [quadros]  ->  saida/<id>-1.png, -2.png e -m.png
// quadros: 1 (início), 2 (fim) e m (o fim sem etiquetas, para a miniatura); sem dizer, os três
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { chromium } from "playwright";

const raiz = import.meta.dirname;
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".woff2": "font/woff2" };
const servidor = http.createServer((req, res) => {
  const f = path.join(raiz, decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (!f.startsWith(raiz + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) return res.writeHead(404).end();
  res.writeHead(200, { "content-type": TIPOS[path.extname(f)] ?? "application/octet-stream" }).end(fs.readFileSync(f));
});
await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));

const cenas = fs.readdirSync(raiz).filter((f) => /^ex-.*\.js$/.test(f)).join(",");
// CHROMIUM: caminho de um navegador já instalado, se não for o do Playwright
const navegador = await chromium.launch({ executablePath: process.env.CHROMIUM });
const pagina = await navegador.newPage({ viewport: { width: 900, height: 1260 } });
pagina.on("pageerror", (e) => console.error("erro na cena:", e.message));
await pagina.goto(`http://127.0.0.1:${servidor.address().port}/index.html?f=${cenas}`);
await pagina.waitForFunction(() => window.pronto, null, { timeout: 60_000 });

fs.mkdirSync(path.join(raiz, "saida"), { recursive: true });
const ids = process.argv[2]?.split(",") ?? await pagina.evaluate(() => window.ids);
const quadros = process.argv[3]?.split(",") ?? ["1", "2", "m"];
for (const id of ids) {
  for (const q of quadros) {
    const { w, h } = await pagina.evaluate(([i, q]) => window.quadro(i, q === "1" ? 0 : 1, q === "m"), [id, q]);
    await pagina.screenshot({ path: path.join(raiz, "saida", `${id}-${q}.png`), clip: { x: 0, y: 0, width: w, height: h } });
  }
  console.log(id);
}
await navegador.close();
servidor.close();

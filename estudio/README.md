# Estúdio das imagens

Gera as imagens dos exercícios que vêm com o app: um boneco 3D em cada posição, com os aparelhos, a seta do movimento e os ângulos. Não faz parte do app publicado.

| Arquivo | O quê |
|---|---|
| `lista.txt` | nome, subgrupo, outros nomes e texto de cada exercício |
| `ex-*.js` | a cena de cada exercício: posição de início e de fim, aparelho e câmera |
| `kit.js`, `aparelhos.js`, `boneco.js`, `musculos.js`, `cena.js` | poses prontas, polias, bancos e smith, articulações, destaque do músculo, luz e roupa |
| `modelo.json`, `tex/` | o corpo e as texturas, de dados em domínio público (CC0), e a fonte Archivo (licença OFL) |

```bash
npm install && npx playwright install chromium
node fotografar.mjs                  # todos; ou só alguns: node fotografar.mjs face-pull,rosca-spider
python3 gerar.py                     # precisa de Pillow e numpy
```

`gerar.py` lê `lista.txt` e `saida/` e escreve `public/exercicios/` e `src/biblioteca-itens.ts` (não edite esse arquivo à mão). Quem não estiver em `saida/` fica com as imagens que já tem. **Nunca mude o id de um exercício**: é por ele que o app sabe o que já entregou.

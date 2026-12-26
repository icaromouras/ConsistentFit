# Estúdio das imagens

Gera as imagens dos exercícios que vêm com o app: um boneco 3D em cada posição, com os aparelhos, a seta do movimento e os ângulos. Não faz parte do app publicado.

| Arquivo | O quê |
|---|---|
| `lista.txt` | nome, subgrupo, outros nomes e texto de cada exercício |
| `ex-*.js` | a cena de cada exercício: posição de início e de fim, aparelho e câmera |
| `kit.js`, `aparelhos.js`, `boneco.js`, `musculos.js`, `cena.js` | poses prontas, aparelhos (polias, bancos, smith, TRX, BOSU…), articulações, destaque do músculo, luz e roupa |
| `modelo.json`, `tex/` | o corpo e as texturas, de dados em domínio público (CC0), e a fonte Archivo (licença OFL) |

```bash
npm install && npx playwright install chromium
node fotografar.mjs                  # todos; ou só alguns: node fotografar.mjs face-pull,rosca-spider
node fotografar.mjs face-pull m      # só a foto da miniatura (1 = início, 2 = fim, m = fim sem etiquetas)
python3 gerar.py                     # precisa de Pillow e numpy
```

Para conferir uma pose sem depender do olho, `contato()`, no console da página, dá a altura do ponto mais baixo de cada parte do corpo; `contato({x:[a,b], z:[c,d]})` mede só nessa área, como em cima de um banco. Numa cena, `topo` abre espaço em cima para a etiqueta, `luz` muda o lado de onde vem o sol e `so` destaca o músculo de um lado só, nos exercícios de uma perna ou de um braço.

`gerar.py` lê `lista.txt` e `saida/` e escreve `public/exercicios/` e `src/biblioteca-itens.ts` (não edite esse arquivo à mão). A foto que não estiver em `saida/` fica como já estava no app. **Nunca mude o id de um exercício**: é por ele que o app sabe o que já entregou.

"""lista.txt + saida/*.png  ->  public/exercicios/*.webp e src/biblioteca-itens.ts"""
import json
from pathlib import Path

import numpy as np
from PIL import Image

AQUI = Path(__file__).resolve().parent
IMAGENS = AQUI.parent / "public" / "exercicios"
ITENS_TS = AQUI.parent / "src" / "biblioteca-itens.ts"
MINI = 168  # 52 px na lista, com folga para telas de 3x
DEITADA = 1.4  # daí para cima, a imagem é larga porque a pessoa está deitada ou em quatro apoios


def miniatura(im):
    """Quadrado em volta da pessoa, achada pela cor da pele."""
    a = np.asarray(im).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    pele = (r > 120) & (r - b > 35) & (r - b < 110) & (g - b > 8) & (r - g > 18) & (r - g < 75) & (b > 60)
    y, x = np.nonzero(pele)
    x0, x1 = np.percentile(x, [0.5, 99.5])
    y0, y1 = np.percentile(y, [0.5, 99.5])
    if im.width / im.height > DEITADA:
        # cabe o corpo todo, com folga para os pés, que não são da cor da pele; em cima e embaixo sobra fundo
        lado = min(max((x1 - x0) * 1.42, im.height), im.width)
        topo = (im.height - lado) / 2
    else:
        lado = min(max(x1 - x0, y1 - y0) * 1.16, *im.size)
        topo = min(max((y0 + y1 - lado) / 2, 0), im.height - lado)
    esq = min(max((x0 + x1 - lado) / 2, 0), im.width - lado)
    esq, topo, lado = round(esq), round(topo), round(lado)
    quadro = Image.new("RGB", (lado, lado), tuple(int(v) for v in np.median(a[0], axis=0)))
    quadro.paste(im, (-esq, -topo))
    return quadro.resize((MINI, MINI), Image.LANCZOS)


def ler_lista():
    itens, area, sub = [], None, None
    for linha in (AQUI / "lista.txt").read_text().splitlines():
        linha = linha.strip()
        if not linha or linha.startswith("#"):
            continue
        if linha.startswith("@"):
            area, sub = linha[1:].split("|")
            continue
        id_, nome, outros, obs = linha.split("|")
        itens.append(dict(id=id_, area=area, sub=sub, nome=nome, obs=obs,
                          outros=[o.strip() for o in outros.split(";") if o.strip()]))
    return itens


CABECALHO = """import type { AreaEx } from "./types";

/**
 * Os exercícios que vêm com o app: nome, subgrupo, outros nomes pelos quais são
 * conhecidos e como executar. As imagens (início, fim e miniatura) ficam em
 * public/exercicios, com o id no nome do arquivo. O id nunca muda: é por ele que
 * o app sabe o que já entregou ao catálogo de cada um (ver src/biblioteca.ts).
 *
 * Gerado por estudio/gerar.py a partir de estudio/lista.txt; não edite aqui.
 */
export interface ItemBiblioteca {
  id: string;
  area: AreaEx;
  /** subgrupo sugerido; vazio nas áreas que não se dividem */
  sub: string;
  nome: string;
  /** outros nomes do mesmo exercício, para não repetir o que a pessoa já cadastrou */
  outros: string[];
  obs: string;
  /** largura ÷ altura das imagens, para a tela reservar o espaço delas */
  prop: number;
}

export const ITENS: ItemBiblioteca[] = [
"""


def main():
    itens = ler_lista()
    assert len({i["id"] for i in itens}) == len(itens), "id repetido"
    IMAGENS.mkdir(parents=True, exist_ok=True)
    ts = CABECALHO
    for i in itens:
        for q in "12m":
            nova = AQUI / "saida" / f"{i['id']}-{q}.png"
            if nova.exists():
                im = Image.open(nova).convert("RGB")
                if q == "m":
                    miniatura(im).save(IMAGENS / f"{i['id']}-m.webp", quality=76, method=6)
                else:
                    im.save(IMAGENS / f"{i['id']}-{q}.webp", quality=80, method=6)
        with Image.open(IMAGENS / f"{i['id']}-1.webp") as im:
            prop = round(im.width / im.height, 3)
        j = {k: json.dumps(v, ensure_ascii=False) for k, v in i.items()}
        ts += (f"  {{\n    id: {j['id']}, area: {j['area']}, sub: {j['sub']}, prop: {prop},\n    nome: {j['nome']},\n"
               f"    outros: {j['outros']},\n    obs: {j['obs']},\n  }},\n")
    ITENS_TS.write_text(ts + "];\n")
    print(len(itens), "exercícios,", sum(f.stat().st_size for f in IMAGENS.iterdir()) // 1024, "KB de imagens")


if __name__ == "__main__":
    main()

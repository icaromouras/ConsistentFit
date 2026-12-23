import { useRef, useState } from "react";
import type { Exercicio } from "../types";
import { diaMes, plural } from "../temas";
import { useTema } from "../tema-ctx";
import { useAcoes } from "../acoes-ctx";
import { tipoDaArea } from "../areas";
import { anotacoesDe, marcasDoEixo, mudanca, serieDe } from "../carga";
import { hojeIso, parseIso } from "../dados";
import Icone from "../Icone";

/**
 * Distância mínima entre as bolinhas, em % da largura. Com poucas anotações, o bastante
 * para não se encostarem; com muitas, o bastante para não esconderem a linha.
 */
const folgaPara = (anotacoes: number) => (anotacoes > 12 ? 8 : 4);

/** "15/nov", ou "15/nov/25" se for de outro ano. */
const dataCurta = (em: string) =>
  em.slice(0, 4) === hojeIso().slice(0, 4) ? diaMes(em) : `${diaMes(em)}/${em.slice(2, 4)}`;

/**
 * A evolução da carga de um exercício: o gráfico e, ao abrir, a lista das
 * anotações, onde se apaga uma errada. Tocar ou arrastar o dedo no gráfico mostra
 * em cima dele o que foi anotado no dia mais próximo.
 */
export default function HistoricoCarga({ ex }: { ex: Exercicio }) {
  const { C, est, cor, legivel } = useTema();
  const { apagarCarga } = useAcoes();
  const [tocado, setTocado] = useState<string | null>(null); // o dia escolhido no gráfico
  const [listaAberta, setListaAberta] = useState(false);
  const quadroRef = useRef<HTMLDivElement>(null);

  const anotacoes = anotacoesDe(ex);
  if (anotacoes.length === 0) return null;

  const titulo = <h4 style={{ ...est.titulo, fontSize: 16, marginBottom: 4 }}>Histórico de carga</h4>;
  if (anotacoes.length === 1) {
    return (
      <div>
        {titulo}
        <p style={est.dica}>Só uma anotação até agora. O gráfico aparece quando você anotar o peso em outro dia.</p>
      </div>
    );
  }

  const { medida, pontos } = serieDe(anotacoes);
  const fora = anotacoes.length - pontos.length;

  const grafico = () => {
    const [primeiro, ultimo] = [pontos[0], pontos[pontos.length - 1]];
    const mostrado = pontos.find((p) => p.em === tocado) ?? ultimo;
    const mudou = mudanca(pontos, medida);

    const [inicio, fim] = [primeiro, ultimo].map((p) => parseIso(p.em).getTime());
    const marcas = marcasDoEixo(pontos.map((p) => p.n));
    const [piso, teto] = [marcas[0], marcas[marcas.length - 1]];
    const x = (em: string) => ((parseIso(em).getTime() - inicio) / (fim - inicio)) * 100;
    const y = (n: number) => ((teto - n) / (teto - piso)) * 100;

    // com muitas anotações, só algumas ganham bolinha; a linha passa por todas
    const folga = folgaPara(pontos.length);
    const comBolinha = new Set([ultimo.em]);
    let anterior = -Infinity;
    for (const p of pontos) {
      if (x(p.em) - anterior < folga || (p !== ultimo && 100 - x(p.em) < folga)) continue;
      comBolinha.add(p.em);
      anterior = x(p.em);
    }

    const escolher = (e: React.PointerEvent) => {
      const { left, width } = quadroRef.current!.getBoundingClientRect();
      const dedo = ((e.clientX - left) / width) * 100;
      setTocado(pontos.reduce((m, p) => (Math.abs(x(p.em) - dedo) < Math.abs(x(m.em) - dedo) ? p : m)).em);
    };

    const tipo = tipoDaArea(ex.area);
    const traco = tipo ? legivel(cor(tipo)) : C.ink;
    const rotulo: React.CSSProperties = { ...est.num, fontSize: 12, fontWeight: 400, lineHeight: 1.2, color: C.soft };

    return (
      <>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", justifyContent: "space-between", gap: "0 14px" }}>
          <p style={{ margin: 0, fontSize: 16, lineHeight: 1.45, overflowWrap: "anywhere" }}>
            <span style={est.num}>{mostrado.carga}</span> <span style={{ color: C.soft }}>em {dataCurta(mostrado.em)}</span>
          </p>
          <p style={est.dica}>{mudou || "Sem mudança"} desde {dataCurta(primeiro.em)}</p>
        </div>

        <div
          role="img"
          aria-label={`Gráfico da carga: de ${primeiro.carga}, em ${dataCurta(primeiro.em)}, a ${ultimo.carga}, em ${dataCurta(ultimo.em)}`}
          onPointerDown={escolher}
          onPointerMove={escolher}
          style={{ padding: "14px 10px 0 44px", touchAction: "pan-y", userSelect: "none", WebkitUserSelect: "none" }}
        >
          <div ref={quadroRef} style={{ position: "relative", height: 128 }}>
            {marcas.map((m) => (
              <div key={m} style={{ position: "absolute", left: 0, right: 0, top: `${y(m)}%`, borderTop: `1px solid ${C.line}` }}>
                <span style={{ ...rotulo, position: "absolute", right: "100%", top: -8, marginRight: 8, whiteSpace: "nowrap" }}>
                  {m.toLocaleString("pt-BR")}
                </span>
              </div>
            ))}
            {tocado && (
              <div style={{ position: "absolute", top: 0, bottom: 0, left: `${x(mostrado.em)}%`, borderLeft: `1px solid ${C.soft}` }} />
            )}
            <svg
              aria-hidden
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible" }}
            >
              <polyline
                points={pontos.map((p) => `${x(p.em)},${y(p.n)}`).join(" ")}
                fill="none" stroke={traco} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            {pontos.filter((p) => comBolinha.has(p.em) || p === mostrado).map((p) => {
              const lado = p === mostrado ? 14 : 9;
              return (
                <i
                  key={p.em}
                  style={{
                    position: "absolute", left: `calc(${x(p.em)}% - ${lado / 2}px)`, top: `calc(${y(p.n)}% - ${lado / 2}px)`,
                    width: lado, height: lado, borderRadius: lado, background: traco, boxShadow: `0 0 0 2px ${C.panel}`,
                  }}
                />
              );
            })}
          </div>
          <div style={{ ...rotulo, display: "flex", justifyContent: "space-between", margin: "10px -10px 0 0" }}>
            <span>{dataCurta(primeiro.em)}</span>
            <span>{dataCurta(ultimo.em)}</span>
          </div>
        </div>
      </>
    );
  };

  return (
    <div>
      {titulo}
      {pontos.length > 1 ? grafico() : (
        <p style={est.dica}>As anotações estão em medidas diferentes, por isso ainda não dá para desenhar o gráfico.</p>
      )}
      {pontos.length > 1 && fora > 0 && (
        <p style={{ ...est.dica, marginTop: 8 }}>
          {plural(fora, "anotação em outra medida ficou", "anotações em outra medida ficaram")} só na lista.
        </p>
      )}

      <button
        aria-expanded={listaAberta}
        onClick={() => setListaAberta((a) => !a)}
        style={{ ...est.ghost, width: "100%", marginTop: 12, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}
      >
        {listaAberta ? "Esconder as anotações" : `Ver as ${anotacoes.length} anotações`}
        <Icone nome="baixo" tam={18} style={{ transform: listaAberta ? "rotate(180deg)" : undefined }} />
      </button>
      {listaAberta && (
        <ul style={{ listStyle: "none", margin: "6px 0 0", padding: 0 }}>
          {anotacoes.toReversed().map((a) => (
            <li key={a.em} style={{ display: "flex", alignItems: "center", gap: 12, borderBottom: `1px solid ${C.line}` }}>
              <span style={{ ...est.dica, flexShrink: 0, minWidth: 62 }}>{dataCurta(a.em)}</span>
              <span style={{ ...est.num, flex: 1, minWidth: 0, fontSize: 15, lineHeight: 1.4, padding: "6px 0", overflowWrap: "anywhere" }}>{a.carga}</span>
              <button
                aria-label={`Apagar a anotação de ${dataCurta(a.em)}: ${a.carga}`}
                onClick={() => { if (confirm(`Apagar a anotação de ${dataCurta(a.em)} (${a.carga.trim()})?`)) apagarCarga(ex.id, a.em); }}
                style={{ flexShrink: 0, width: 44, height: 44, padding: 0, border: "none", background: "transparent", color: C.soft, display: "grid", placeItems: "center" }}
              >
                <Icone nome="x" tam={19} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

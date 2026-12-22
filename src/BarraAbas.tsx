import { useLayoutEffect, useRef } from "react";
import Icone from "./Icone";
import { FONTE } from "./temas";
import { useTema } from "./tema-ctx";

export type Aba = "mes" | "ano" | "treinos" | "tema" | "dados";

const ABAS: [Aba, string][] = [["mes", "Mês"], ["ano", "Ano"], ["treinos", "Treinos"], ["tema", "Tema"], ["dados", "Dados"]];

interface Props {
  atual: Aba;
  aoTocar: (a: Aba) => void;
  /** aviso que precisa ficar à vista em qualquer aba e em qualquer ponto da rolagem */
  aviso?: React.ReactNode;
}

/** As cinco seções do app, sempre ao alcance do polegar. A altura das abas é a --barra do index.css. */
export default function BarraAbas({ atual, aoTocar, aviso }: Props) {
  const { C, tema } = useTema();
  // o aviso cobre um pedaço a mais da tela: o index.css usa a altura dele para que
  // os botões de concluir e o fim da página fiquem acima, e não atrás
  const avisoRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = avisoRef.current!;
    const olheiro = new ResizeObserver(() => {
      document.documentElement.style.setProperty("--aviso", `${el.offsetHeight}px`);
    });
    olheiro.observe(el);
    return () => olheiro.disconnect();
  }, []);
  return (
    <div
      className="barra"
      style={{
        position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 40,
        background: C.panel, borderTop: `1px solid ${C.line}`, fontFamily: FONTE.sans,
      }}
    >
      <div ref={avisoRef}>{aviso}</div>
      <nav
        aria-label="Seções do app"
        style={{
          display: "flex", height: "calc(var(--barra) - 1px)", maxWidth: 620, margin: "0 auto",
          // o traço de início do iPhone fica dentro da área segura; sobra um respiro acima dele
          padding: "0 max(4px, env(safe-area-inset-right)) max(0px, env(safe-area-inset-bottom) - 8px) max(4px, env(safe-area-inset-left))",
        }}
      >
        {ABAS.map(([id, rot]) => {
          const on = id === atual;
          return (
            <button
              key={id}
              className="tab"
              aria-current={on ? "page" : undefined}
              onClick={() => aoTocar(id)}
              style={{
                flex: 1, minWidth: 0, padding: 0, border: "none", background: "transparent",
                display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 3,
                color: on ? C.ink : C.soft, fontSize: 12, lineHeight: 1.2, fontWeight: on ? 700 : 500,
              }}
            >
              <span
                style={{
                  display: "grid", placeItems: "center", width: 54, height: 30, borderRadius: Math.min(15, tema.raioP + 4),
                  background: on ? C.ink : "transparent", color: on ? C.onDark : "inherit",
                }}
              >
                <Icone nome={id} />
              </span>
              {rot}
            </button>
          );
        })}
      </nav>
    </div>
  );
}

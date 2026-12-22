import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useTema } from "../tema-ctx";
import Icone from "../Icone";
import FotoImg from "./FotoImg";

/** Quanto a foto cresce ao tocar nela: o bastante para ler o texto miúdo de uma ilustração. */
const AMPLIACAO = 2.5;

/**
 * Visor em tela cheia de uma foto. Fica acima de tudo, inclusive do modal de
 * treino. Tocar na foto amplia aquele ponto (e arrasta-se para ver o resto);
 * tocar de novo volta. Fora dela, ou em "Fechar", fecha.
 */
export default function Visor({
  fotos, inicial, nome, legendas, aoFechar,
}: {
  fotos: string[];
  inicial: number;
  nome: string;
  /** o que cada foto mostra; sem isto, elas são contadas ("Foto 1 de 3") */
  legendas?: string[];
  aoFechar: () => void;
}) {
  const { est, tema } = useTema();
  const [i, setI] = useState(inicial);
  const atual = Math.min(i, fotos.length - 1);
  const caixaRef = useRef<HTMLDivElement>(null);
  /** largura da foto ampliada e o ponto tocado (0 a 1), que fica no meio da tela */
  const [zoom, setZoom] = useState<{ largura: number; x: number; y: number } | null>(null);

  const ir = (passo: number) => {
    setZoom(null);
    setI(Math.max(0, Math.min(fotos.length - 1, atual + passo)));
  };

  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        // captura: o modal de treino também escuta Escape no document e, sem
        // isto, fecharia a ficha de execução por baixo do visor
        e.stopPropagation();
        aoFechar();
      }
      if (e.key === "ArrowRight") ir(1);
      if (e.key === "ArrowLeft") ir(-1);
    };
    document.addEventListener("keydown", aoTeclar, true);
    return () => document.removeEventListener("keydown", aoTeclar, true);
  });

  useLayoutEffect(() => {
    const c = caixaRef.current;
    if (c && zoom) c.scrollTo(zoom.x * c.scrollWidth - c.clientWidth / 2, zoom.y * c.scrollHeight - c.clientHeight / 2);
  }, [zoom]);

  const tocarNaFoto = (e: React.MouseEvent) => {
    if (!(e.target instanceof HTMLImageElement)) return;
    e.stopPropagation();
    if (zoom) return setZoom(null);
    const r = e.target.getBoundingClientRect();
    setZoom({ largura: r.width * AMPLIACAO, x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height });
  };

  const sobreFoto: React.CSSProperties = { color: "#fff", border: "1px solid rgba(255,255,255,0.5)", background: "none" };
  const seta = (icone: "esquerda" | "direita", passo: number, ligado: boolean) => (
    <button
      onClick={(e) => { e.stopPropagation(); ir(passo); }}
      aria-label={passo < 0 ? "Foto anterior" : "Próxima foto"}
      style={{ ...est.nav, ...sobreFoto, width: 48, height: 48, borderRadius: 24, opacity: ligado ? 1 : 0.35 }}
      disabled={!ligado}
    >
      <Icone nome={icone} />
    </button>
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Foto de ${nome}`}
      onClick={aoFechar}
      style={{ position: "fixed", inset: 0, zIndex: 80, background: "#000", color: "#fff", display: "flex", flexDirection: "column" }}
    >
      <div
        ref={caixaRef}
        onClick={tocarNaFoto}
        style={{
          position: "relative", flex: 1, minHeight: 0, marginTop: "env(safe-area-inset-top)",
          overflow: "auto", overscrollBehavior: "contain", display: "grid",
        }}
      >
        <FotoImg
          foto={fotos[atual]}
          alt={`Execução de ${nome}${legendas ? `: ${legendas[atual]}` : ""}`}
          style={zoom
            ? { width: zoom.largura, height: "auto", margin: "auto", cursor: "zoom-out" }
            // sem o fundo claro que as miniaturas têm enquanto carregam: aqui ele piscaria na tela preta
            : { position: "absolute", inset: 0, margin: "auto", maxWidth: "100%", maxHeight: "100%", cursor: "zoom-in", background: "none", color: "#fff" }}
        />
      </div>
      <div style={{ flexShrink: 0, padding: "10px 16px max(16px, env(safe-area-inset-bottom))", textAlign: "center" }}>
        <p style={{ ...est.dica, color: "rgba(255,255,255,0.8)", marginBottom: 10 }}>
          {legendas ? `${legendas[atual]}. ` : fotos.length > 1 && `Foto ${atual + 1} de ${fotos.length}. `}
          {zoom ? "Arraste para ver o resto; toque para voltar." : "Toque na foto para ampliar."}
        </p>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 14 }}>
          {fotos.length > 1 && seta("esquerda", -1, atual > 0)}
          <button onClick={aoFechar} style={{ ...est.ghost, ...sobreFoto, minHeight: 48, padding: "8px 28px", borderRadius: tema.raioP }}>
            Fechar
          </button>
          {fotos.length > 1 && seta("direita", 1, atual < fotos.length - 1)}
        </div>
      </div>
    </div>
  );
}

import { useEffect, useRef, useState } from "react";
import type { Exercicio } from "../types";
import { FONTE } from "../temas";
import { useTema } from "../tema-ctx";
import { MAX_FOTOS, prepararFoto, ErroFoto } from "../fotos";
import { apagarFotos } from "../fotos-db";
import { partirSubgrupo } from "../treino-texto";
import FotoImg from "./FotoImg";

interface Props {
  ex: Exercicio;
  /** grava a foto já reduzida; devolve mensagem de erro, ou null se entrou */
  addFoto: (id: string, foto: string) => Promise<string | null>;
  upEx: (id: string, patch: Partial<Exercicio>) => void;
  /** lado da miniatura em px */
  lado?: number;
  /** mostra o rótulo "Fotos" em cima (cartão de cadastro) */
  rotulo?: boolean;
}

/**
 * Visor em tela cheia de uma foto. Fica acima de tudo, inclusive do modal de
 * treino, e fecha ao tocar em qualquer lugar.
 */
function Visor({
  fotos, inicial, nome, aoFechar,
}: { fotos: string[]; inicial: number; nome: string; aoFechar: () => void }) {
  const { est } = useTema();
  const [i, setI] = useState(inicial);
  const atual = Math.min(i, fotos.length - 1);

  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        // captura: o modal de treino também escuta Escape no document e, sem
        // isto, fecharia a ficha de execução por baixo do visor
        e.stopPropagation();
        aoFechar();
      }
      if (e.key === "ArrowRight") setI((v) => Math.min(fotos.length - 1, v + 1));
      if (e.key === "ArrowLeft") setI((v) => Math.max(0, v - 1));
    };
    document.addEventListener("keydown", aoTeclar, true);
    return () => document.removeEventListener("keydown", aoTeclar, true);
  }, [aoFechar, fotos.length]);

  const seta = (rot: string, aoTocar: () => void, ligado: boolean) => (
    <button
      onClick={(e) => { e.stopPropagation(); aoTocar(); }}
      aria-label={rot === "‹" ? "Foto anterior" : "Próxima foto"}
      style={{
        width: 42, height: 42, borderRadius: 21, flexShrink: 0,
        border: "1px solid rgba(255,255,255,0.3)", background: "rgba(0,0,0,0.35)",
        color: "#fff", fontSize: 20, lineHeight: 1, cursor: "pointer",
        opacity: ligado ? 1 : 0.25,
      }}
      disabled={!ligado}
    >
      {rot}
    </button>
  );

  return (
    <div
      role="dialog"
      aria-label={`Foto de ${nome}`}
      onClick={aoFechar}
      style={{
        position: "fixed", inset: 0, zIndex: 80, background: "rgba(0,0,0,0.92)",
        display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
        gap: 14, padding: "max(16px, env(safe-area-inset-top)) 12px max(16px, env(safe-area-inset-bottom))",
      }}
    >
      <FotoImg
        foto={fotos[atual]}
        alt={`Execução de ${nome}`}
        style={{ maxWidth: "100%", minHeight: 0, flex: 1, objectFit: "contain", borderRadius: 6 }}
      />
      <div style={{ display: "flex", alignItems: "center", gap: 14, flexShrink: 0 }}>
        {fotos.length > 1 && seta("‹", () => setI(atual - 1), atual > 0)}
        <button
          onClick={aoFechar}
          style={{
            ...est.ghost, padding: "11px 22px", color: "#fff",
            borderColor: "rgba(255,255,255,0.35)", background: "rgba(0,0,0,0.35)",
          }}
        >
          fechar
        </button>
        {fotos.length > 1 && seta("›", () => setI(atual + 1), atual < fotos.length - 1)}
      </div>
      {fotos.length > 1 && (
        <span style={{ ...est.num, fontSize: 11, color: "rgba(255,255,255,0.65)", flexShrink: 0 }}>
          {atual + 1}/{fotos.length}
        </span>
      )}
    </div>
  );
}

/**
 * Tira de fotos de um exercício: miniaturas, o botão de adicionar e o visor em
 * tela cheia. É a mesma peça no cadastro (Treinos → Exercícios) e na ficha de
 * execução do treino, para as duas telas não divergirem.
 */
export default function FotosExercicio({ ex, addFoto, upEx, lado = 64, rotulo }: Props) {
  const { C, est, tema } = useTema();
  const entradaRef = useRef<HTMLInputElement>(null);
  const [processando, setProcessando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [aberta, setAberta] = useState<number | null>(null);

  const fotos = ex.fotos ?? [];
  const cheio = fotos.length >= MAX_FOTOS;
  const visivel = partirSubgrupo(ex.nome).nome || "exercício";

  const aoEscolher = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const arquivos = [...(e.target.files ?? [])];
    e.target.value = ""; // permite escolher o mesmo arquivo de novo
    if (!arquivos.length) return;

    setErro(null);
    setProcessando(true);
    let n = fotos.length;
    try {
      for (const arquivo of arquivos) {
        if (n >= MAX_FOTOS) {
          setErro(`No máximo ${MAX_FOTOS} fotos por exercício.`);
          break;
        }
        let foto: string;
        try {
          foto = await prepararFoto(arquivo);
        } catch (err) {
          setErro(err instanceof ErroFoto ? err.message : "Não foi possível usar essa imagem.");
          break;
        }
        // o espaço é conferido foto a foto: a recusa vem antes de estragar o que já está salvo
        const falha = await addFoto(ex.id, foto);
        if (falha) {
          setErro(falha);
          break;
        }
        n++;
      }
    } finally {
      setProcessando(false);
    }
  };

  const remover = (i: number) => {
    if (!confirm("Apagar esta foto?")) return;
    const resto = fotos.filter((_, n) => n !== i);
    upEx(ex.id, { fotos: resto.length ? resto : undefined });
    apagarFotos([fotos[i]]).catch(() => {}); // sobra eventual é limpa na próxima abertura
    setErro(null);
  };

  return (
    <div>
      {rotulo && <div style={{ ...est.eyebrow, fontSize: 9, marginBottom: 5 }}>Fotos da execução</div>}

      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
        {fotos.map((f, i) => (
          <span key={i} style={{ position: "relative", display: "inline-block", flexShrink: 0 }}>
            <button
              onClick={() => setAberta(i)}
              aria-label={`Ver foto ${i + 1} de ${visivel}`}
              style={{
                width: lado, height: lado, padding: 0, cursor: "pointer", display: "block",
                borderRadius: Math.max(4, tema.raioP - 2), overflow: "hidden",
                border: `1px solid ${C.line}`, background: C.deep,
              }}
            >
              <FotoImg
                foto={f}
                mini
                style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
              />
            </button>
            <button
              onClick={() => remover(i)}
              aria-label={`Apagar foto ${i + 1} de ${visivel}`}
              style={{
                position: "absolute", top: -6, right: -6,
                width: 22, height: 22, borderRadius: 11, padding: 0, cursor: "pointer",
                border: `1px solid ${C.line}`, background: C.panel, color: C.soft,
                fontSize: 13, lineHeight: 1, display: "flex", alignItems: "center", justifyContent: "center",
              }}
            >
              ×
            </button>
          </span>
        ))}

        {!cheio && (
          <button
            onClick={() => entradaRef.current?.click()}
            disabled={processando}
            aria-label={`Adicionar foto da execução de ${visivel}`}
            style={{
              width: lado, height: lado, flexShrink: 0, cursor: processando ? "default" : "pointer",
              borderRadius: Math.max(4, tema.raioP - 2),
              border: `1px dashed ${C.line}`, background: "transparent", color: C.soft,
              display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2,
              fontFamily: FONTE.mono, fontSize: 9, letterSpacing: "0.06em", textTransform: "uppercase",
            }}
          >
            {processando ? (
              <span style={{ fontSize: 11 }}>…</span>
            ) : (
              <>
                <span aria-hidden style={{ fontSize: 17, lineHeight: 1 }}>＋</span>
                foto
              </>
            )}
          </button>
        )}

        <input
          ref={entradaRef}
          type="file"
          accept="image/*"
          multiple
          onChange={aoEscolher}
          style={{ display: "none" }}
        />
      </div>

      {erro && (
        <p role="alert" style={{ margin: "7px 0 0", fontSize: 12, lineHeight: 1.5, color: C.aero }}>
          {erro}
        </p>
      )}

      {aberta !== null && fotos.length > 0 && (
        <Visor fotos={fotos} inicial={aberta} nome={visivel} aoFechar={() => setAberta(null)} />
      )}
    </div>
  );
}

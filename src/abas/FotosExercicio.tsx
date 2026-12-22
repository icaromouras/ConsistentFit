import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Exercicio } from "../types";
import { useTema } from "../tema-ctx";
import { MAX_FOTOS, prepararFoto, ErroFoto } from "../fotos";
import { apagarFotos } from "../fotos-db";
import { partirSubgrupo } from "../treino-texto";
import Icone from "../Icone";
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

/** Quanto a foto cresce ao tocar nela: o bastante para ler o texto miúdo de uma ilustração. */
const AMPLIACAO = 2.5;

/**
 * Visor em tela cheia de uma foto. Fica acima de tudo, inclusive do modal de
 * treino. Tocar na foto amplia aquele ponto (e arrasta-se para ver o resto);
 * tocar de novo volta. Fora dela, ou em "Fechar", fecha.
 */
function Visor({
  fotos, inicial, nome, aoFechar,
}: { fotos: string[]; inicial: number; nome: string; aoFechar: () => void }) {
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
          alt={`Execução de ${nome}`}
          style={zoom
            ? { width: zoom.largura, height: "auto", margin: "auto", cursor: "zoom-out" }
            // sem o fundo claro que as miniaturas têm enquanto carregam: aqui ele piscaria na tela preta
            : { position: "absolute", inset: 0, margin: "auto", maxWidth: "100%", maxHeight: "100%", cursor: "zoom-in", background: "none", color: "#fff" }}
        />
      </div>
      <div style={{ flexShrink: 0, padding: "10px 16px max(16px, env(safe-area-inset-bottom))", textAlign: "center" }}>
        <p style={{ ...est.dica, color: "rgba(255,255,255,0.8)", marginBottom: 10 }}>
          {fotos.length > 1 && `Foto ${atual + 1} de ${fotos.length}. `}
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

/**
 * Tira de fotos de um exercício: miniaturas, o botão de adicionar e o visor em
 * tela cheia. É a mesma peça no cadastro (Treinos → Exercícios) e na ficha de
 * execução do treino, para as duas telas não divergirem.
 */
export default function FotosExercicio({ ex, addFoto, upEx, lado = 68, rotulo }: Props) {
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

  const quadro: React.CSSProperties = { width: lado, height: lado, padding: 0, borderRadius: Math.max(4, tema.raioP - 2) };

  return (
    <div>
      {rotulo && <div style={{ ...est.dica, marginBottom: 8 }}>Fotos da execução</div>}

      {/* o espaço entre as fotos é o que o × de cada uma precisa para o dedo */}
      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "center" }}>
        {fotos.map((f, i) => (
          <span key={i} style={{ position: "relative", flexShrink: 0 }}>
            <button
              onClick={() => setAberta(i)}
              aria-label={`Ver foto ${i + 1} de ${visivel}`}
              style={{ ...quadro, display: "block", overflow: "hidden", border: `1px solid ${C.line}`, background: C.deep }}
            >
              <FotoImg foto={f} mini style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
            </button>
            <button
              className="toque"
              onClick={() => remover(i)}
              aria-label={`Apagar foto ${i + 1} de ${visivel}`}
              style={{
                "--folga": "-9px", position: "absolute", top: -9, right: -9, width: 26, height: 26, borderRadius: 13, padding: 0,
                border: `1px solid ${C.borda}`, background: C.panel, color: C.ink, display: "grid", placeItems: "center",
              } as React.CSSProperties}
            >
              <Icone nome="x" tam={15} traco={2.5} />
            </button>
          </span>
        ))}

        {!cheio && (
          <button
            onClick={() => entradaRef.current?.click()}
            disabled={processando}
            aria-label={`Adicionar foto da execução de ${visivel}`}
            style={{
              ...quadro, flexShrink: 0, border: `1px dashed ${C.borda}`, background: "transparent", color: C.ink,
              display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 3,
              fontSize: 13, fontWeight: 600, lineHeight: 1.2,
            }}
          >
            {processando ? "Abrindo…" : <><Icone nome="camera" />Foto</>}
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
        <p role="alert" style={{ ...est.dica, marginTop: 10, color: C.perigo }}>
          {erro}
        </p>
      )}

      {aberta !== null && fotos.length > 0 && (
        <Visor fotos={fotos} inicial={aberta} nome={visivel} aoFechar={() => setAberta(null)} />
      )}
    </div>
  );
}

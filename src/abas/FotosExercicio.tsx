import { useRef, useState } from "react";
import type { Exercicio } from "../types";
import { useTema } from "../tema-ctx";
import { MAX_FOTOS, prepararFoto, ErroFoto } from "../fotos";
import { apagarFotos } from "../fotos-db";
import { partirSubgrupo } from "../treino-texto";
import Icone from "../Icone";
import FotoImg from "./FotoImg";
import Visor from "./Visor";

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

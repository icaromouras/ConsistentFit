import { useEffect, useRef } from "react";
import type { Exercicio } from "../types";
import { diaMes } from "../temas";
import { useTema } from "../tema-ctx";
import { rotuloArea, tipoDaArea } from "../areas";
import { partirSubgrupo } from "../treino-texto";
import { useTravarRolagem } from "../ganchos";
import FotosExercicio from "./FotosExercicio";
import HistoricoCarga from "./HistoricoCarga";
import ImagensExecucao from "./ImagensExecucao";

interface Props {
  ex: Exercicio;
  onFechar: () => void;
  /** ao montar um treino: se o exercício já está nele, e o que o põe ou tira */
  montagem?: { noTreino: boolean; alternar: () => void };
}

/**
 * Tudo sobre um exercício, numa folha que sobe do pé da tela: como executar, as
 * fotos, o último peso e a evolução dele. É a mesma com o treino aberto e ao
 * montar um.
 */
export default function FichaExercicio({ ex, onFechar, montagem }: Props) {
  const { C, est, tema, cor, primario } = useTema();
  useTravarRolagem();

  useEffect(() => {
    // no <html>: depois do visor de fotos, que fica por cima e escuta antes, e antes
    // do treino aberto, que fica por baixo e escuta no document
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      onFechar();
    };
    document.documentElement.addEventListener("keydown", aoTeclar);
    return () => document.documentElement.removeEventListener("keydown", aoTeclar);
  }, [onFechar]);

  /* A ficha costuma abrir com o dedo ainda na tela, segurando o exercício: ao soltar,
     o clique cai no que ela pôs embaixo dele. Só vale o toque que começou nela, ou
     o clique que não vem de um toque (o do teclado tem `detail` zero). */
  const tocou = useRef(false);
  const soToqueNovo = (e: React.MouseEvent) => {
    if (tocou.current || e.detail === 0) return;
    e.preventDefault();
    e.stopPropagation();
  };

  const { grupo, nome } = partirSubgrupo(ex.nome);
  const tipo = tipoDaArea(ex.area);
  const temFotos = !!ex.fotos?.length;

  // as fotos da pessoa vêm antes do texto; sem nenhuma, o botão de tirar a primeira espera no fim
  const fotos = (
    <div key="fotos" style={{ marginTop: 16 }}>
      <FotosExercicio ex={ex} lado={96} />
    </div>
  );

  return (
    <div
      onPointerDownCapture={() => { tocou.current = true; }}
      onClickCapture={soToqueNovo}
      onClick={(e) => { if (e.target === e.currentTarget) onFechar(); }}
      style={{
        position: "fixed", inset: 0, zIndex: 60, background: "rgba(0,0,0,0.5)", color: C.ink,
        display: "flex", alignItems: "flex-end", justifyContent: "center",
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Execução de ${nome}`}
        style={{
          width: "100%", maxWidth: 620, maxHeight: "88%", overflow: "hidden", background: C.panel, display: "flex", flexDirection: "column",
          borderRadius: `${tema.raio + 4}px ${tema.raio + 4}px 0 0`, boxShadow: "0 -8px 30px rgba(0,0,0,0.25)",
        }}
      >
        <div style={{ overflowY: "auto", overscrollBehavior: "contain", padding: "18px 18px 4px" }}>
          <p style={{ ...est.dica, display: "flex", alignItems: "center", gap: 8 }}>
            <i style={{ width: 12, height: 12, borderRadius: 3, flexShrink: 0, background: tipo ? cor(tipo) : C.soft }} />
            {rotuloArea(ex.area)}{grupo && ` · ${grupo}`}
          </p>
          <h3 style={{ ...est.titulo, fontSize: 21, marginTop: 4 }}>{nome}</h3>
          {ex.carga && (
            <p style={{ margin: "4px 0 0", fontSize: 16, lineHeight: 1.45, overflowWrap: "anywhere" }}>
              Último peso: <span style={est.num}>{ex.carga}</span>
              {ex.cargaEm && <span style={{ color: C.soft }}> em {diaMes(ex.cargaEm)}</span>}
            </p>
          )}

          {ex.modelo && <div key="imagens" style={{ marginTop: 12 }}><ImagensExecucao modelo={ex.modelo} nome={nome} /></div>}
          {temFotos && fotos}
          {ex.obs?.trim() ? (
            <p key="obs" style={{ margin: "12px 0 0", fontSize: 17, lineHeight: 1.55, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{ex.obs}</p>
          ) : (
            <p key="obs" style={{ ...est.dica, fontSize: 15, marginTop: 12 }}>
              {temFotos || ex.modelo
                ? "Sem observação escrita, só a imagem."
                : "Sem observação de execução. Guarde uma foto aqui mesmo, ou escreva em Treinos → Exercícios."}
            </p>
          )}
          {ex.carga && <div key="historico" style={{ marginTop: 20 }}><HistoricoCarga ex={ex} /></div>}
          {!temFotos && fotos}
        </div>

        {/* fora da parte que rola: com texto comprido, os botões continuam à mão */}
        <div style={{ display: "flex", gap: 8, padding: "12px 18px max(16px, env(safe-area-inset-bottom))" }}>
          {montagem && (
            <button onClick={montagem.alternar} style={{ ...(montagem.noTreino ? est.ghost : primario()), flex: 1, minHeight: 48 }}>
              {montagem.noTreino ? "Tirar do treino" : "Adicionar ao treino"}
            </button>
          )}
          <button onClick={onFechar} style={{ ...est.ghost, flex: montagem ? undefined : 1, minHeight: 48 }}>Fechar</button>
        </div>
      </div>
    </div>
  );
}

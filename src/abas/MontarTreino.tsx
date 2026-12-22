import { useMemo, useState } from "react";
import type { Exercicio, TreinoSalvo } from "../types";
import { FONTE, fundoTipos } from "../temas";
import { useTema } from "../tema-ctx";
import { GRUPOS } from "../categorias";
import { inserirNoTexto } from "../areas";
import {
  abrirLinha, escreverLinha, juntarTreino, limparTexto, removerLinha, removerSecao,
  temTreino, textoDaLinha, tirarTreino, type LinhaEmEdicao,
} from "../montagem";
import { ehItem, ehLinhaCabecalho, indiceDoCatalogo, partesDaLinha } from "../treino-texto";
import { useFixarSobODedo } from "../ganchos";
import AreaTexto from "./AreaTexto";
import SeletorExercicios from "./SeletorExercicios";

interface Props {
  texto: string;
  onTexto: (t: string) => void;
  salvos: TreinoSalvo[];
  exercicios: Exercicio[];
  /** treino salvo que não deve aparecer na lista (o próprio, quando está sendo alterado) */
  ignorar?: string;
  placeholder?: string;
}

/**
 * Painel único de montar treino: escrever, juntar treinos salvos, pegar exercícios
 * do catálogo e ajustar a lista. Usado no dia (Mês) e na biblioteca (Treinos).
 */
export default function MontarTreino({ texto, onTexto, salvos, exercicios, ignorar, placeholder }: Props) {
  const { C, est, cor, tema } = useTema();
  const [painel, setPainel] = useState<"salvos" | "exercicios" | "lista" | null>(null);
  const [linha, setLinha] = useState<LinhaEmEdicao | null>(null);
  const fixar = useFixarSobODedo();

  const disponiveis = salvos.filter((s) => s.id !== ignorar);
  const linhas = texto.split("\n").map((l, i) => ({ i, l })).filter(({ i, l }) => l.trim() !== "" || i === linha?.i);

  // quem já está no treino sai do próprio texto — assim vale também o que foi
  // digitado à mão, e apagar a linha desmarca o exercício na hora
  const achar = useMemo(() => indiceDoCatalogo(exercicios), [exercicios]);
  const exercicioDaLinha = (l: string) => (ehItem(l) ? achar(partesDaLinha(l).nome)?.id : undefined);
  const noTreino = new Set(texto.split("\n").map(exercicioDaLinha).filter((id) => id !== undefined));

  /** Tira do texto a primeira linha daquele exercício (e o cabeçalho, se esvaziar). */
  const removerExercicio = (e: Exercicio) => {
    const i = texto.split("\n").findIndex((l) => exercicioDaLinha(l) === e.id);
    if (i !== -1) onTexto(removerLinha(texto, i));
  };

  /** Fecha a linha em edição — já gravada a cada letra — e devolve o texto limpo. */
  const fecharLinha = (): string => {
    if (!linha) return texto;
    setLinha(null);
    const limpo = linha.valor.trim() ? texto : limparTexto(texto.split("\n"));
    if (limpo !== texto) onTexto(limpo);
    return limpo;
  };

  const abrir = (p: "salvos" | "exercicios" | "lista") => {
    fecharLinha();
    setPainel((atual) => (atual === p ? null : p));
  };

  const comecarLinha = (i: number, l: string) => {
    const limpo = fecharLinha();
    // se a linha anterior foi esvaziada e saiu, esta mudou de lugar
    const novo = limpo === texto ? i : limpo.split("\n").indexOf(l);
    if (novo !== -1) setLinha(abrirLinha(limpo, novo));
  };

  const mudarLinha = (valor: string) => {
    if (!linha) return;
    onTexto(escreverLinha(texto, linha, valor));
    setLinha({ ...linha, valor });
  };

  const aba = (p: "salvos" | "exercicios" | "lista"): React.CSSProperties => ({
    ...est.ghost, flex: 1, padding: "10px 4px", borderStyle: "dashed",
    color: painel === p ? C.ink : C.soft, borderColor: painel === p ? C.ink : C.line,
  });

  const corGrupo = (g: (typeof GRUPOS)[number]) =>
    g.combinado ? fundoTipos([cor("f"), cor("c"), cor("a")]) : g.tipo ? cor(g.tipo) : C.soft;

  const caixa: React.CSSProperties = {
    marginTop: 8, border: `1px solid ${C.line}`, borderRadius: tema.raioP, overflow: "hidden",
  };

  return (
    <>
      <AreaTexto
        value={texto}
        onChange={(v) => { setLinha(null); onTexto(v); }}
        placeholder={placeholder ?? "Escreva o treino, ou use os botões abaixo"}
        aria-label="Texto do treino"
        style={{ ...est.area, minHeight: 96, background: C.paper, fontSize: 14 }}
      />

      <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
        <button style={aba("salvos")} aria-label="Juntar treino salvo" aria-expanded={painel === "salvos"} onClick={() => abrir("salvos")}>
          treino salvo
        </button>
        <button style={aba("exercicios")} aria-label="Adicionar exercício do catálogo" aria-expanded={painel === "exercicios"} onClick={() => abrir("exercicios")}>
          exercício
        </button>
        <button
          style={{ ...aba("lista"), opacity: texto.trim() ? 1 : 0.45 }}
          aria-label="Ajustar a lista do treino"
          aria-expanded={painel === "lista"}
          disabled={!texto.trim()}
          onClick={() => abrir("lista")}
        >
          ajustar
        </button>
      </div>

      {painel === "salvos" && (
        <div style={caixa}>
          {disponiveis.length === 0 ? (
            <p style={{ ...est.eyebrow, fontSize: 10, lineHeight: 1.6, margin: 0, padding: 12 }}>
              Nenhum treino salvo ainda. Guarde um em <strong style={{ color: C.ink }}>Treinos</strong> e ele aparece aqui.
            </p>
          ) : (
            <>
              {GRUPOS.map((g) => {
                const itens = disponiveis.filter((s) => g.cats.some((c) => c.id === s.cat));
                if (itens.length === 0) return null;
                return (
                  <div key={g.rot} style={{ borderBottom: `1px solid ${C.line}`, padding: "8px 10px" }}>
                    <div style={{ ...est.eyebrow, fontSize: 9, marginBottom: 6, display: "flex", alignItems: "center", gap: 6 }}>
                      <i style={{ width: 8, height: 8, borderRadius: 2, background: corGrupo(g), display: "inline-block" }} />
                      {g.rot}
                    </div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                      {itens.map((s) => {
                        const posto = temTreino(texto, s);
                        const nome = s.nome.trim() || "Sem nome";
                        return (
                          <button
                            key={s.id}
                            aria-pressed={posto}
                            aria-label={`${posto ? "Tirar" : "Juntar"} o treino ${nome}`}
                            onClick={(e) => {
                              fixar(e.currentTarget);
                              onTexto(posto ? tirarTreino(texto, s) : juntarTreino(texto, s));
                            }}
                            style={{
                              padding: "8px 11px", borderRadius: Math.max(3, tema.raioP - 2),
                              border: `1px solid ${posto ? C.ink : C.line}`, background: posto ? C.deep : C.panel, color: C.ink,
                              fontFamily: FONTE.sans, fontSize: 13, fontWeight: posto ? 600 : 400, cursor: "pointer",
                            }}
                          >
                            <span aria-hidden>{posto ? "✓" : "+"}</span> {nome}{posto && <span aria-hidden> ×</span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
              <p style={{ ...est.eyebrow, fontSize: 9, margin: 0, padding: "7px 12px", lineHeight: 1.5 }}>
                toque para juntar quantos quiser — o que já entrou fica com ✓; toque de novo para tirar
              </p>
            </>
          )}
        </div>
      )}

      {painel === "exercicios" && (
        <SeletorExercicios
          exercicios={exercicios}
          onEscolher={(e, botao) => { fixar(botao); onTexto(inserirNoTexto(texto, e.area, e.nome)); }}
          noTreino={noTreino}
          onRemover={(e, botao) => { fixar(botao); removerExercicio(e); }}
        />
      )}

      {painel === "lista" && texto.trim() && (
        <div style={caixa}>
          {linhas.map(({ i, l }) => {
            const cab = ehLinhaCabecalho(l);
            const visivel = textoDaLinha(l);
            if (linha?.i === i) {
              return (
                <div key={i} style={{ display: "flex", gap: 6, padding: "7px 8px", borderBottom: `1px solid ${C.line}` }}>
                  <input
                    value={linha.valor}
                    autoFocus
                    onChange={(e) => mudarLinha(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === "Escape") fecharLinha();
                    }}
                    aria-label={linha.cab ? "Título da seção" : "Exercício e séries"}
                    style={{ ...est.input, padding: "8px 10px", fontSize: 14 }}
                  />
                  <button style={{ ...est.ghost, padding: "8px 12px", color: C.ink, borderColor: C.ink }} onClick={fecharLinha}>
                    ok
                  </button>
                </div>
              );
            }
            return (
              <div key={i} style={{ display: "flex", alignItems: "center", borderBottom: `1px solid ${C.line}`, paddingLeft: cab ? 10 : 16 }}>
                <button
                  onClick={() => comecarLinha(i, l)}
                  style={{
                    flex: 1, textAlign: "left", background: "transparent", border: "none",
                    cursor: "pointer", padding: "9px 2px",
                    ...(cab
                      ? { ...est.eyebrow, fontSize: 9, color: C.ink }
                      : { fontFamily: FONTE.sans, fontSize: 13.5, color: C.ink }),
                  }}
                >
                  {visivel}
                </button>
                <button
                  aria-label={cab ? `Remover a seção ${visivel}` : `Remover ${visivel}`}
                  onClick={() => { onTexto(cab ? removerSecao(texto, i) : removerLinha(texto, i)); setLinha(null); }}
                  style={{ border: "none", background: "transparent", color: C.soft, cursor: "pointer", fontSize: 17, lineHeight: 1, padding: "9px 12px" }}
                >
                  ×
                </button>
              </div>
            );
          })}
          <p style={{ ...est.eyebrow, fontSize: 9, margin: 0, padding: "7px 12px", lineHeight: 1.5 }}>
            toque para mudar séries ou nome · × remove — no título, remove a seção inteira
          </p>
        </div>
      )}
    </>
  );
}

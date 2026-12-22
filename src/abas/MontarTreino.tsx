import { useMemo, useState } from "react";
import type { Exercicio, TreinoSalvo } from "../types";
import { fundoTipos } from "../temas";
import { useTema } from "../tema-ctx";
import { GRUPOS } from "../categorias";
import { inserirNoTexto } from "../areas";
import {
  abrirLinha, escreverLinha, juntarTreino, limparTexto, removerLinha, removerSecao,
  temTreino, textoDaLinha, tirarTreino, type LinhaEmEdicao,
} from "../montagem";
import { ehItem, ehLinhaCabecalho, indiceDoCatalogo, partesDaLinha } from "../treino-texto";
import { useFixarSobODedo } from "../ganchos";
import Icone from "../Icone";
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
  const { C, est, cor, tema, pilula, primario } = useTema();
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
    ...est.ghost, flex: "1 1 auto", padding: "6px 4px", display: "flex", alignItems: "center", justifyContent: "center", gap: 4,
    ...(painel === p ? { background: C.ink, border: `1px solid ${C.ink}`, color: C.onDark } : {}),
  });

  const corGrupo = (g: (typeof GRUPOS)[number]) =>
    g.combinado ? fundoTipos([cor("f"), cor("c"), cor("a")]) : g.tipo ? cor(g.tipo) : C.soft;

  const caixa: React.CSSProperties = {
    marginTop: 8, border: `1px solid ${C.line}`, borderRadius: tema.raioP, overflow: "hidden",
  };
  const rodape: React.CSSProperties = { ...est.dica, padding: "10px 12px" };

  return (
    <>
      <AreaTexto
        value={texto}
        onChange={(v) => { setLinha(null); onTexto(v); }}
        placeholder={placeholder ?? "Escreva o treino, ou use os botões abaixo"}
        aria-label="Texto do treino"
        style={{ ...est.area, minHeight: 98, background: C.paper }}
      />

      <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
        <button style={aba("exercicios")} aria-label="Adicionar exercício do catálogo" aria-expanded={painel === "exercicios"} onClick={() => abrir("exercicios")}>
          <Icone nome="mais" tam={16} />Exercício
        </button>
        <button style={aba("salvos")} aria-label="Juntar treino salvo" aria-expanded={painel === "salvos"} onClick={() => abrir("salvos")}>
          <Icone nome="mais" tam={16} />Treino
        </button>
        <button
          style={{ ...aba("lista"), ...(texto.trim() ? {} : { border: `1px solid ${C.line}`, color: C.soft }) }}
          aria-label="Ajustar a lista do treino"
          aria-expanded={painel === "lista"}
          disabled={!texto.trim()}
          onClick={() => abrir("lista")}
        >
          Ajustar
        </button>
      </div>

      {painel === "salvos" && (
        <div style={caixa}>
          {disponiveis.length === 0 ? (
            <p style={{ ...est.dica, padding: 12 }}>
              Nenhum treino guardado ainda. Guarde um na aba <strong style={{ color: C.ink }}>Treinos</strong> e ele aparece aqui.
            </p>
          ) : (
            <>
              {GRUPOS.map((g) => {
                const itens = disponiveis.filter((s) => g.cats.some((c) => c.id === s.cat));
                if (itens.length === 0) return null;
                return (
                  <div key={g.rot} style={{ borderBottom: `1px solid ${C.line}`, padding: "10px 12px 12px" }}>
                    <div style={{ ...est.eyebrow, marginBottom: 8, display: "flex", alignItems: "center", gap: 8 }}>
                      <i style={{ width: 10, height: 10, borderRadius: 3, background: corGrupo(g) }} />
                      {g.rot}
                    </div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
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
                            style={pilula(posto)}
                          >
                            <Icone nome={posto ? "feito" : "mais"} tam={16} />
                            {nome}
                            {posto && <Icone nome="x" tam={16} />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
              <p style={rodape}>Toque para juntar quantos quiser. Toque de novo para tirar.</p>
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
                <div key={i} style={{ display: "flex", gap: 8, padding: 8, borderBottom: `1px solid ${C.line}` }}>
                  <input
                    value={linha.valor}
                    autoFocus
                    onChange={(e) => mudarLinha(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === "Escape") fecharLinha();
                    }}
                    aria-label={linha.cab ? "Título da seção" : "Exercício e séries"}
                    style={{ ...est.input, flex: 1, minWidth: 0 }}
                  />
                  <button style={primario()} onClick={fecharLinha}>ok</button>
                </div>
              );
            }
            return (
              <div key={i} style={{ display: "flex", alignItems: "center", borderBottom: `1px solid ${C.line}`, background: cab ? C.deep : "transparent" }}>
                <button
                  onClick={() => comecarLinha(i, l)}
                  style={{
                    flex: 1, minWidth: 0, minHeight: 46, textAlign: "left", background: "transparent", border: "none",
                    padding: "8px 0 8px 12px", overflowWrap: "anywhere",
                    ...(cab ? { ...est.eyebrow, fontWeight: 600, color: C.ink } : { fontSize: 16, lineHeight: 1.35, color: C.ink }),
                  }}
                >
                  {visivel}
                </button>
                <button
                  aria-label={cab ? `Remover a seção ${visivel}` : `Remover ${visivel}`}
                  onClick={() => { onTexto(cab ? removerSecao(texto, i) : removerLinha(texto, i)); setLinha(null); }}
                  style={{ flexShrink: 0, width: 46, height: 46, padding: 0, border: "none", background: "transparent", color: C.soft, display: "grid", placeItems: "center" }}
                >
                  <Icone nome="x" tam={20} />
                </button>
              </div>
            );
          })}
          <p style={rodape}>
            Toque na linha para mudar o nome ou as séries. O × tira o exercício; no título, tira a seção inteira.
          </p>
        </div>
      )}
    </>
  );
}

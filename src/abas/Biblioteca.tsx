import { useState } from "react";
import type { Cat, DiaInfo, Exercicio, TreinoSalvo } from "../types";
import { FONTE, fundoTipos } from "../temas";
import { useTema } from "../tema-ctx";
import { uid } from "../dados";
import { GRUPOS, ROT_CAT, grupoDe, type Grupo } from "../categorias";
import { sugerirCategoria } from "../areas";
import { arrumarTexto } from "../montagem";
import { ehLinhaCabecalho, nomesDoTreino } from "../treino-texto";
import { useRascunho } from "../ganchos";
import ModalTreino from "./ModalTreino";
import MontarTreino from "./MontarTreino";

/** Resumo de uma linha: conta exercícios; sem lista, mostra a 1ª linha que não é cabeçalho. */
const resumoTreino = (texto: string): string => {
  const n = nomesDoTreino(texto).length;
  if (n > 0) return `${n} ${n === 1 ? "exercício" : "exercícios"}`;
  return texto.split("\n").find((l) => l.trim() && !ehLinhaCabecalho(l))?.trim() ?? "";
};

/** O treino novo que ainda não foi salvo. */
interface Rascunho {
  nome: string;
  texto: string;
  cat: Cat;
  /** a categoria foi escolhida à mão: para de acompanhar o conteúdo */
  catManual: boolean;
}

const NOVO: Rascunho = { nome: "", texto: "", cat: "combinado", catManual: false };

interface Props {
  salvos: TreinoSalvo[];
  exercicios: Exercicio[];
  addSalvo: (t: TreinoSalvo) => void;
  upSalvo: (id: string, patch: Partial<TreinoSalvo>) => void;
  delSalvo: (id: string) => void;
  upEx: (id: string, patch: Partial<Exercicio>) => void;
  addFoto: (id: string, foto: string) => Promise<string | null>;
  hojeIso: string;
  /** o dia de hoje: seguir um treino guardado marca o que já foi feito hoje */
  hoje: DiaInfo;
  setDia: (patch: Partial<DiaInfo>) => void;
}

export default function Biblioteca({ salvos, exercicios, addSalvo, upSalvo, delSalvo, upEx, addFoto, hojeIso, hoje, setDia }: Props) {
  const { C, est, cor, tema } = useTema();
  const [aberto, setAberto] = useState<string | null>(null);

  const salvoAberto = aberto ? salvos.find((s) => s.id === aberto) : undefined;
  const rotuloCat = (cat: Cat) => grupoDe(cat).cats.find((c) => c.id === cat)!.rot;

  /** Combinado mistura grupos: mostra as três cores, como uma célula de 3 tipos no calendário. */
  const corGrupo = (g: Grupo) =>
    g.combinado ? fundoTipos([cor("f"), cor("c"), cor("a")]) : g.tipo ? cor(g.tipo) : C.soft;

  /**
   * Listra da esquerda. No Combinado ela empilha as três cores de cima para baixo —
   * o corte diagonal do marcador desapareceria numa faixa de 3px de largura.
   */
  const listra = (g: Grupo): React.CSSProperties => {
    if (!g.combinado) return { borderLeft: `3px solid ${g.tipo ? cor(g.tipo) : C.soft}` };
    const faixas = `linear-gradient(to bottom, ${cor("f")} 0 33.3%, ${cor("c")} 33.3% 66.6%, ${cor("a")} 66.6% 100%)`;
    return {
      borderLeft: "3px solid transparent",
      backgroundImage: `linear-gradient(${C.panel}, ${C.panel}), ${faixas}`,
      backgroundOrigin: "border-box",
      backgroundClip: "padding-box, border-box",
    };
  };

  /* --- editor: o mesmo painel para criar um treino e para alterar um já salvo ---
     O já salvo grava a cada toque, como o resto do app. O novo fica em rascunho,
     guardado até ser salvo ou cancelado — trocar de aba no meio não perde nada. */
  const [alvo, setAlvo] = useState<string | null>(null); // id em edição
  const [rascunho, setRascunho] = useRascunho<Rascunho>("biblioteca", (r) => !!(r.nome.trim() || r.texto.trim()));
  const [msg, setMsg] = useState<string | null>(null);

  const origem = alvo ? salvos.find((s) => s.id === alvo) : undefined;
  const novo = rascunho ?? NOVO;
  const { nome, texto, cat } = origem ?? novo;
  const editorAberto = !!origem || !!rascunho;

  const setNome = (v: string) => (origem ? upSalvo(origem.id, { nome: v }) : setRascunho({ ...novo, nome: v }));
  const setCat = (v: Cat) =>
    origem ? upSalvo(origem.id, { cat: v }) : setRascunho({ ...novo, cat: v, catManual: true });
  const setTexto = (v: string) =>
    origem
      ? upSalvo(origem.id, { texto: v })
      : setRascunho({ ...novo, texto: v, cat: novo.catManual ? novo.cat : sugerirCategoria(v) ?? "combinado" });

  const abrirNovo = () => {
    setRascunho(NOVO);
    setMsg(null);
  };
  const abrirEdicao = (s: TreinoSalvo) => {
    setAlvo(s.id); // um rascunho aberto espera guardado e volta depois do "pronto"
    setMsg(null);
  };
  const concluirEdicao = () => {
    if (origem && arrumarTexto(texto) !== texto) setTexto(arrumarTexto(texto));
    setAlvo(null);
  };
  const cancelarNovo = () => {
    if ((nome.trim() || texto.trim()) && !confirm("Descartar o treino que você está montando?")) return;
    setRascunho(null);
  };

  const podeSalvar = !!nome.trim() && !!texto.trim();
  const salvarNovo = () => {
    if (!podeSalvar) return;
    addSalvo({ id: uid(), cat, nome: nome.trim(), texto: arrumarTexto(texto) });
    setMsg(`Salvo como "${nome.trim()}" em ${ROT_CAT[cat]}.`);
    setRascunho(null);
  };

  const botaoPrimario = (ativo: boolean): React.CSSProperties => ({
    flex: 1, padding: "11px", borderRadius: tema.raioP, border: "none",
    background: ativo ? C.ink : C.deep, color: ativo ? C.onDark : C.soft,
    fontFamily: FONTE.mono, fontSize: 11, letterSpacing: "0.08em",
    textTransform: "uppercase", cursor: ativo ? "pointer" : "default",
  });

  const sugerida = sugerirCategoria(texto);
  const grupoEmEdicao = origem ? grupoDe(cat) : undefined;

  const editor = (
    <div style={{ ...est.card, marginBottom: 20, ...(grupoEmEdicao ? listra(grupoEmEdicao) : {}) }}>
      <div style={{ ...est.eyebrow, marginBottom: 10 }}>{origem ? "Alterar treino" : "Novo treino"}</div>

      <input
        value={nome}
        // só ao criar: tocar num treino para vê-lo não deve subir o teclado
        autoFocus={!origem && !nome}
        onChange={(e) => setNome(e.target.value)}
        placeholder="Nome do treino (ex: Peito 1)"
        style={{ ...est.input, marginBottom: 8, fontWeight: 600 }}
      />

      <MontarTreino
        texto={texto}
        onTexto={setTexto}
        salvos={salvos}
        exercicios={exercicios}
        ignorar={origem?.id}
      />

      <div style={{ display: "flex", gap: 6, alignItems: "center", marginTop: 12 }}>
        <span style={{ ...est.eyebrow, fontSize: 10 }}>Guardar em</span>
        <select
          value={cat}
          onChange={(e) => setCat(e.target.value as Cat)}
          style={{ ...est.input, flex: 1, padding: "8px 10px", cursor: "pointer" }}
        >
          {GRUPOS.flatMap((g) => g.cats).map((c) => (
            <option key={c.id} value={c.id}>{c.rot}</option>
          ))}
        </select>
      </div>

      {sugerida && sugerida !== cat && (
        <button
          onClick={() => setCat(sugerida)}
          style={{ ...est.ghost, width: "100%", marginTop: 6, padding: "7px 8px", fontSize: 9.5, borderStyle: "dashed" }}
        >
          pelo conteúdo, seria {ROT_CAT[sugerida]} — mover
        </button>
      )}

      {origem ? (
        // já está gravado a cada toque: aqui só se fecha, abre inteiro ou exclui
        <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
          <button style={botaoPrimario(true)} onClick={concluirEdicao}>Pronto</button>
          <button style={{ ...est.ghost, color: C.ink, borderColor: C.ink }} onClick={() => setAberto(origem.id)}>
            abrir
          </button>
          <button
            style={{ ...est.ghost, color: C.aero, borderColor: C.aero }}
            onClick={() => { if (confirm(`Excluir "${nome.trim() || "Sem nome"}"?`)) { delSalvo(origem.id); setAlvo(null); } }}
          >
            excluir
          </button>
        </div>
      ) : (
        <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
          <button style={botaoPrimario(podeSalvar)} onClick={salvarNovo} disabled={!podeSalvar}>
            Salvar treino
          </button>
          <button style={est.ghost} onClick={cancelarNovo}>cancelar</button>
        </div>
      )}
    </div>
  );

  return (
    <>
      <p style={{ ...est.eyebrow, marginBottom: 12 }}>
        Seus treinos guardados — use-os para montar o treino do dia
      </p>

      {!editorAberto && (
        <button
          onClick={abrirNovo}
          style={{
            width: "100%", marginBottom: 16, padding: "12px", borderRadius: tema.raioP,
            border: "none", background: C.ink, color: C.onDark, cursor: "pointer",
            fontFamily: FONTE.mono, fontSize: 12, letterSpacing: "0.08em", textTransform: "uppercase",
          }}
        >
          + Novo treino
        </button>
      )}

      {msg && !editorAberto && (
        <p role="status" style={{ ...est.eyebrow, fontSize: 10, lineHeight: 1.5, color: C.forca, margin: "0 0 16px" }}>
          {msg}
        </p>
      )}

      {editorAberto && !origem && editor}

      {salvos.length === 0 && !editorAberto && (
        <div style={{ ...est.card, padding: 14 }}>
          <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6, color: C.soft }}>
            Nada guardado ainda. Um treino salvo pode ser um bloco pequeno (só bíceps, só core)
            ou um treino inteiro — depois é só juntar os blocos para montar o treino do dia.
          </p>
        </div>
      )}

      {/* só os grupos que têm treino aparecem: a lista mostra o que existe, não o que poderia existir */}
      {GRUPOS.map((g) => {
        const doGrupo = salvos.filter((s) => g.cats.some((c) => c.id === s.cat));
        if (doGrupo.length === 0) return null;
        return (
          <div key={g.rot} style={{ marginBottom: 20 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
              <i style={{ width: 12, height: 12, borderRadius: 3, background: corGrupo(g), display: "inline-block" }} />
              <span style={{ fontSize: 16, fontWeight: 700, letterSpacing: "-0.01em" }}>{g.rot}</span>
            </div>

            {g.cats.map((c) => {
              const itens = salvos.filter((s) => s.cat === c.id);
              if (itens.length === 0) return null;
              return (
                <div key={c.id} style={{ marginBottom: 10, paddingLeft: g.cats.length > 1 ? 20 : 0 }}>
                  {g.cats.length > 1 && (
                    <div style={{ ...est.eyebrow, fontSize: 10, marginBottom: 6 }}>{c.rot}</div>
                  )}

                  {itens.map((s) =>
                    alvo === s.id ? (
                      <div key={s.id}>{editor}</div>
                    ) : (
                      <button
                        key={s.id}
                        onClick={() => abrirEdicao(s)}
                        style={{
                          display: "block", width: "100%", textAlign: "left", marginBottom: 6,
                          background: C.panel, border: `1px solid ${C.line}`,
                          borderRadius: tema.raioP, padding: "11px 12px", cursor: "pointer",
                          fontFamily: FONTE.sans, fontSize: 14, color: C.ink,
                          ...listra(g),
                        }}
                      >
                        <span style={{ fontWeight: 600 }}>{s.nome.trim() || "Sem nome"}</span>
                        {resumoTreino(s.texto) && (
                          <span style={{ display: "block", color: C.soft, fontSize: 12, marginTop: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                            {resumoTreino(s.texto)}
                          </span>
                        )}
                      </button>
                    )
                  )}
                </div>
              );
            })}
          </div>
        );
      })}

      {salvoAberto && (
        <ModalTreino
          titulo={salvoAberto.nome.trim() || "Sem nome"}
          subtitulo={
            <span style={{ ...est.eyebrow, fontSize: 10, display: "inline-flex", alignItems: "center", gap: 5 }}>
              <i style={{ width: 8, height: 8, borderRadius: 2, background: corGrupo(grupoDe(salvoAberto.cat)), display: "inline-block" }} />
              {grupoDe(salvoAberto.cat).rot}
              {rotuloCat(salvoAberto.cat) !== grupoDe(salvoAberto.cat).rot && ` · ${rotuloCat(salvoAberto.cat)}`}
            </span>
          }
          exercicios={exercicios}
          texto={salvoAberto.texto}
          onChange={(t) => upSalvo(salvoAberto.id, { texto: t })}
          onFechar={() => setAberto(null)}
          feitos={hoje.feitos ?? []}
          onFeitos={(nomes) => setDia({ feitos: nomes })}
          diaFeitos="hoje"
          onCarga={(id, carga) => upEx(id, { carga, cargaEm: carga ? hojeIso : undefined })}
          upEx={upEx}
          addFoto={addFoto}
        />
      )}
    </>
  );
}

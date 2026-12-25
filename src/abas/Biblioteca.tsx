import { useState } from "react";
import type { Cat, DiaInfo, Exercicio, TreinoSalvo } from "../types";
import { fundoTipos, plural } from "../temas";
import { useTema } from "../tema-ctx";
import { uid } from "../dados";
import { GRUPOS, ROT_CAT, grupoDe, type Grupo } from "../categorias";
import { sugerirCategoria } from "../areas";
import { arrumarTexto } from "../montagem";
import { prontosExcluidos } from "../treinos-prontos";
import { ehLinhaCabecalho, nomesDoTreino } from "../treino-texto";
import { useAcompanhar, useRascunho } from "../ganchos";
import Icone from "../Icone";
import Escolha from "./Escolha";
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
  /** traz de volta um treino do app que foi excluído */
  trazerSalvo: (id: string) => void;
  hojeIso: string;
  /** o dia de hoje: seguir um treino guardado marca o que já foi feito hoje */
  hoje: DiaInfo;
  setDia: (patch: Partial<DiaInfo>) => void;
}

export default function Biblioteca({ salvos, exercicios, addSalvo, upSalvo, delSalvo, trazerSalvo, hojeIso, hoje, setDia }: Props) {
  const { C, est, cor, tema, primario } = useTema();
  const [aberto, setAberto] = useState<string | null>(null);

  const salvoAberto = aberto ? salvos.find((s) => s.id === aberto) : undefined;
  const rotuloCat = (cat: Cat) => grupoDe(cat).cats.find((c) => c.id === cat)!.rot;

  /** Combinado mistura grupos: mostra as três cores, como uma célula de 3 tipos no calendário. */
  const corGrupo = (g: Grupo) =>
    g.combinado ? fundoTipos([cor("f"), cor("c"), cor("a")]) : g.tipo ? cor(g.tipo) : C.soft;

  /**
   * Listra da esquerda. No Combinado ela empilha as três cores de cima para baixo —
   * o corte diagonal do marcador desapareceria numa faixa de 4px de largura.
   */
  const listra = (g: Grupo): React.CSSProperties => {
    if (!g.combinado) return { borderLeft: `4px solid ${g.tipo ? cor(g.tipo) : C.soft}` };
    const faixas = `linear-gradient(to bottom, ${cor("f")} 0 33.3%, ${cor("c")} 33.3% 66.6%, ${cor("a")} 66.6% 100%)`;
    return {
      borderLeft: "4px solid transparent",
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

  // o treino abre no lugar em que foi tocado; ao terminar, continua à vista
  const tocado = useAcompanhar(origem?.id ?? null, (id, antes) => document.getElementById(`treino-${id ?? antes}`));

  const podeSalvar = !!nome.trim() && !!texto.trim();
  const salvarNovo = () => {
    if (!podeSalvar) return;
    addSalvo({ id: uid(), cat, nome: nome.trim(), texto: arrumarTexto(texto) });
    setMsg(`Salvo como "${nome.trim()}" em ${ROT_CAT[cat]}.`);
    setRascunho(null);
  };

  /* --- os treinos do app que foram excluídos: voltam com um toque, e a tela vai até eles --- */
  const excluidos = prontosExcluidos(salvos);
  const [verExcluidos, setVerExcluidos] = useState(false);
  const [trazido, setTrazido] = useState<string | null>(null);
  useAcompanhar(trazido, (id) => document.getElementById(`treino-${id}`));
  const trazer = (t: TreinoSalvo) => {
    trazerSalvo(t.id);
    setTrazido(t.id);
    setMsg(`"${t.nome}" voltou para ${ROT_CAT[t.cat]}.`);
  };

  const sugerida = sugerirCategoria(texto);
  const grupoEmEdicao = origem ? grupoDe(cat) : undefined;

  const editor = (
    <div style={{ ...est.card, marginBottom: 20, ...(grupoEmEdicao ? listra(grupoEmEdicao) : {}) }}>
      <h2 style={{ ...est.titulo, marginBottom: 12 }}>{origem ? "Alterar treino" : "Novo treino"}</h2>

      <input
        value={nome}
        // só ao criar: tocar num treino para vê-lo não deve subir o teclado
        autoFocus={!origem && !nome}
        onChange={(e) => setNome(e.target.value)}
        placeholder="Nome do treino (ex: Peito 1)"
        aria-label="Nome do treino"
        style={{ ...est.input, marginBottom: 10 }}
      />

      <MontarTreino
        texto={texto}
        onTexto={setTexto}
        salvos={salvos}
        exercicios={exercicios}
        ignorar={origem?.id}
      />

      <div style={{ marginTop: 14 }}>
        <Escolha rotulo="Guardar em" value={cat} onChange={(e) => setCat(e.target.value as Cat)}>
          {GRUPOS.flatMap((g) => g.cats).map((c) => (
            <option key={c.id} value={c.id}>{c.rot}</option>
          ))}
        </Escolha>
      </div>

      {sugerida && sugerida !== cat && (
        <button onClick={() => setCat(sugerida)} style={{ ...est.ghost, width: "100%", marginTop: 8, border: `1px dashed ${C.borda}`, fontWeight: 400 }}>
          Pelo conteúdo, seria <strong>{ROT_CAT[sugerida]}</strong>. Mover?
        </button>
      )}

      {/* preso ao pé da tela enquanto se monta: a lista de exercícios é comprida */}
      <div className="acoes" style={{ background: C.panel, borderTop: `1px solid ${C.line}` }}>
        {origem ? (
          // já está gravado a cada toque: aqui só se fecha, abre inteiro ou exclui
          <>
            <button style={{ ...primario(), flex: 1 }} onClick={concluirEdicao}>Pronto</button>
            <button style={{ ...est.ghost, minHeight: 48 }} onClick={() => setAberto(origem.id)}>Abrir</button>
            <button
              style={{ ...est.ghost, minHeight: 48, color: C.perigo }}
              onClick={() => { if (confirm(`Excluir "${nome.trim() || "Sem nome"}"?`)) { delSalvo(origem.id); setAlvo(null); } }}
            >
              Excluir
            </button>
          </>
        ) : (
          <>
            <button style={{ ...primario(podeSalvar), flex: 1 }} onClick={salvarNovo} disabled={!podeSalvar}>
              Salvar treino
            </button>
            <button style={{ ...est.ghost, minHeight: 48 }} onClick={cancelarNovo}>Cancelar</button>
          </>
        )}
      </div>
    </div>
  );

  return (
    <>
      {!editorAberto && (
        <button
          onClick={abrirNovo}
          style={{ ...primario(), width: "100%", marginBottom: 20, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}
        >
          <Icone nome="mais" tam={20} />
          Novo treino
        </button>
      )}

      {msg && !editorAberto && (
        <p role="status" style={{ ...est.dica, color: C.ink, display: "flex", gap: 6, margin: "-6px 2px 18px" }}>
          <Icone nome="feito" tam={20} />
          <span>{msg}</span>
        </p>
      )}

      {editorAberto && !origem && editor}

      {salvos.length === 0 && !editorAberto && (
        <p style={{ ...est.card, ...est.dica, fontSize: 15, marginBottom: 20 }}>
          Nada guardado ainda. Um treino salvo pode ser um bloco pequeno (só bíceps, só core) ou um treino inteiro.
          Depois é só juntar os blocos para montar o treino do dia.
        </p>
      )}

      {/* só os grupos que têm treino aparecem: a lista mostra o que existe, não o que poderia existir */}
      {GRUPOS.map((g) => {
        const doGrupo = salvos.filter((s) => g.cats.some((c) => c.id === s.cat));
        if (doGrupo.length === 0) return null;
        return (
          <section key={g.rot} style={{ marginBottom: 26 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 10 }}>
              <i style={{ width: 13, height: 13, borderRadius: 4, background: corGrupo(g), flexShrink: 0 }} />
              <h2 style={est.titulo}>{g.rot}</h2>
            </div>

            {g.cats.map((c) => {
              const itens = salvos.filter((s) => s.cat === c.id);
              if (itens.length === 0) return null;
              return (
                <div key={c.id} style={{ marginBottom: 14 }}>
                  {g.cats.length > 1 && (
                    <h3 style={{ ...est.eyebrow, fontWeight: 600, margin: "0 0 7px 2px" }}>{c.rot}</h3>
                  )}

                  {itens.map((s) =>
                    alvo === s.id ? (
                      <div key={s.id} id={`treino-${s.id}`} className="trazer">{editor}</div>
                    ) : (
                      <button
                        key={s.id}
                        id={`treino-${s.id}`}
                        className="trazer"
                        onClick={(e) => { tocado(e.currentTarget); abrirEdicao(s); }}
                        style={{
                          display: "block", width: "100%", minHeight: 54, textAlign: "left", marginBottom: 6,
                          background: C.panel, border: `1px solid ${C.line}`, borderRadius: tema.raioP,
                          padding: "8px 12px", color: C.ink, fontSize: 16, lineHeight: 1.35,
                          ...listra(g),
                        }}
                      >
                        <span style={{ display: "block", fontWeight: 600, overflowWrap: "anywhere" }}>{s.nome.trim() || "Sem nome"}</span>
                        {resumoTreino(s.texto) && (
                          <span style={{ ...est.dica, display: "block", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                            {resumoTreino(s.texto)}
                          </span>
                        )}
                      </button>
                    )
                  )}
                </div>
              );
            })}
          </section>
        );
      })}

      {excluidos.length > 0 && !editorAberto && (
        <section>
          <button
            aria-expanded={verExcluidos}
            onClick={() => setVerExcluidos(!verExcluidos)}
            style={{
              ...est.ghost, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8,
              width: "100%", border: `1px dashed ${C.borda}`, fontWeight: 400, textAlign: "left",
            }}
          >
            {plural(excluidos.length, "treino do app excluído", "treinos do app excluídos")}
            <Icone nome="baixo" tam={20} style={{ color: C.soft, transform: verExcluidos ? "rotate(180deg)" : undefined }} />
          </button>

          {verExcluidos && excluidos.map((t) => (
            <div key={t.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 0 0 2px" }}>
              <div style={{ flex: 1, minWidth: 0, fontSize: 16, lineHeight: 1.35 }}>
                <span style={{ display: "block", fontWeight: 600, overflowWrap: "anywhere" }}>{t.nome}</span>
                <span style={est.dica}>{resumoTreino(t.texto)}</span>
              </div>
              <button style={{ ...est.ghost, flexShrink: 0 }} aria-label={`Trazer de volta: ${t.nome}`} onClick={() => trazer(t)}>
                Trazer de volta
              </button>
            </div>
          ))}
        </section>
      )}

      {salvoAberto && (
        <ModalTreino
          titulo={salvoAberto.nome.trim() || "Sem nome"}
          subtitulo={
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <i style={{ width: 10, height: 10, borderRadius: 3, background: corGrupo(grupoDe(salvoAberto.cat)) }} />
              {grupoDe(salvoAberto.cat).rot}
              {rotuloCat(salvoAberto.cat) !== grupoDe(salvoAberto.cat).rot && ` · ${rotuloCat(salvoAberto.cat)}`}
            </span>
          }
          exercicios={exercicios}
          texto={salvoAberto.texto}
          onChange={(t) => upSalvo(salvoAberto.id, { texto: t })}
          onFechar={() => setAberto(null)}
          dia={hoje}
          setDia={setDia}
          tipoPadrao={grupoDe(salvoAberto.cat).tipo}
          diaFeitos="hoje"
          data={hojeIso}
        />
      )}
    </>
  );
}

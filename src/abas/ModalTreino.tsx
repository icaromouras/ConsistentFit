import { useEffect, useMemo, useRef, useState } from "react";
import type { Exercicio } from "../types";
import { FONTE, diaMes } from "../temas";
import { useTema } from "../tema-ctx";
import { areaDaLinha, rotuloArea, tipoDaArea } from "../areas";
import {
  anunciosDeSubgrupo, chaveNome, ehItem, ehLinhaCabecalho, indiceDoCatalogo, nomesDoTreino,
  partesDaLinha, partirSubgrupo, progresso,
} from "../treino-texto";
import { useAoSair } from "../ganchos";
import FotosExercicio from "./FotosExercicio";

interface Props {
  titulo: string;
  subtitulo?: React.ReactNode;
  texto: string;
  /** catálogo, para a observação de execução e a carga de cada exercício */
  exercicios?: Exercicio[];
  onChange: (t: string) => void;
  onFechar: () => void;
  /** exercícios já feitos (nomes normalizados); ausente = sem marcação de feito */
  feitos?: string[];
  onFeitos?: (nomes: string[]) => void;
  /** grava a carga no catálogo */
  onCarga?: (id: string, carga: string | undefined) => void;
  /** altera o exercício no catálogo — usado para apagar uma foto da execução */
  upEx?: (id: string, patch: Partial<Exercicio>) => void;
  /** guarda uma foto de execução; devolve mensagem de erro, ou null se entrou */
  addFoto?: (id: string, foto: string) => Promise<string | null>;
  /** a que dia as marcações pertencem, quando não é óbvio pelo título (ex: "hoje") */
  diaFeitos?: string;
}

const SEGURAR_MS = 450;
const TOLERANCIA_PX = 12; // arrastar mais que isso é rolagem, não "segurar"

export default function ModalTreino({
  titulo, subtitulo, texto, exercicios = [], onChange, onFechar,
  feitos, onFeitos, onCarga, upEx, addFoto, diaFeitos,
}: Props) {
  const { C, est, tema, cor } = useTema();
  const [editando, setEditando] = useState(!texto.trim());
  const [detalheId, setDetalheId] = useState<string | null>(null);
  const [cargaEdit, setCargaEdit] = useState<{ id: string; valor: string } | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inicioRef = useRef<{ x: number; y: number } | null>(null);
  const segurou = useRef(false); // este toque já abriu a ficha: soltar o dedo não conta como outro

  const marcavel = !!feitos && !!onFeitos;
  const marcados = new Set(feitos ?? []);

  // lido do catálogo a cada render: o exercício muda enquanto a ficha está aberta
  const detalhe = detalheId ? exercicios.find((e) => e.id === detalheId) ?? null : null;
  const fotosNaFicha = !!addFoto && !!upEx;

  // ref para o handler de teclado ler o estado atual sem re-registrar o listener
  const detalheRef = useRef(detalheId);
  useEffect(() => {
    detalheRef.current = detalheId;
  }, [detalheId]);

  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      // Escape fecha primeiro a caixa de detalhe; só depois o modal
      if (detalheRef.current) setDetalheId(null);
      else onFechar();
    };
    document.addEventListener("keydown", aoTeclar);
    // trava a rolagem do fundo enquanto o modal está aberto
    const overflowAntes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", aoTeclar);
      document.body.style.overflow = overflowAntes;
    };
  }, [onFechar]);

  const cancelarSegurar = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
    inicioRef.current = null;
  };
  useEffect(() => cancelarSegurar, []);

  const iniciarSegurar = (e: React.PointerEvent, ex: Exercicio) => {
    cancelarSegurar();
    inicioRef.current = { x: e.clientX, y: e.clientY };
    timerRef.current = setTimeout(() => {
      segurou.current = true;
      setDetalheId(ex.id);
      navigator.vibrate?.(15);
      cancelarSegurar();
    }, SEGURAR_MS);
  };
  const moverSegurar = (e: React.PointerEvent) => {
    const ini = inicioRef.current;
    if (ini && Math.hypot(e.clientX - ini.x, e.clientY - ini.y) > TOLERANCIA_PX) cancelarSegurar();
  };

  const acharExercicio = useMemo(() => indiceDoCatalogo(exercicios), [exercicios]);

  const alternarFeito = (nome: string) => {
    if (!onFeitos || segurou.current) return;
    const k = chaveNome(nome);
    if (!k) return;
    navigator.vibrate?.(8);
    onFeitos(marcados.has(k) ? (feitos ?? []).filter((n) => n !== k) : [...(feitos ?? []), k]);
  };

  /** Desmarca só os exercícios deste treino: o dia pode ter outros. */
  const desmarcarTudo = () => {
    const daqui = new Set(nomesDoTreino(texto));
    onFeitos?.((feitos ?? []).filter((n) => !daqui.has(n)));
  };

  /* O peso digitado vale mesmo sem o "ok": é gravado ao passar para outro
     exercício, ao fechar o treino e quando o app vai para segundo plano. */
  const guardarCargaDigitada = () => {
    if (!cargaEdit) return;
    const valor = cargaEdit.valor.trim();
    const antes = exercicios.find((e) => e.id === cargaEdit.id)?.carga?.trim() ?? "";
    if (valor !== antes) onCarga?.(cargaEdit.id, valor || undefined);
  };
  useAoSair(guardarCargaDigitada);
  const abrirCarga = (ex: Exercicio) => {
    guardarCargaDigitada();
    setCargaEdit({ id: ex.id, valor: ex.carga || "" });
  };
  /** O "ok" grava mesmo sem mudança: confirma que hoje o peso foi o mesmo. */
  const confirmarCarga = () => {
    if (cargaEdit) onCarga?.(cargaEdit.id, cargaEdit.valor.trim() || undefined);
    setCargaEdit(null);
  };

  const linhas = texto.split("\n");
  const subgrupos = anunciosDeSubgrupo(linhas);
  const conta = progresso(texto, feitos ?? []);
  /** tem algo para ver ao segurar: observação escrita ou foto da execução */
  const temDetalhe = (ex: Exercicio | undefined) => !!ex?.obs?.trim() || !!ex?.fotos?.length;
  const temAlgumDetalhe = !editando && linhas.some(
    (l) => ehItem(l) && temDetalhe(acharExercicio(partesDaLinha(l).nome))
  );

  const visualizacao = (
    <div style={{ flex: 1, minHeight: 0, overflowY: "auto", background: C.panel, border: `1px solid ${C.line}`, borderRadius: tema.raioP + 2, padding: "6px 16px 16px" }}>
      {linhas.map((linha, i) => {
        const t = linha.trim();
        if (!t) return <div key={i} style={{ height: 8 }} />;

        const area = areaDaLinha(linha);
        if (area || ehLinhaCabecalho(linha)) {
          const tipoArea = area ? tipoDaArea(area.id) : null;
          const corArea = area ? (tipoArea ? cor(tipoArea) : C.soft) : C.soft;
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, margin: "18px 0 8px" }}>
              <i style={{ width: 10, height: 10, borderRadius: 3, background: corArea, display: "inline-block", flexShrink: 0 }} />
              <span style={{ fontFamily: FONTE.mono, fontSize: 12, fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: C.ink }}>
                {area ? area.rot : t}
              </span>
              <span style={{ flex: 1, borderTop: `1px solid ${C.line}` }} />
            </div>
          );
        }

        if (ehItem(linha)) {
          const { nome, detalhe: det } = partesDaLinha(linha);
          // "---" escrito à mão é um traço de separação, não um exercício
          if (!nome) return <hr key={i} style={{ border: "none", borderTop: `1px solid ${C.line}`, margin: "10px 0" }} />;
          // o subgrupo vira subtítulo da seção; o nome aparece sem o colchete.
          // As comparações seguem no nome inteiro, que é o que casa com o catálogo.
          const visivel = partirSubgrupo(nome).nome;
          const ex = acharExercicio(nome);
          const feito = marcados.has(chaveNome(nome));
          const editandoCarga = !!ex && cargaEdit?.id === ex.id;
          const anuncio = subgrupos[i];
          return (
            <div key={i} style={{ padding: "7px 0", borderBottom: `1px solid ${C.deep}` }}>
              {anuncio && (
                <div style={{ ...est.eyebrow, fontSize: 9.5, letterSpacing: "0.12em", margin: "4px 0 6px", color: C.soft }}>
                  {anuncio}
                </div>
              )}
              <div
                style={{
                  display: "flex", alignItems: "baseline", gap: 10,
                  ...(ex && {
                    userSelect: "none" as const,
                    WebkitUserSelect: "none" as const,
                    WebkitTouchCallout: "none",
                    touchAction: "pan-y" as const,
                  }),
                }}
                {...(ex && {
                  onPointerDown: (e: React.PointerEvent) => iniciarSegurar(e, ex),
                  onPointerMove: moverSegurar,
                  onPointerUp: cancelarSegurar,
                  onPointerLeave: cancelarSegurar,
                  onPointerCancel: cancelarSegurar,
                  onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
                })}
              >
                {marcavel && (
                  <button
                    onClick={() => alternarFeito(nome)}
                    aria-pressed={feito}
                    aria-label={`${feito ? "Desmarcar" : "Marcar como feito"}: ${visivel}`}
                    style={{
                      flexShrink: 0, width: 24, height: 24, alignSelf: "center", cursor: "pointer",
                      borderRadius: Math.max(4, tema.raioP - 3),
                      border: `1.5px solid ${feito ? C.ink : C.line}`,
                      background: feito ? C.ink : "transparent",
                      color: C.paper, fontSize: 14, lineHeight: 1,
                      display: "flex", alignItems: "center", justifyContent: "center", padding: 0,
                    }}
                  >
                    {feito ? "✓" : ""}
                  </button>
                )}

                {/* séries compridas descem para baixo do nome, em vez de espremê-lo */}
                <span style={{ flex: 1, minWidth: 0, display: "flex", flexWrap: "wrap", alignItems: "baseline", columnGap: 10 }}>
                <span
                  onClick={marcavel ? () => alternarFeito(nome) : undefined}
                  style={{
                    flex: "1 1 55%", minWidth: 0, overflowWrap: "anywhere", fontSize: 15, lineHeight: 1.45,
                    color: feito ? C.soft : C.ink,
                    textDecoration: feito ? "line-through" : "none",
                    cursor: marcavel ? "pointer" : ex ? "pointer" : "default",
                  }}
                >
                  {visivel}
                  {temDetalhe(ex) && (
                    <span aria-hidden style={{ ...est.num, fontSize: 10, color: C.soft, marginLeft: 6, border: `1px solid ${C.line}`, borderRadius: "50%", width: 15, height: 15, display: "inline-flex", alignItems: "center", justifyContent: "center", verticalAlign: "2px" }}>
                      i
                    </span>
                  )}
                </span>

                {det && (
                  <span style={{ ...est.num, fontSize: 13, lineHeight: 1.45, color: C.soft, overflowWrap: "anywhere" }}>{det}</span>
                )}
                </span>
              </div>

              {ex && onCarga && (
                <div style={{ marginLeft: marcavel ? 34 : 0, marginTop: 3 }}>
                  {editandoCarga ? (
                    <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                      <input
                        value={cargaEdit.valor}
                        autoFocus
                        onChange={(e) => setCargaEdit({ id: ex.id, valor: e.target.value })}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") confirmarCarga();
                          if (e.key === "Escape") { e.stopPropagation(); setCargaEdit(null); }
                        }}
                        placeholder="ex: 20 kg, placa 5"
                        aria-label={`Peso de ${visivel}`}
                        style={{ ...est.input, padding: "7px 9px", fontSize: 14, maxWidth: 200 }}
                      />
                      <button style={{ ...est.ghost, padding: "7px 11px", color: C.ink, borderColor: C.ink }} onClick={confirmarCarga}>
                        ok
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => abrirCarga(ex)}
                      aria-label={ex.carga ? `Mudar o peso de ${visivel}` : `Anotar o peso de ${visivel}`}
                      style={{
                        ...est.num, fontSize: 11, cursor: "pointer",
                        padding: "3px 8px", borderRadius: Math.max(3, tema.raioP - 3),
                        border: `1px ${ex.carga ? "solid" : "dashed"} ${C.line}`,
                        background: "transparent", color: ex.carga ? C.ink : C.soft,
                      }}
                    >
                      {ex.carga ? ex.carga : "+ peso"}
                      {ex.carga && ex.cargaEm && (
                        <span style={{ color: C.soft, marginLeft: 6 }}>{diaMes(ex.cargaEm)}</span>
                      )}
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        }

        return (
          <p key={i} style={{ margin: "6px 0", fontSize: 15, lineHeight: 1.55, color: C.ink }}>
            {linha}
          </p>
        );
      })}
    </div>
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Treino de ${titulo}`}
      onPointerDownCapture={() => { segurou.current = false; }}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 50,
        background: C.paper,
        display: "flex",
        flexDirection: "column",
        // respeita o recorte da tela (notch e barra inferior)
        padding: "max(16px, env(safe-area-inset-top)) max(16px, env(safe-area-inset-right)) max(16px, env(safe-area-inset-bottom)) max(16px, env(safe-area-inset-left))",
      }}
    >
      <div style={{ maxWidth: 620, width: "100%", margin: "0 auto", display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10, marginBottom: 14 }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 20, fontWeight: 700, letterSpacing: "-0.02em", color: C.ink }}>{titulo}</div>
            {subtitulo && <div style={{ marginTop: 4 }}>{subtitulo}</div>}
          </div>
          <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
            <button
              onClick={() => { guardarCargaDigitada(); setCargaEdit(null); setEditando((e) => !e); }}
              aria-pressed={editando}
              style={{ ...est.ghost, padding: "10px 12px", fontSize: 11 }}
            >
              {editando ? "ver" : "editar"}
            </button>
            <button
              onClick={onFechar}
              aria-label="Fechar"
              style={{
                padding: "10px 16px",
                borderRadius: tema.raioP,
                border: "none",
                background: C.ink,
                color: C.paper,
                fontFamily: FONTE.mono,
                fontSize: 12,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                cursor: "pointer",
              }}
            >
              Fechar
            </button>
          </div>
        </div>

        {/* barra de progresso do treino: quanto já foi feito */}
        {marcavel && !editando && conta.total > 0 && (
          // minHeight reserva o espaço do botão "limpar": sem isso a lista pula ao marcar o primeiro
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10, minHeight: 30 }}>
            <div style={{ flex: 1, height: 6, borderRadius: 3, background: C.deep, overflow: "hidden" }}>
              <div
                style={{
                  width: `${(conta.feitos / conta.total) * 100}%`, height: "100%",
                  background: C.ink, borderRadius: 3, transition: "width 140ms ease-out",
                }}
              />
            </div>
            <span style={{ ...est.num, fontSize: 11, color: C.soft, flexShrink: 0 }}>
              {conta.feitos}/{conta.total} feitos{diaFeitos ? ` ${diaFeitos}` : ""}
            </span>
            {conta.feitos > 0 && (
              <button
                onClick={desmarcarTudo}
                style={{ ...est.ghost, padding: "5px 9px", fontSize: 9 }}
              >
                limpar
              </button>
            )}
          </div>
        )}

        {editando ? (
          <textarea
            value={texto}
            onChange={(e) => onChange(e.target.value)}
            autoFocus={!texto.trim()}
            placeholder="Descreva o treino"
            style={{
              ...est.area,
              flex: 1,
              minHeight: 0,
              resize: "none",
              // 16px evita o zoom automático do iOS ao focar o campo
              fontSize: 16,
              lineHeight: 1.7,
              padding: 16,
            }}
          />
        ) : (
          visualizacao
        )}

        <p style={{ ...est.eyebrow, fontSize: 9, textAlign: "center", margin: "10px 0 0", lineHeight: 1.6 }}>
          {editando
            ? "o que você escrever aqui é salvo automaticamente"
            : [
                // marcar é auto-explicativo pela caixinha; a dica cobre o que não é óbvio
                onCarga ? "toque no peso para anotar a carga" : null,
                temAlgumDetalhe ? "segure um exercício com ⓘ para ver como executar" : null,
              ].filter(Boolean).join(" · ") || "toque em editar para alterar o treino"}
        </p>
      </div>

      {detalhe && (
        <div
          // ao soltar o dedo que segurou o exercício, o clique cai neste fundo:
          // sem conferir, fecharia a ficha que acabou de abrir
          onClick={(e) => { if (e.target === e.currentTarget && !segurou.current) setDetalheId(null); }}
          style={{
            position: "absolute", inset: 0, zIndex: 10,
            background: "rgba(0,0,0,0.45)",
            display: "flex", alignItems: "flex-end", justifyContent: "center",
          }}
        >
          <div
            role="dialog"
            aria-label={`Execução de ${partirSubgrupo(detalhe.nome).nome}`}
            style={{
              width: "100%", maxWidth: 620, background: C.panel,
              maxHeight: "88%", overflowY: "auto", overscrollBehavior: "contain",
              borderRadius: `${tema.raio + 4}px ${tema.raio + 4}px 0 0`,
              border: `1px solid ${C.line}`, borderBottom: "none",
              padding: `18px 20px max(20px, env(safe-area-inset-bottom))`,
              boxShadow: "0 -8px 30px rgba(0,0,0,0.25)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
              <i style={{ width: 10, height: 10, borderRadius: 3, flexShrink: 0, display: "inline-block", background: tipoDaArea(detalhe.area) ? cor(tipoDaArea(detalhe.area)!) : C.soft }} />
              <span style={{ ...est.eyebrow, fontSize: 10 }}>
                {rotuloArea(detalhe.area)}
                {partirSubgrupo(detalhe.nome).grupo && ` · ${partirSubgrupo(detalhe.nome).grupo}`}
              </span>
            </div>
            <div style={{ fontSize: 19, fontWeight: 700, letterSpacing: "-0.02em", color: C.ink, marginBottom: 10 }}>
              {partirSubgrupo(detalhe.nome).nome}
            </div>

            {detalhe.carga && (
              <div style={{ ...est.num, fontSize: 14, color: C.ink, marginBottom: 10 }}>
                Última carga: {detalhe.carga}
                {detalhe.cargaEm && <span style={{ color: C.soft }}> · {diaMes(detalhe.cargaEm)}</span>}
              </div>
            )}

            {detalhe.obs?.trim() ? (
              <p style={{ margin: 0, fontSize: 15, lineHeight: 1.65, color: C.ink, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{detalhe.obs}</p>
            ) : (
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: C.soft }}>
                {detalhe.fotos?.length
                  ? "Sem observação escrita — a foto abaixo é o lembrete."
                  : fotosNaFicha
                    ? "Sem observação de execução. Guarde uma foto aqui mesmo, ou escreva a observação em Treinos → Exercícios."
                    : "Sem observação de execução. Você pode escrever uma em Treinos → Exercícios."}
              </p>
            )}

            {/* a foto entra aqui mesmo: é na frente do aparelho que dá vontade de registrar o ajuste */}
            {fotosNaFicha && (
              <div style={{ marginTop: 14 }}>
                <FotosExercicio ex={detalhe} addFoto={addFoto!} upEx={upEx!} lado={88} />
              </div>
            )}

            <button
              onClick={() => setDetalheId(null)}
              style={{ ...est.ghost, width: "100%", marginTop: 16, padding: "11px" }}
            >
              fechar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

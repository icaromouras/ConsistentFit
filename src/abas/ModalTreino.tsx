import { useEffect, useMemo, useRef, useState } from "react";
import type { DiaInfo, Exercicio, Tipo } from "../types";
import { ROTULO_TIPO, diaMes } from "../temas";
import { useTema } from "../tema-ctx";
import { areaDaLinha, rotuloArea, tipoDaArea, tiposDoTreino } from "../areas";
import {
  anunciosDeSubgrupo, chaveNome, ehItem, ehLinhaCabecalho, indiceDoCatalogo, nomesDoTreino,
  partesDaLinha, partirSubgrupo, progresso,
} from "../treino-texto";
import { useAoSair, useTelaAcesa } from "../ganchos";
import Icone from "../Icone";
import FotosExercicio from "./FotosExercicio";
import ImagensExecucao from "./ImagensExecucao";

interface Props {
  titulo: string;
  subtitulo?: React.ReactNode;
  texto: string;
  /** catálogo, para a observação de execução e a carga de cada exercício */
  exercicios?: Exercicio[];
  onChange: (t: string) => void;
  onFechar: () => void;
  /** o dia a que pertencem as marcações de feito */
  dia: DiaInfo;
  setDia: (patch: Partial<DiaInfo>) => void;
  /** o que marcar no dia se nem o texto nem o catálogo disserem o tipo do treino */
  tipoPadrao?: Tipo | null;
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
  dia, setDia, tipoPadrao, onCarga, upEx, addFoto, diaFeitos,
}: Props) {
  const { C, est, tema, cor, primario } = useTema();
  const [editando, setEditando] = useState(!texto.trim());
  const [detalheId, setDetalheId] = useState<string | null>(null);
  const [cargaEdit, setCargaEdit] = useState<{ id: string; valor: string } | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inicioRef = useRef<{ x: number; y: number } | null>(null);
  const segurou = useRef(false); // este toque já abriu a ficha: soltar o dedo não conta como outro

  const feitos = dia.feitos ?? [];
  const marcados = new Set(feitos);
  const conta = progresso(texto, feitos);
  const completo = conta.total > 0 && conta.feitos === conta.total;
  /** os tipos que esta tela marcou sozinha no dia: desmarcar um exercício os desfaz */
  const [marcouDia, setMarcouDia] = useState<Tipo[]>([]);
  // terminado o treino, o celular volta a apagar a tela como sempre
  useTelaAcesa(!completo);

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

  /** Segurar o dedo abre a execução; as propriedades vão em cada pedaço do exercício que responde a isso. */
  const segurar = (ex: Exercicio | undefined): React.HTMLAttributes<HTMLElement> => ex ? {
    onPointerDown: (e) => iniciarSegurar(e, ex),
    onPointerMove: moverSegurar,
    onPointerUp: cancelarSegurar,
    onPointerLeave: cancelarSegurar,
    onPointerCancel: cancelarSegurar,
    onContextMenu: (e) => e.preventDefault(),
  } : {};

  const acharExercicio = useMemo(() => indiceDoCatalogo(exercicios), [exercicios]);

  /**
   * Grava as marcações e, com o último exercício feito, marca também o dia. Se a
   * pessoa voltar atrás, sai do dia só o que esta tela tinha marcado.
   */
  const gravarFeitos = (novos: string[]) => {
    const { total, feitos: n } = progresso(texto, novos);
    const patch: Partial<DiaInfo> = { feitos: novos };
    if (n === total && !completo) {
      const doTreino = tiposDoTreino(texto, acharExercicio);
      const tipos = doTreino.length || !tipoPadrao ? doTreino : [tipoPadrao];
      const faltavam = tipos.filter((t) => !dia[t]);
      for (const t of faltavam) patch[t] = true;
      setMarcouDia(faltavam);
    } else if (n < total && marcouDia.length) {
      for (const t of marcouDia) patch[t] = undefined;
      setMarcouDia([]);
    }
    setDia(patch);
  };

  const alternarFeito = (nome: string) => {
    if (segurou.current) return;
    const k = chaveNome(nome);
    if (!k) return;
    navigator.vibrate?.(8);
    gravarFeitos(marcados.has(k) ? feitos.filter((n) => n !== k) : [...feitos, k]);
  };

  /** Desmarca só os exercícios deste treino: o dia pode ter outros. */
  const desmarcarTudo = () => {
    const daqui = new Set(nomesDoTreino(texto));
    gravarFeitos(feitos.filter((n) => !daqui.has(n)));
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
  /** tem algo para ver na execução: observação escrita ou imagem */
  const temDetalhe = (ex: Exercicio | undefined) => !!ex?.obs?.trim() || !!ex?.fotos?.length || !!ex?.modelo;
  const temCadastrado = linhas.some((l) => ehItem(l) && acharExercicio(partesDaLinha(l).nome));

  const peso = (ex: Exercicio, visivel: string) =>
    cargaEdit?.id === ex.id ? (
      <span style={{ display: "flex", flex: "1 1 170px", gap: 8 }}>
        <input
          value={cargaEdit.valor}
          autoFocus
          onChange={(e) => setCargaEdit({ id: ex.id, valor: e.target.value })}
          onKeyDown={(e) => {
            if (e.key === "Enter") confirmarCarga();
            if (e.key === "Escape") { e.stopPropagation(); setCargaEdit(null); }
          }}
          placeholder="ex: 20 kg"
          aria-label={`Peso de ${visivel}`}
          style={{ ...est.input, minHeight: 44, minWidth: 0 }}
        />
        <button style={{ ...primario(), minHeight: 44 }} onClick={confirmarCarga}>ok</button>
      </span>
    ) : (
      <button
        className="toque"
        onClick={() => abrirCarga(ex)}
        aria-label={ex.carga ? `Mudar o peso de ${visivel}` : `Anotar o peso de ${visivel}`}
        style={{
          "--folga": "-6px -10px", display: "flex", alignItems: "center", gap: 6, minHeight: 32, maxWidth: "100%", marginLeft: "auto",
          padding: "4px 10px", borderRadius: Math.max(3, tema.raioP - 2), textAlign: "left",
          border: `1px ${ex.carga ? "solid" : "dashed"} ${C.borda}`, background: "transparent", color: C.ink,
          fontSize: 14, lineHeight: 1.3,
        } as React.CSSProperties}
      >
        {ex.carga ? (
          <>
            <span style={{ ...est.num, overflowWrap: "anywhere" }}>{ex.carga}</span>
            {ex.cargaEm && <span style={{ color: C.soft, fontSize: 13, whiteSpace: "nowrap" }}>{diaMes(ex.cargaEm)}</span>}
          </>
        ) : (
          <><Icone nome="mais" tam={15} />peso</>
        )}
      </button>
    );

  const visualizacao = (
    <>
      {linhas.map((linha, i) => {
        const t = linha.trim();
        if (!t) return <div key={i} style={{ height: 8 }} />;

        const area = areaDaLinha(linha);
        if (area || ehLinhaCabecalho(linha)) {
          const tipoArea = area && tipoDaArea(area.id);
          return (
            <h3 key={i} style={{ ...est.eyebrow, fontSize: 14, fontWeight: 600, color: C.ink, display: "flex", alignItems: "center", gap: 8, margin: "20px 0 4px" }}>
              <i style={{ width: 12, height: 12, borderRadius: 3, background: tipoArea ? cor(tipoArea) : C.soft, flexShrink: 0 }} />
              {area ? area.rot : t}
              <i style={{ flex: 1, borderTop: `1px solid ${C.line}` }} />
            </h3>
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
          const alternar = () => alternarFeito(nome);
          const parado: React.CSSProperties = ex
            ? { userSelect: "none", WebkitUserSelect: "none", WebkitTouchCallout: "none", touchAction: "pan-y" }
            : {};
          return (
            <div key={i} style={{ padding: "10px 0", borderBottom: `1px solid ${C.deep}` }}>
              {subgrupos[i] && <div style={{ ...est.eyebrow, margin: "4px 0 8px" }}>{subgrupos[i]}</div>}
              <div style={{ display: "flex", gap: 12 }}>
                <button
                  className="toque"
                  onClick={alternar}
                  {...segurar(ex)}
                  aria-pressed={feito}
                  aria-label={`${feito ? "Desmarcar" : "Marcar como feito"}: ${visivel}`}
                  style={{
                    // a margem esquerda inteira do exercício marca, não só o quadradinho
                    "--folga": "-10px -12px -34px -16px", ...parado,
                    flexShrink: 0, width: 28, height: 28, padding: 0, marginTop: -1,
                    // no máximo 8: mais que isso parece botão de rádio, que só deixa escolher um
                    borderRadius: Math.min(8, Math.max(4, tema.raioP - 2)), border: `2px solid ${feito ? C.ink : C.borda}`,
                    background: feito ? C.ink : "transparent", color: C.onDark, display: "grid", placeItems: "center",
                  } as React.CSSProperties}
                >
                  {feito && <Icone nome="feito" tam={19} traco={3} />}
                </button>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                    <span
                      onClick={alternar}
                      {...segurar(ex)}
                      style={{
                        ...parado, flex: 1, minWidth: 0, overflowWrap: "anywhere", fontSize: 17, lineHeight: 1.4,
                        color: feito ? C.soft : C.ink, textDecoration: feito ? "line-through" : "none",
                        cursor: "pointer",
                      }}
                    >
                      {visivel}
                    </span>
                    {ex && temDetalhe(ex) && (
                      <button
                        className="toque"
                        onClick={() => setDetalheId(ex.id)}
                        aria-label={`Como executar: ${visivel}`}
                        style={{ "--folga": "-10px", flexShrink: 0, padding: 0, border: "none", background: "transparent", color: C.soft } as React.CSSProperties}
                      >
                        <Icone nome="info" tam={24} />
                      </button>
                    )}
                  </div>

                  {(det || (ex && onCarga)) && (
                    // séries compridas e o peso em edição descem para a linha de baixo, em vez de se espremer
                    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px 12px", marginTop: 4 }}>
                      {det && (
                        <span onClick={alternar} {...segurar(ex)} style={{ ...est.num, ...parado, minWidth: 0, fontSize: 15, lineHeight: 1.45, color: feito ? C.soft : C.ink, overflowWrap: "anywhere", cursor: "pointer" }}>
                          {det}
                        </span>
                      )}
                      {ex && onCarga && peso(ex, visivel)}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        }

        return (
          <p key={i} style={{ margin: "8px 0", fontSize: 17, lineHeight: 1.5, color: C.ink }}>
            {linha}
          </p>
        );
      })}

      {temCadastrado && (
        <p style={{ ...est.dica, marginTop: 18 }}>
          Segure o dedo num exercício para ver ou fotografar a execução.
        </p>
      )}
      {conta.feitos > 0 && (
        <button onClick={desmarcarTudo} style={{ ...est.ghost, width: "100%", marginTop: 14 }}>
          Desmarcar tudo
        </button>
      )}
    </>
  );

  // conteúdo centralizado também quando a tela é larga; as margens respeitam o recorte do aparelho
  const faixa: React.CSSProperties = {
    width: "100%", maxWidth: 620, margin: "0 auto",
    paddingLeft: "max(16px, env(safe-area-inset-left))", paddingRight: "max(16px, env(safe-area-inset-right))",
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Treino de ${titulo}`}
      onPointerDownCapture={() => { segurou.current = false; }}
      style={{ position: "fixed", inset: 0, zIndex: 50, background: C.panel, color: C.ink, display: "flex", flexDirection: "column" }}
    >
      <div style={{ background: C.paper, borderBottom: `1px solid ${C.line}`, paddingTop: "max(12px, env(safe-area-inset-top))", paddingBottom: 12 }}>
        <div style={faixa}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
            <div style={{ minWidth: 0 }}>
              <h2 style={{ ...est.titulo, fontSize: 20, lineHeight: 1.2, overflowWrap: "anywhere" }}>{titulo}</h2>
              {subtitulo && <div style={{ ...est.dica, fontSize: 13, marginTop: 3 }}>{subtitulo}</div>}
            </div>
            <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
              <button
                onClick={() => { guardarCargaDigitada(); setCargaEdit(null); setEditando((e) => !e); }}
                aria-pressed={editando}
                style={est.ghost}
              >
                {editando ? "Ver" : "Editar"}
              </button>
              <button onClick={onFechar} style={{ ...primario(), minHeight: 44, fontSize: 15 }}>Fechar</button>
            </div>
          </div>

          {/* quanto do treino já foi feito */}
          {!editando && conta.total > 0 && (
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 10 }}>
              <div style={{ flex: 1, height: 8, borderRadius: 4, background: C.deep, overflow: "hidden" }}>
                <div style={{ width: `${(conta.feitos / conta.total) * 100}%`, height: "100%", background: C.ink, borderRadius: 4, transition: "width 140ms ease-out" }} />
              </div>
              <span role="status" style={{ ...est.dica, color: C.ink, flexShrink: 0 }}>
                {conta.feitos} de {conta.total} feitos{diaFeitos ? ` ${diaFeitos}` : ""}
              </span>
            </div>
          )}
          {!editando && completo && (
            <p role="status" style={{ display: "flex", alignItems: "center", gap: 7, margin: "8px 0 0", fontSize: 15, fontWeight: 600, lineHeight: 1.35 }}>
              <Icone nome="feito" tam={18} traco={3} style={{ flexShrink: 0 }} />
              Treino concluído{marcouDia.length > 0 && `. ${marcouDia.map((t) => ROTULO_TIPO[t]).join(" e ")} ${marcouDia.length > 1 ? "marcados" : "marcado"} no calendário`}
            </p>
          )}
        </div>
      </div>

      {editando ? (
        <div style={{ ...faixa, flex: 1, minHeight: 0, display: "flex", flexDirection: "column", paddingTop: 12, paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}>
          <textarea
            value={texto}
            onChange={(e) => onChange(e.target.value)}
            autoFocus={!texto.trim()}
            placeholder="Descreva o treino"
            aria-label="Texto do treino"
            style={{ ...est.area, flex: 1, minHeight: 0, resize: "none", background: C.paper, lineHeight: 1.7, padding: 14 }}
          />
          <p style={{ ...est.dica, marginTop: 8 }}>O que você escreve aqui é salvo na hora.</p>
        </div>
      ) : (
        <div style={{ flex: 1, minHeight: 0, overflowY: "auto", overscrollBehavior: "contain" }}>
          <div style={{ ...faixa, paddingBottom: "max(24px, calc(env(safe-area-inset-bottom) + 12px))" }}>{visualizacao}</div>
        </div>
      )}

      {detalhe && (
        <div
          // ao soltar o dedo que segurou o exercício, o clique cai neste fundo:
          // sem conferir, fecharia a ficha que acabou de abrir
          onClick={(e) => { if (e.target === e.currentTarget && !segurou.current) setDetalheId(null); }}
          style={{
            position: "absolute", inset: 0, zIndex: 10, background: "rgba(0,0,0,0.5)",
            display: "flex", alignItems: "flex-end", justifyContent: "center",
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Execução de ${partirSubgrupo(detalhe.nome).nome}`}
            style={{
              width: "100%", maxWidth: 620, maxHeight: "88%", background: C.panel, display: "flex", flexDirection: "column",
              borderRadius: `${tema.raio + 4}px ${tema.raio + 4}px 0 0`, boxShadow: "0 -8px 30px rgba(0,0,0,0.25)",
            }}
          >
            <div style={{ overflowY: "auto", overscrollBehavior: "contain", padding: "18px 18px 4px" }}>
              <p style={{ ...est.dica, display: "flex", alignItems: "center", gap: 8 }}>
                <i style={{ width: 12, height: 12, borderRadius: 3, flexShrink: 0, background: tipoDaArea(detalhe.area) ? cor(tipoDaArea(detalhe.area)!) : C.soft }} />
                {rotuloArea(detalhe.area)}
                {partirSubgrupo(detalhe.nome).grupo && ` · ${partirSubgrupo(detalhe.nome).grupo}`}
              </p>
              <h3 style={{ ...est.titulo, fontSize: 21, margin: "4px 0 8px" }}>{partirSubgrupo(detalhe.nome).nome}</h3>

              {detalhe.carga && (
                <p style={{ margin: "0 0 10px", fontSize: 16 }}>
                  Último peso: <span style={est.num}>{detalhe.carga}</span>
                  {detalhe.cargaEm && <span style={{ color: C.soft }}> em {diaMes(detalhe.cargaEm)}</span>}
                </p>
              )}

              {detalhe.modelo && (
                <div style={{ marginBottom: 12 }}>
                  <ImagensExecucao modelo={detalhe.modelo} nome={partirSubgrupo(detalhe.nome).nome} />
                </div>
              )}

              {detalhe.obs?.trim() ? (
                <p style={{ margin: 0, fontSize: 17, lineHeight: 1.55, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{detalhe.obs}</p>
              ) : (
                <p style={{ ...est.dica, fontSize: 15 }}>
                  {detalhe.fotos?.length || detalhe.modelo
                    ? "Sem observação escrita, só a imagem."
                    : fotosNaFicha
                      ? "Sem observação de execução. Guarde uma foto aqui mesmo, ou escreva em Treinos → Exercícios."
                      : "Sem observação de execução. Você pode escrever uma em Treinos → Exercícios."}
                </p>
              )}

              {/* a foto entra aqui mesmo: é na frente do aparelho que dá vontade de registrar o ajuste */}
              {fotosNaFicha && (
                <div style={{ marginTop: 16 }}>
                  <FotosExercicio ex={detalhe} addFoto={addFoto!} upEx={upEx!} lado={96} />
                </div>
              )}
            </div>

            {/* fora da parte que rola: com texto comprido, fechar continua à mão */}
            <div style={{ padding: "12px 18px max(16px, env(safe-area-inset-bottom))" }}>
              <button onClick={() => setDetalheId(null)} style={{ ...est.ghost, width: "100%", minHeight: 48 }}>Fechar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

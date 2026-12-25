import { useCallback, useEffect, useMemo, useState } from "react";
import type { DiaInfo, Exercicio, Tipo } from "../types";
import { ROTULO_TIPO, diaMes } from "../temas";
import { useTema } from "../tema-ctx";
import { useAcoes } from "../acoes-ctx";
import { areaDaLinha, tipoDaArea, tiposDoTreino } from "../areas";
import { cargaNoDia } from "../carga";
import {
  anunciosDeSubgrupo, chaveNome, comMedidaJunta, ehItem, ehLinhaCabecalho, indiceDoCatalogo, nomesDoTreino,
  partesDaLinha, partirSubgrupo, progresso,
} from "../treino-texto";
import { PARADO, useAoSair, useSegurar, useTelaAcesa, useTravarRolagem } from "../ganchos";
import Icone from "../Icone";
import FichaExercicio from "./FichaExercicio";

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
  /** a data desse dia, com que as cargas são anotadas */
  data: string;
  /** o que marcar no dia se nem o texto nem o catálogo disserem o tipo do treino */
  tipoPadrao?: Tipo | null;
  /** a que dia as marcações pertencem, quando não é óbvio pelo título (ex: "hoje") */
  diaFeitos?: string;
}

export default function ModalTreino({
  titulo, subtitulo, texto, exercicios = [], onChange, onFechar,
  dia, setDia, data, tipoPadrao, diaFeitos,
}: Props) {
  const { C, est, tema, cor, primario } = useTema();
  const { anotarCarga, apagarCarga } = useAcoes();
  const [editando, setEditando] = useState(!texto.trim());
  const [detalheId, setDetalheId] = useState<string | null>(null);
  const [cargaEdit, setCargaEdit] = useState<{ id: string; valor: string } | null>(null);
  const { segurar, raiz, segurou } = useSegurar((ex: Exercicio) => abrirFicha(ex));
  useTravarRolagem();

  const feitos = dia.feitos ?? [];
  const marcados = new Set(feitos);
  const conta = progresso(texto, feitos);
  const completo = conta.total > 0 && conta.feitos === conta.total;
  /** os tipos que esta tela marcou sozinha no dia: desmarcar um exercício os desfaz */
  const [marcouDia, setMarcouDia] = useState<Tipo[]>([]);
  // terminado o treino, o celular volta a apagar a tela como sempre
  useTelaAcesa(!completo);

  // lido do catálogo a cada render: o exercício muda enquanto a ficha está aberta
  const detalhe = exercicios.find((e) => e.id === detalheId);

  const fecharFicha = useCallback(() => setDetalheId(null), []);

  useEffect(() => {
    // com a ficha de um exercício aberta, o Escape é dela
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === "Escape") onFechar();
    };
    document.addEventListener("keydown", aoTeclar);
    return () => document.removeEventListener("keydown", aoTeclar);
  }, [onFechar]);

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

  /* O peso digitado vale mesmo sem o "ok": é gravado ao passar para outro exercício,
     ao abrir uma ficha, ao fechar o treino e quando o app vai para segundo plano. */
  const emCargaEdit = exercicios.find((e) => e.id === cargaEdit?.id);
  const guardarCargaDigitada = () => {
    const valor = cargaEdit?.valor.trim();
    // em branco e sem o "ok" é quem começou a trocar o peso e desistiu
    if (!emCargaEdit || !valor || valor === cargaNoDia(emCargaEdit, data)?.carga?.trim()) return;
    anotarCarga(emCargaEdit.id, valor, data);
  };
  useAoSair(guardarCargaDigitada);
  const abrirFicha = (ex: Exercicio) => {
    guardarCargaDigitada();
    setCargaEdit(null); // a ficha pode apagar a anotação que estava sendo mudada
    setDetalheId(ex.id);
  };
  const abrirCarga = (ex: Exercicio) => {
    guardarCargaDigitada();
    setCargaEdit({ id: ex.id, valor: cargaNoDia(ex, data)?.carga ?? "" });
  };
  /** O "ok" grava mesmo sem mudança: confirma que hoje o peso foi o mesmo. Em branco, apaga a anotação. */
  const confirmarCarga = () => {
    const valor = cargaEdit?.valor.trim();
    if (emCargaEdit && valor) anotarCarga(emCargaEdit.id, valor, data);
    else if (emCargaEdit) apagarCarga(emCargaEdit.id, cargaNoDia(emCargaEdit, data)?.em);
    setCargaEdit(null);
  };

  const linhas = texto.split("\n");
  const subgrupos = anunciosDeSubgrupo(linhas);
  /** tem algo para ver na ficha: observação, imagem ou histórico de carga */
  const temDetalhe = (ex: Exercicio) => !!(ex.obs?.trim() || ex.fotos?.length || ex.modelo || ex.carga);
  const temCadastrado = linhas.some((l) => ehItem(l) && acharExercicio(partesDaLinha(l).nome));

  const peso = (ex: Exercicio, visivel: string) => {
    const anotada = cargaNoDia(ex, data);
    return cargaEdit?.id === ex.id ? (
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
        aria-label={anotada ? `Mudar o peso de ${visivel}` : `Anotar o peso de ${visivel}`}
        style={{
          "--folga": "-6px -10px", display: "flex", alignItems: "center", gap: 6, minHeight: 32, maxWidth: "100%", marginLeft: "auto",
          padding: "4px 10px", borderRadius: Math.max(3, tema.raioP - 2), textAlign: "left",
          border: `1px ${anotada ? "solid" : "dashed"} ${C.borda}`, background: "transparent", color: C.ink,
          fontSize: 14, lineHeight: 1.3,
        } as React.CSSProperties}
      >
        {anotada ? (
          <>
            <span style={{ ...est.num, overflowWrap: "anywhere" }}>{anotada.carga}</span>
            {anotada.em && <span style={{ color: C.soft, fontSize: 13, whiteSpace: "nowrap" }}>{diaMes(anotada.em)}</span>}
          </>
        ) : (
          <><Icone nome="mais" tam={15} />peso</>
        )}
      </button>
    );
  };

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
          const parado = ex && PARADO;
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
                        onClick={() => abrirFicha(ex)}
                        aria-label={`Como executar: ${visivel}`}
                        style={{ "--folga": "-10px", flexShrink: 0, padding: 0, border: "none", background: "transparent", color: C.soft } as React.CSSProperties}
                      >
                        <Icone nome="info" tam={24} />
                      </button>
                    )}
                  </div>

                  {(det || ex) && (
                    // séries compridas e o peso em edição descem para a linha de baixo, em vez de se espremer
                    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px 12px", marginTop: 4 }}>
                      {det && (
                        <span onClick={alternar} {...segurar(ex)} style={{ ...est.num, ...parado, minWidth: 0, fontSize: 15, lineHeight: 1.45, color: feito ? C.soft : C.ink, overflowWrap: "anywhere", cursor: "pointer" }}>
                          {comMedidaJunta(det)}
                        </span>
                      )}
                      {ex && peso(ex, visivel)}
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
          Segure o dedo num exercício para ver a execução, as fotos e o histórico de carga.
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
      {...raiz}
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

      {detalhe && <FichaExercicio ex={detalhe} onFechar={fecharFicha} />}
    </div>
  );
}

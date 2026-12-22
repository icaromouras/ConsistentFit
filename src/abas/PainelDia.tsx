import { useRef, useState } from "react";
import type { Agendamento, Cat, DiaInfo, Exercicio, Repet, TreinoSalvo } from "../types";
import { DIA_CURTO, DIA_LONGO, MESES, SEM } from "../temas";
import { useTema } from "../tema-ctx";
import { agendadosNoDia, parseIso, patchRepeticao, repeteNaSemana, uid } from "../dados";
import { GRUPOS, ROT_CAT } from "../categorias";
import { sugerirCategoria, tiposDoTexto } from "../areas";
import { arrumarTexto } from "../montagem";
import { useAcompanhar, useRascunho } from "../ganchos";
import { ehLinhaCabecalho, partesDaLinha, partirSubgrupo, progresso } from "../treino-texto";
import Icone from "../Icone";
import Escolha from "./Escolha";
import ModalTreino from "./ModalTreino";
import MontarTreino from "./MontarTreino";

const ROT_REPET: Record<Repet, string> = {
  nunca: "",
  semanal: "toda semana",
  quinzenal: "a cada 15 dias",
  mensal: "todo mês",
};

/** O treino que está sendo montado e ainda não foi salvo. */
interface Rascunho {
  texto: string;
  repet: Repet;
  diasSemana: number[];
}

interface Props {
  k: string;
  dia: DiaInfo;
  /** todos os agendamentos, não só os do dia: o que está em edição pode deixar de cair nele */
  agendamentos: Agendamento[];
  salvos: TreinoSalvo[];
  exercicios: Exercicio[];
  setDia: (k: string, patch: Partial<DiaInfo>) => void;
  addAg: (a: Agendamento) => void;
  upAg: (id: string, patch: Partial<Agendamento>) => void;
  delAg: (id: string) => void;
  addSalvo: (t: TreinoSalvo) => void;
  upEx: (id: string, patch: Partial<Exercicio>) => void;
  addFoto: (id: string, foto: string) => Promise<string | null>;
}

export default function PainelDia({ k, dia, agendamentos, salvos, exercicios, setDia, addAg, upAg, delAg, addSalvo, upEx, addFoto }: Props) {
  const { C, est, chip, primario, tipos, tema } = useTema();
  const data = parseIso(k);
  const diaDoMes = `${data.getDate()} de ${MESES[data.getMonth()].toLowerCase()}`;

  const [aberto, setAberto] = useState<string | null>(null);

  /* --- montar o treino do dia: um já criado grava a cada toque; um novo fica em
         rascunho, guardado por dia, até ser salvo ou cancelado --- */
  const [alvo, setAlvo] = useState<string | null>(null); // id do agendamento em edição
  const [rascunho, setRascunho] = useRascunho<Rascunho>(`dia:${k}`, (r) => !!r.texto.trim());
  const [semDias, setSemDias] = useState(false); // desmarcou todos os dias da semana e ainda não escolheu outro

  const emEdicao = alvo ? agendamentos.find((a) => a.id === alvo) : undefined;
  const montado: Rascunho = emEdicao ?? rascunho ?? { texto: "", repet: "nunca", diasSemana: [data.getDay()] };
  const { texto, repet } = montado;
  const diasSem = semDias ? [] : montado.diasSemana;
  const montando = !!emEdicao || !!rascunho;

  // o treino em edição continua na tela mesmo que a repetição nova o tire deste dia
  const doDia = agendadosNoDia(agendamentos, k);
  const ags = agendamentos.filter((a) => a === emEdicao || doDia.includes(a));
  const caiNesteDia = emEdicao
    ? doDia.includes(emEdicao)
    : agendadosNoDia([{ id: "", tipos: [], inicio: k, ...montado }], k).length > 0;

  // os tipos (força/core/aeróbico) saem do próprio conteúdo — nada para o usuário marcar
  const setTexto = (v: string) =>
    emEdicao ? upAg(emEdicao.id, { texto: v, tipos: tiposDoTexto(v) }) : setRascunho({ ...montado, texto: v });
  const setRepet = (v: Repet) => {
    setSemDias(false);
    if (emEdicao) upAg(emEdicao.id, patchRepeticao(emEdicao, v, k));
    else setRascunho({ ...montado, repet: v });
  };
  const togDiaSem = (d: number) => {
    const novo = diasSem.includes(d) ? diasSem.filter((x) => x !== d) : [...diasSem, d].sort();
    // sem dia nenhum o treino ficaria guardado sem aparecer em lugar algum: espera a escolha
    setSemDias(novo.length === 0);
    if (novo.length === 0) return;
    if (emEdicao) upAg(emEdicao.id, { diasSemana: novo });
    else setRascunho({ ...montado, diasSemana: novo });
  };

  // ao abrir, o editor vem para o alto da tela; ao guardar, volta ao dia, onde o treino aparece
  const painelRef = useRef<HTMLDivElement>(null);
  const montadorRef = useRef<HTMLDivElement>(null);
  useAcompanhar(montando ? emEdicao?.id ?? "novo" : null, (editor) => (editor ? montadorRef : painelRef).current, true);

  const abrirNovo = () => setRascunho(montado);
  const abrirEdicao = (a: Agendamento) => {
    setSemDias(false);
    setAlvo(a.id); // um rascunho aberto espera guardado e volta depois do "pronto"
  };
  const concluirEdicao = () => {
    if (emEdicao && arrumarTexto(texto) !== texto) setTexto(arrumarTexto(texto));
    setSemDias(false);
    setAlvo(null);
  };
  const cancelarNovo = () => {
    if (texto.trim() && !confirm("Descartar o treino que você está montando?")) return;
    setSemDias(false);
    setRascunho(null);
  };

  const podeSalvar = !!texto.trim() && !(repeteNaSemana(repet) && diasSem.length === 0);
  const salvarNovo = () => {
    if (!podeSalvar) return;
    addAg({ id: uid(), inicio: k, ...montado, texto: arrumarTexto(texto), tipos: tiposDoTexto(texto) });
    setRascunho(null);
  };

  /* --- guardar na biblioteca um treino do dia --- */
  const [salvarId, setSalvarId] = useState<string | null>(null);
  const [nomeSalvar, setNomeSalvar] = useState("");
  const [catSalvar, setCatSalvar] = useState<Cat>("combinado");
  const [salvoMsg, setSalvoMsg] = useState<{ id: string; texto: string } | null>(null);

  /** Categoria provável ao guardar: pelos cabeçalhos; sem eles, pelo tipo do treino. */
  const catSugerida = (a: Agendamento): Cat =>
    sugerirCategoria(a.texto) ?? (a.tipos.length === 1 && a.tipos[0] === "a" ? "aerobico" : "combinado");

  const guardarNaBiblioteca = (a: Agendamento) => {
    if (!nomeSalvar.trim()) return;
    addSalvo({ id: uid(), cat: catSalvar, nome: nomeSalvar.trim(), texto: a.texto });
    setSalvoMsg({ id: a.id, texto: `Guardado em Treinos → ${ROT_CAT[catSalvar]} como "${nomeSalvar.trim()}".` });
    setSalvarId(null);
    setNomeSalvar("");
  };

  /** "Toda semana (ter, sex) · força, core" — null se não há nada a dizer. */
  const meta = (a: Agendamento) => {
    const repete = repeteNaSemana(a.repet)
      ? `${ROT_REPET[a.repet]} (${a.diasSemana.map((d) => DIA_CURTO[d]).join(", ")})`
      : ROT_REPET[a.repet];
    const doTreino = a.tipos.map((t) => tipos.find((x) => x.id === t)!.rot.toLowerCase()).join(", ");
    const partes = [repete, doTreino].filter(Boolean).join(" · ");
    return partes && partes[0].toUpperCase() + partes.slice(1);
  };

  const agAberto = aberto ? doDia.find((a) => a.id === aberto) : undefined;

  // prévia compacta e formatada; a leitura completa acontece ao tocar nela
  const MAX_LINHAS_PREVIA = 6;
  const previaTreino = (a: Agendamento) => {
    const linhas = a.texto.split("\n").filter((l) => l.trim());
    const aMais = linhas.length - MAX_LINHAS_PREVIA;
    const { feitos, total } = progresso(a.texto, dia.feitos ?? []);
    return (
      <button
        onClick={() => setAberto(a.id)}
        aria-label="Abrir treino em tela cheia"
        style={{
          display: "block", width: "100%", textAlign: "left", padding: 12,
          background: C.panel, border: `1px solid ${C.line}`, borderRadius: tema.raioP, color: C.ink,
        }}
      >
        {linhas.slice(0, MAX_LINHAS_PREVIA).map((l, i) => {
          const t = l.trim();
          if (ehLinhaCabecalho(t)) {
            return (
              <span key={i} style={{ ...est.eyebrow, display: "block", fontWeight: 600, margin: i === 0 ? "0 0 2px" : "8px 0 2px" }}>
                {t}
              </span>
            );
          }
          // a prévia é curta: mostra o nome sem o colchete, sem gastar linha com
          // subtítulo de subgrupo — a tela cheia é que separa por subgrupo
          const { nome, detalhe: det } = partesDaLinha(t);
          return (
            <span key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10, fontSize: 15, lineHeight: 1.6 }}>
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{partirSubgrupo(nome).nome}</span>
              {/* séries compridas também se cortam: a prévia não pode empurrar a tela */}
              {det && <span style={{ ...est.num, fontSize: 13, color: C.soft, flexShrink: 0, maxWidth: "45%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{det}</span>}
            </span>
          );
        })}
        {aMais > 0 && (
          <span style={{ ...est.dica, display: "block", marginTop: 2 }}>e mais {aMais} {aMais === 1 ? "linha" : "linhas"}</span>
        )}
        <span style={{ ...primario(), minHeight: 46, marginTop: 10, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
          {feitos === 0 ? "Abrir treino" : feitos < total ? `Continuar (${feitos} de ${total})` : "Treino completo"}
          <Icone nome="direita" tam={18} />
        </span>
      </button>
    );
  };

  const montador = (
    <div ref={montadorRef} className="trazer" style={{ marginTop: 16, borderTop: `1px solid ${C.line}`, paddingTop: 16 }}>
      <h3 style={{ ...est.titulo, fontSize: 17, marginBottom: 10 }}>
        {emEdicao ? "Alterar treino do dia" : "Montar treino do dia"}
      </h3>

      {emEdicao && emEdicao.repet !== "nunca" && (
        <p style={{ ...est.dica, marginBottom: 10 }}>
          Este treino se repete: o que você mudar vale para todos os dias dele.
        </p>
      )}

      <MontarTreino
        texto={texto}
        onTexto={setTexto}
        salvos={salvos}
        exercicios={exercicios}
      />

      <div style={{ marginTop: 14 }}>
        <Escolha rotulo="Repetir" value={repet} onChange={(e) => setRepet(e.target.value as Repet)}>
          <option value="nunca">Só neste dia</option>
          <option value="semanal">Toda semana</option>
          <option value="quinzenal">A cada 15 dias</option>
          <option value="mensal">Todo mês</option>
        </Escolha>
      </div>

      {repeteNaSemana(repet) && (
        <div role="group" aria-label="Dias da semana" style={{ display: "flex", gap: 5, marginTop: 10 }}>
          {SEM.map((rot, d) => {
            const on = diasSem.includes(d);
            return (
              <button key={d} aria-pressed={on} aria-label={DIA_CURTO[d]} onClick={() => togDiaSem(d)}
                style={{
                  flex: 1, minWidth: 0, height: 46, padding: 0, borderRadius: Math.max(3, tema.raioP - 2),
                  border: `1.5px solid ${on ? C.ink : C.borda}`,
                  background: on ? C.ink : "transparent", color: on ? C.onDark : C.ink,
                  fontSize: 15, fontWeight: 600,
                }}>
                {rot}
              </button>
            );
          })}
        </div>
      )}
      {(semDias || !caiNesteDia) && (
        <p role="status" style={{ ...est.dica, marginTop: 8 }}>
          {semDias
            ? "Escolha pelo menos um dia da semana."
            : `Assim ele não aparece ${data.getDay() === 0 || data.getDay() === 6 ? "neste" : "nesta"} ${DIA_LONGO[data.getDay()]}, só nos dias marcados.`}
        </p>
      )}

      {/* preso ao pé da tela enquanto se monta: a lista de exercícios é comprida */}
      <div className="acoes" style={{ background: C.panel, borderTop: `1px solid ${C.line}` }}>
        {emEdicao ? (
          // já gravado a cada toque: aqui só se fecha
          <button onClick={concluirEdicao} style={{ ...primario(), flex: 1 }}>Pronto</button>
        ) : (
          <>
            <button onClick={salvarNovo} disabled={!podeSalvar} aria-label="Salvar treino do dia" style={{ ...primario(podeSalvar), flex: 1 }}>
              Salvar treino
            </button>
            <button style={{ ...est.ghost, minHeight: 48 }} onClick={cancelarNovo}>Cancelar</button>
          </>
        )}
      </div>
    </div>
  );

  return (
    <div ref={painelRef} className="trazer" style={{ ...est.card, marginTop: 16 }}>
      <h2 style={est.titulo}>
        {diaDoMes}<span style={{ color: C.soft, fontWeight: 400 }}>, {DIA_LONGO[data.getDay()]}</span>
      </h2>

      <p style={{ ...est.dica, margin: "10px 0 6px" }}>O que você treinou?</p>
      <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
        {tipos.map((t) => (
          <button key={t.id} style={chip(!!dia[t.id], t.cor)} aria-pressed={!!dia[t.id]}
            onClick={() => setDia(k, { [t.id]: !dia[t.id] })}>
            {t.rot}
          </button>
        ))}
      </div>

      <input
        value={dia.nota || ""}
        onChange={(e) => setDia(k, { nota: e.target.value })}
        placeholder="Anotação (ex: 20 min de esteira)"
        aria-label="Anotação do dia"
        style={est.input}
      />

      {ags.length > 0 && (
        <div style={{ marginTop: 18 }}>
          <h3 style={{ ...est.titulo, fontSize: 17, marginBottom: 8 }}>Treino do dia</h3>
          {ags.map((a) =>
            alvo === a.id ? (
              <div key={a.id}>{montador}</div>
            ) : (
              <div key={a.id} style={{ background: C.agenda, border: `1px solid ${C.line}`, borderRadius: tema.raioP + 2, padding: 10, marginBottom: 10 }}>
                {meta(a) && <p style={{ ...est.dica, color: C.agendaInk, margin: "0 2px 8px" }}>{meta(a)}</p>}
                {previaTreino(a)}

                <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                  <button style={{ ...est.ghost, flex: 1, padding: "8px 4px" }} onClick={() => abrirEdicao(a)}>
                    Alterar
                  </button>
                  <button
                    style={{ ...est.ghost, flex: 1, padding: "8px 4px" }}
                    aria-expanded={salvarId === a.id}
                    onClick={() => {
                      if (salvarId !== a.id) {
                        setCatSalvar(catSugerida(a));
                        setNomeSalvar("");
                      }
                      setSalvoMsg(null);
                      setSalvarId((id) => (id === a.id ? null : a.id));
                    }}
                  >
                    Guardar
                  </button>
                  <button
                    style={{ ...est.ghost, flex: 1, padding: "8px 4px", color: C.perigo }}
                    onClick={() => {
                      const msg = a.repet === "nunca"
                        ? "Excluir este treino?"
                        : "Excluir este treino e todas as repetições?";
                      if (confirm(msg)) delAg(a.id);
                    }}
                  >
                    Excluir
                  </button>
                </div>

                {salvarId === a.id && (
                  <div style={{ marginTop: 10, border: `1px solid ${C.line}`, borderRadius: tema.raioP, padding: 12, background: C.panel }}>
                    <p style={{ ...est.dica, marginBottom: 8 }}>Guardar em Treinos, para usar em outros dias</p>
                    <input
                      value={nomeSalvar}
                      autoFocus
                      onChange={(e) => setNomeSalvar(e.target.value)}
                      placeholder="Nome do treino (ex: Peito 1)"
                      aria-label="Nome do treino"
                      style={{ ...est.input, marginBottom: 10 }}
                    />
                    <Escolha rotulo="Em" value={catSalvar} onChange={(e) => setCatSalvar(e.target.value as Cat)}>
                      {GRUPOS.flatMap((g) => g.cats).map((c) => (
                        <option key={c.id} value={c.id}>{c.rot}</option>
                      ))}
                    </Escolha>
                    <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                      <button
                        onClick={() => guardarNaBiblioteca(a)}
                        aria-label="Guardar na biblioteca de treinos"
                        disabled={!nomeSalvar.trim()}
                        style={{ ...primario(!!nomeSalvar.trim()), flex: 1 }}
                      >
                        Guardar
                      </button>
                      <button style={{ ...est.ghost, minHeight: 48 }} onClick={() => setSalvarId(null)}>Cancelar</button>
                    </div>
                  </div>
                )}

                {salvoMsg?.id === a.id && (
                  <p role="status" style={{ ...est.dica, color: C.ink, display: "flex", gap: 6, margin: "10px 2px 0" }}>
                    <Icone nome="feito" tam={18} />
                    <span>{salvoMsg.texto}</span>
                  </p>
                )}
              </div>
            )
          )}
        </div>
      )}

      {!montando && (
        <button
          style={{ ...est.ghost, width: "100%", minHeight: 48, marginTop: 14, border: `1px dashed ${C.borda}`, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}
          onClick={abrirNovo}
        >
          <Icone nome="mais" tam={18} />
          {ags.length > 0 ? "Montar outro treino" : "Montar treino do dia"}
        </button>
      )}

      {montando && !emEdicao && montador}

      {agAberto && (
        <ModalTreino
          titulo={diaDoMes}
          subtitulo={meta(agAberto)}
          exercicios={exercicios}
          texto={agAberto.texto}
          onChange={(t) => upAg(agAberto.id, { texto: t, tipos: tiposDoTexto(t) })}
          onFechar={() => setAberto(null)}
          feitos={dia.feitos ?? []}
          onFeitos={(nomes) => setDia(k, { feitos: nomes })}
          onCarga={(id, carga) => upEx(id, { carga, cargaEm: carga ? k : undefined })}
          upEx={upEx}
          addFoto={addFoto}
        />
      )}
    </div>
  );
}

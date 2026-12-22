import { useMemo, useRef } from "react";
import type { Agendamento, Dados, DiaInfo, Exercicio, Tipo, TreinoSalvo } from "../types";
import { FONTE, MESES, SEM, fundoTipos } from "../temas";
import { useTema } from "../tema-ctx";
import { agendadosNoDia, iso, treinou } from "../dados";
import { useAcompanhar } from "../ganchos";
import Icone from "../Icone";
import PainelDia from "./PainelDia";
import ResumoMes from "./ResumoMes";

interface Props {
  dados: Dados;
  cursor: { y: number; m: number };
  navegar: (delta: number) => void;
  sel: string | null;
  setSel: (k: string | null) => void;
  setDia: (k: string, patch: Partial<DiaInfo>) => void;
  addAg: (a: Agendamento) => void;
  upAg: (id: string, patch: Partial<Agendamento>) => void;
  delAg: (id: string) => void;
  addSalvo: (t: TreinoSalvo) => void;
  upEx: (id: string, patch: Partial<Exercicio>) => void;
  addFoto: (id: string, foto: string) => Promise<string | null>;
  totais: { f: number; c: number; a: number; dias: number };
  hojeIso: string;
}

export default function Mes({ dados, cursor, navegar, sel, setSel, setDia, addAg, upAg, delAg, addSalvo, upEx, addFoto, totais, hojeIso }: Props) {
  const { C, est, tema, tipos, sobre } = useTema();

  // o painel abre abaixo do calendário; sem isso, em telas baixas nem se percebe que abriu
  const painelRef = useRef<HTMLDivElement>(null);
  useAcompanhar(sel, (k) => (k ? painelRef.current : null));

  const coresDoDia = (v?: DiaInfo): string[] => (v ? tipos.filter((t) => v[t.id]).map((t) => t.cor) : []);

  const grade = useMemo(() => {
    const primeiro = new Date(cursor.y, cursor.m, 1).getDay();
    const qtd = new Date(cursor.y, cursor.m + 1, 0).getDate();
    const cels: (number | null)[] = [];
    for (let i = 0; i < primeiro; i++) cels.push(null);
    for (let d = 1; d <= qtd; d++) cels.push(d);
    return cels;
  }, [cursor]);

  const agendaDoMes = useMemo(() => {
    const marca: Record<string, boolean> = {};
    grade.forEach((d) => {
      if (!d) return;
      const k = iso(cursor.y, cursor.m, d);
      if (agendadosNoDia(dados.agendamentos, k).length > 0) marca[k] = true;
    });
    return marca;
  }, [grade, cursor, dados.agendamentos]);

  const selVal: DiaInfo = sel ? dados.dias[sel] || {} : {};

  return (
    <>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <button style={est.nav} onClick={() => navegar(-1)} aria-label="Mês anterior"><Icone nome="esquerda" /></button>
        <h2 style={{ ...est.titulo, fontSize: 21 }}>
          {MESES[cursor.m]} <span style={{ color: C.soft, fontWeight: 400 }}>{cursor.y}</span>
        </h2>
        <button style={est.nav} onClick={() => navegar(1)} aria-label="Próximo mês"><Icone nome="direita" /></button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 6, marginBottom: 4 }}>
        {SEM.map((d, i) => (
          <div key={i} style={{ ...est.eyebrow, textAlign: "center" }}>{d}</div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 6 }}>
        {grade.map((d, i) => {
          if (!d) return <div key={i} />;
          const k = iso(cursor.y, cursor.m, d);
          const v = dados.dias[k];
          const cores = coresDoDia(v);
          const marcado = cores.length > 0;
          const texto = marcado ? sobre(cores) : { color: C.ink };
          const agendado = agendaDoMes[k];
          const ehHoje = k === hojeIso;
          return (
            <button
              key={i}
              className="cel"
              onClick={() => setSel(sel === k ? null : k)}
              aria-label={[
                `Dia ${d}`,
                ehHoje && "hoje",
                treinou(v) && tipos.filter((t) => v[t.id]).map((t) => t.rot.toLowerCase()).join(" e "),
                agendado && "tem treino",
                (v?.nota || "").trim() && "tem anotação",
              ].filter(Boolean).join(", ")}
              aria-current={ehHoje ? "date" : undefined}
              aria-expanded={sel === k}
              style={{
                position: "relative", overflow: "hidden", display: "grid", placeItems: "center", padding: 0,
                border: marcado ? "none" : `1px solid ${C.line}`, borderRadius: tema.raioP,
                // o anel do dia aberto fica solto da célula: aparece igual sobre qualquer cor
                boxShadow: sel === k ? `0 0 0 2px ${C.paper}, 0 0 0 4px ${C.ink}` : "none",
                background: marcado ? fundoTipos(cores) : agendado ? C.agenda : C.panel,
                fontFamily: FONTE.mono, fontSize: 16, lineHeight: 1, fontWeight: marcado || ehHoje ? 600 : 400,
                ...texto,
              }}
            >
              {/* hoje, com o número num círculo cheio, como no calendário do celular */}
              <span
                style={ehHoje ? {
                  display: "grid", placeItems: "center", width: 30, height: 30,
                  borderRadius: Math.min(15, tema.raioP + 5), background: C.ink, color: C.onDark, textShadow: "none",
                } : undefined}
              >
                {d}
              </span>
              {agendado && (
                <i aria-hidden style={{ position: "absolute", top: 0, right: 0, borderTop: `11px solid ${marcado ? texto.color : C.agendaInk}`, borderLeft: "11px solid transparent" }} />
              )}
              {v && (v.nota || "").trim() && (
                <i aria-hidden style={{ position: "absolute", bottom: 4, left: "calc(50% - 2.5px)", width: 5, height: 5, borderRadius: "50%", background: marcado ? texto.color : C.soft }} />
              )}
            </button>
          );
        })}
      </div>

      <div style={{ ...est.dica, fontSize: 13, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "4px 14px", marginTop: 12 }}>
        <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <i style={{ position: "relative", width: 13, height: 13, borderRadius: 3, overflow: "hidden", background: C.agenda, border: `1px solid ${C.line}` }}>
            <i style={{ position: "absolute", top: 0, right: 0, borderTop: `7px solid ${C.agendaInk}`, borderLeft: "7px solid transparent" }} />
          </i>
          treino do dia
        </span>
        {tipos.map((t) => (
          <span key={t.id} style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <i style={{ width: 12, height: 12, borderRadius: 3, background: t.cor }} /> {t.rot.toLowerCase()}
          </span>
        ))}
      </div>

      {!sel && Object.keys(dados.dias).length === 0 && dados.agendamentos.length === 0 && (
        <p style={{ ...est.dica, fontSize: 15, textAlign: "center", marginTop: 18 }}>
          Toque num dia para marcar o que treinou
          <br />
          ou montar o treino do dia.
        </p>
      )}

      <div ref={painelRef} className="trazer">
        {sel && (
          <PainelDia
            key={sel}
            k={sel}
            dia={selVal}
            agendamentos={dados.agendamentos}
            salvos={dados.salvos}
            exercicios={dados.exercicios}
            setDia={setDia}
            addAg={addAg}
            upAg={upAg}
            delAg={delAg}
            addSalvo={addSalvo}
            upEx={upEx}
            addFoto={addFoto}
          />
        )}
      </div>

      <ResumoMes dados={dados} y={cursor.y} m={cursor.m} hojeIso={hojeIso} />

      <div style={{ ...est.card, marginTop: 12, padding: "12px 16px" }}>
        <p style={{ margin: 0, display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, fontSize: 16 }}>
          Acumulado de {cursor.y}
          <span style={{ whiteSpace: "nowrap" }}><span style={{ ...est.num, fontSize: 20 }}>{totais.dias}</span> {totais.dias === 1 ? "dia" : "dias"}</span>
        </p>
        <p style={{ ...est.dica, display: "flex", flexWrap: "wrap", gap: "2px 16px", marginTop: 4 }}>
          {tipos.map((t) => (
            <span key={t.id} style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <i style={{ width: 10, height: 10, borderRadius: 3, background: t.cor }} />
              {t.rot} <span style={{ ...est.num, color: C.ink }}>{totais[t.id as Tipo]}</span>
            </span>
          ))}
        </p>
      </div>

      <p style={{ ...est.dica, fontSize: 13, textAlign: "center", marginTop: 14 }}>
        Um só tipo já conta como dia treinado.
      </p>
    </>
  );
}

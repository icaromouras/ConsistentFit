import type { Tipo } from "../types";
import { MESES, MES_CURTO, plural } from "../temas";
import { useTema } from "../tema-ctx";
import { parseIso } from "../dados";
import Icone from "../Icone";
import AreaTexto from "./AreaTexto";

/** Dias entre duas datas, sem tropeçar no horário de verão. */
const diasEntre = (a: Date, b: Date) =>
  Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86400000);

export interface TotaisAno {
  f: number; c: number; a: number; dias: number;
  porMes: { f: number; c: number; a: number; dias: number }[];
}

interface Props {
  totais: TotaisAno;
  ano: number;
  hojeIso: string;
  mudarAno: (delta: number) => void;
  metaAno: number;
  setMeta: (n: number) => void;
  anotacoes: string;
  setAnotacoes: (t: string) => void;
}

export default function Ano({ totais, ano, hojeIso, mudarAno, metaAno, setMeta, anotacoes, setAnotacoes }: Props) {
  const { C, est, tipos } = useTema();
  const hoje = parseIso(hojeIso);
  const escala = Math.max(12, ...totais.porMes.map((x) => x.f + x.c + x.a));
  const pct = metaAno > 0 ? Math.min(100, (totais.dias / metaAno) * 100) : 0;

  const corrente = ano === hoje.getFullYear();
  const diasNoAno = diasEntre(new Date(ano, 0, 1), new Date(ano + 1, 0, 1));
  const diasPassados = diasEntre(new Date(ano, 0, 1), hoje) + 1;
  const delta = totais.dias - Math.round((metaAno * diasPassados) / diasNoAno);

  return (
    <>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <button style={est.nav} onClick={() => mudarAno(-1)} aria-label="Ano anterior"><Icone nome="esquerda" /></button>
        <h2 style={{ ...est.titulo, fontSize: 21 }}>{ano}</h2>
        <button style={est.nav} onClick={() => mudarAno(1)} aria-label="Próximo ano"><Icone nome="direita" /></button>
      </div>

      <div style={{ ...est.card, marginBottom: 14 }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "8px 14px" }}>
          <p style={{ margin: 0, display: "flex", alignItems: "baseline", gap: 10 }}>
            <span style={{ ...est.num, fontSize: 42, lineHeight: 1.1 }}>{totais.dias}</span>
            <span style={{ fontSize: 16 }}>{totais.dias === 1 ? "dia treinado" : "dias treinados"}</span>
          </p>
          <label style={{ ...est.dica, display: "flex", alignItems: "center", gap: 8 }}>
            Meta
            <input
              type="number"
              inputMode="numeric"
              min={0}
              value={metaAno || ""}
              placeholder="0"
              onChange={(e) => setMeta(Math.max(0, parseInt(e.target.value, 10) || 0))}
              style={{ ...est.input, ...est.num, width: 76, textAlign: "center" }}
            />
          </label>
        </div>

        {metaAno > 0 && (
          <>
            <div style={{ height: 12, marginTop: 12, background: C.deep, borderRadius: 6, overflow: "hidden" }}>
              <div style={{ width: `${pct}%`, height: "100%", background: C.ink, borderRadius: 6 }} />
            </div>
            <p style={{ ...est.dica, display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: "0 12px", marginTop: 8 }}>
              <span>{Math.round(pct)}% de {metaAno}</span>
              {corrente && (
                <span style={{ color: C.ink, fontWeight: 600 }}>
                  {delta === 0 ? "No ritmo da meta" : `${plural(Math.abs(delta), "dia", "dias")} ${delta > 0 ? "à frente" : "atrás"} do ritmo`}
                </span>
              )}
            </p>
          </>
        )}
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
        {tipos.map((t) => (
          <div key={t.id} style={{ ...est.card, flex: 1, minWidth: 0, padding: 10 }}>
            <div style={{ ...est.num, fontSize: 24, lineHeight: 1.2 }}>{totais[t.id as Tipo]}</div>
            {/* serve também de legenda para as barras logo abaixo */}
            <div style={{ ...est.dica, fontSize: 13, display: "flex", alignItems: "center", gap: 5 }}>
              <i style={{ width: 10, height: 10, borderRadius: 3, background: t.cor, flexShrink: 0 }} />
              {t.rot}
            </div>
          </div>
        ))}
      </div>

      <div style={{ ...est.card, padding: "12px 16px" }}>
        {/* a barra soma os treinos de cada tipo; o número é de dias, e um dia pode ter mais de um tipo */}
        <p style={{ ...est.dica, display: "flex", justifyContent: "space-between", gap: 12, marginBottom: 4 }}>
          <span>Treinos por tipo</span>
          <span>Dias</span>
        </p>
        {totais.porMes.map((v, i) => (
          <div
            key={i}
            role="img"
            aria-label={`${MESES[i]}: ${plural(v.dias, "dia treinado", "dias treinados")}. ${tipos.map((t) => `${t.rot} ${v[t.id as Tipo]}`).join(", ")}`}
            style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 36, borderTop: `1px solid ${C.line}` }}
          >
            <span style={{ width: 32, fontSize: 15 }}>{MES_CURTO[i]}</span>
            <span style={{ flex: 1, display: "flex", gap: 2, height: 16, background: C.deep, borderRadius: 4, overflow: "hidden" }}>
              {tipos.map((t) => v[t.id as Tipo] > 0 && (
                <span key={t.id} style={{ width: `${(v[t.id as Tipo] / escala) * 100}%`, background: t.cor, borderRadius: 2 }} />
              ))}
            </span>
            <span style={{ ...est.num, width: 26, fontSize: 15, textAlign: "right", fontWeight: v.dias ? 600 : 400, color: v.dias ? C.ink : C.soft }}>
              {v.dias}
            </span>
          </div>
        ))}
      </div>

      <label style={{ display: "block", marginTop: 20 }}>
        <span style={{ ...est.titulo, display: "block", marginBottom: 8 }}>Anotações e objetivos</span>
        <AreaTexto
          value={anotacoes}
          onChange={setAnotacoes}
          placeholder={"Ex: 4 treinos por semana, correr 10 km, supino 100 kg"}
          style={est.area}
        />
      </label>
    </>
  );
}

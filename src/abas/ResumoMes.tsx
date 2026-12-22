import { useMemo } from "react";
import type { Dados, Tipo } from "../types";
import { useTema } from "../tema-ctx";
import { MESES } from "../temas";
import { iso, parseIso, treinou } from "../dados";

interface Props {
  dados: Dados;
  y: number;
  m: number;
  hojeIso: string;
}

interface Contagem {
  f: number;
  c: number;
  a: number;
  dias: number;
}

const vazia = (): Contagem => ({ f: 0, c: 0, a: 0, dias: 0 });

/** Soma os dias 1 a `ate` do mês. */
function contar(dados: Dados, y: number, m: number, ate: number): Contagem {
  const t = vazia();
  for (let d = 1; d <= ate; d++) {
    const v = dados.dias[iso(y, m, d)];
    if (!v) continue;
    if (v.f) t.f++;
    if (v.c) t.c++;
    if (v.a) t.a++;
    if (treinou(v)) t.dias++;
  }
  return t;
}

export default function ResumoMes({ dados, y, m, hojeIso }: Props) {
  const { C, est, tipos } = useTema();

  const { atual, comparacao, semanas, sequencia, diasNoMes } = useMemo(() => {
    const diasNoMes = new Date(y, m + 1, 0).getDate();
    const atual = contar(dados, y, m, diasNoMes);

    // o mês corrente ainda não acabou: compara com o mesmo trecho do anterior. Antes
    // disso, treinar todo santo dia aparecia "devendo" até o fim do mês.
    const hoje = parseIso(hojeIso);
    const mesesAteHoje = (y - hoje.getFullYear()) * 12 + m - hoje.getMonth();
    const ant = new Date(y, m - 1, 1);
    const diasNoAnterior = new Date(y, m, 0).getDate();
    const corrente = mesesAteHoje === 0 && hoje.getDate() < diasNoMes;
    const ate = corrente ? Math.min(hoje.getDate(), diasNoAnterior) : diasNoAnterior;
    const comparacao = mesesAteHoje > 0 ? null : {
      delta: (corrente ? contar(dados, y, m, hoje.getDate()) : atual).dias
        - contar(dados, ant.getFullYear(), ant.getMonth(), ate).dias,
      com: MESES[ant.getMonth()].toLowerCase() + (corrente ? ` até o dia ${ate}` : ""),
    };

    // agrupa por semana do mês (linhas do calendário)
    const primeiroDiaSem = new Date(y, m, 1).getDay();
    const totalSemanas = Math.ceil((primeiroDiaSem + diasNoMes) / 7);
    const semanas = Array.from({ length: totalSemanas }, () => ({ treinados: 0, total: 0 }));
    let maior = 0;
    let atualSeq = 0;
    for (let d = 1; d <= diasNoMes; d++) {
      const i = Math.floor((primeiroDiaSem + d - 1) / 7);
      semanas[i].total++;
      if (treinou(dados.dias[iso(y, m, d)])) {
        semanas[i].treinados++;
        atualSeq++;
        maior = Math.max(maior, atualSeq);
      } else {
        atualSeq = 0;
      }
    }
    return { atual, comparacao, semanas, sequencia: maior, diasNoMes };
  }, [dados, y, m, hojeIso]);

  const pct = Math.round((atual.dias / diasNoMes) * 100);
  const escalaSem = Math.max(1, ...semanas.map((s) => s.total));

  return (
    <div style={{ ...est.card, marginTop: 18 }}>
      <div style={{ ...est.eyebrow, marginBottom: 12 }}>Resumo de {MESES[m].toLowerCase()}</div>

      {/* flexWrap: em telas estreitas a comparação desce para a linha de baixo em vez de colidir */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "flex-end", justifyContent: "space-between", marginBottom: 14 }}>
        <div>
          <span style={{ ...est.num, fontSize: 34, lineHeight: 1 }}>{atual.dias}</span>
          <span style={{ ...est.eyebrow, marginLeft: 8, whiteSpace: "nowrap" }}>de {diasNoMes} dias</span>
          <div style={{ ...est.eyebrow, fontSize: 10, marginTop: 4 }}>{pct}% do mês</div>
        </div>
        <div style={{ textAlign: "right", flexGrow: 1 }}>
          {comparacao && (
            <div style={{ fontSize: 13, lineHeight: 1.4, color: comparacao.delta === 0 ? C.soft : comparacao.delta > 0 ? C.forca : C.aero }}>
              {comparacao.delta === 0
                ? `igual a ${comparacao.com}`
                : `${Math.abs(comparacao.delta)} ${comparacao.delta > 0 ? "a mais" : "a menos"} que em ${comparacao.com}`}
            </div>
          )}
          {sequencia > 1 && (
            <div style={{ ...est.eyebrow, fontSize: 10, marginTop: 4 }}>
              melhor sequência: {sequencia} dias
            </div>
          )}
        </div>
      </div>

      <div style={{ display: "flex", gap: 6, alignItems: "flex-end", marginBottom: 6 }}>
        {semanas.map((s, i) => (
          <div key={i} style={{ flex: s.total / escalaSem, minWidth: 0 }}>
            <div
              style={{
                height: 52,
                background: C.deep,
                borderRadius: 5,
                display: "flex",
                alignItems: "flex-end",
                overflow: "hidden",
              }}
              title={`Semana ${i + 1}: ${s.treinados} de ${s.total} dias`}
            >
              <div
                style={{
                  width: "100%",
                  height: `${(s.treinados / s.total) * 100}%`,
                  background: C.ink,
                  borderRadius: 5,
                }}
              />
            </div>
            <div style={{ ...est.num, fontSize: 11, textAlign: "center", marginTop: 5 }}>
              {s.treinados}
              <span style={{ color: C.soft }}>/{s.total}</span>
            </div>
          </div>
        ))}
      </div>
      <div style={{ ...est.eyebrow, fontSize: 9, textAlign: "center", marginBottom: 16 }}>
        dias treinados por semana
      </div>

      <div style={{ display: "flex", gap: 8 }}>
        {tipos.map((t) => (
          <div key={t.id} style={{ flex: 1, borderTop: `3px solid ${t.cor}`, paddingTop: 8 }}>
            <div style={{ ...est.num, fontSize: 20 }}>{atual[t.id as Tipo]}</div>
            <div style={{ ...est.eyebrow, fontSize: 9, marginTop: 2 }}>{t.rot}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

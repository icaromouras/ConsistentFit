import type { Cores, TemaId, Tipo } from "../types";
import { useTema } from "../tema-ctx";
import { FONTE, TEMAS, coresEmUso, corLegivel, fundoTipos } from "../temas";
import Icone from "../Icone";

interface Props {
  temaAtual: TemaId;
  setTema: (t: TemaId) => void;
  cores: Cores;
  setCor: (t: Tipo, cor: string | null) => void;
}

export default function Aparencia({ temaAtual, setTema, cores, setCor }: Props) {
  const { C, est, tipos, tema, sobre } = useTema();
  const personalizadas = (["f", "c", "a"] as Tipo[]).filter((t) => cores[t]);

  return (
    <>
      <h2 style={{ ...est.titulo, marginBottom: 10 }}>Tema</h2>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 28 }}>
        {TEMAS.map((t) => {
          const ativo = t.id === temaAtual;
          const amostra = coresEmUso(t, cores);
          return (
            <button
              key={t.id}
              onClick={() => setTema(t.id)}
              aria-pressed={ativo}
              style={{
                display: "flex", flexDirection: "column", textAlign: "left", padding: 0, overflow: "hidden",
                borderRadius: t.raio, border: `1px solid ${ativo ? C.ink : C.borda}`,
                boxShadow: ativo ? `0 0 0 2px ${C.ink}` : "none", background: t.p.paper,
              }}
            >
              {/* miniatura do tema, desenhada com as cores dele */}
              <span aria-hidden style={{ display: "block", width: "100%", padding: 12 }}>
                <span style={{ display: "block", marginBottom: 8, fontWeight: t.peso, fontSize: 15, color: t.p.ink, letterSpacing: "-0.03em" }}>
                  Consistent<span style={{ color: corLegivel(amostra.a, t.p) }}>Fit</span>
                </span>
                <span style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 4 }}>
                  {[
                    [amostra.f, amostra.c],
                    [],
                    [amostra.a],
                    [amostra.f, amostra.c, amostra.a],
                    [],
                  ].map((cs, i) => (
                    <span
                      key={i}
                      style={{
                        aspectRatio: "1",
                        borderRadius: Math.max(2, t.raioP - 5),
                        background: cs.length ? fundoTipos(cs) : t.p.panel,
                        border: cs.length ? "none" : `1px solid ${t.p.line}`,
                      }}
                    />
                  ))}
                </span>
              </span>

              <span style={{ flex: 1, width: "100%", padding: "9px 12px 11px", background: t.p.panel, borderTop: `1px solid ${t.p.line}` }}>
                <span style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 16, fontWeight: 600, color: t.p.ink }}>
                  {t.nome}
                  {ativo && <Icone nome="feito" tam={20} traco={2.6} />}
                </span>
                <span style={{ display: "block", fontSize: 13, lineHeight: 1.35, color: t.p.soft }}>{t.desc}</span>
              </span>
            </button>
          );
        })}
      </div>

      <h2 style={{ ...est.titulo, marginBottom: 4 }}>Cores dos treinos</h2>
      <p style={{ ...est.dica, marginBottom: 12 }}>
        Toque no quadrado para trocar a cor. Ela vale para o calendário, os gráficos e as legendas.
      </p>

      <div style={{ ...est.card, padding: "4px 16px", marginBottom: 10 }}>
        {tipos.map((t, i) => (
          <div key={t.id} style={{ display: "flex", alignItems: "center", gap: 14, padding: "10px 0", borderTop: i ? `1px solid ${C.line}` : "none" }}>
            <label style={{ width: 48, height: 48, flexShrink: 0, borderRadius: tema.raioP, background: t.cor, border: `1px solid ${C.borda}`, cursor: "pointer" }}>
              <input
                type="color"
                value={t.cor}
                onChange={(e) => setCor(t.id, e.target.value)}
                aria-label={`Cor de ${t.rot}`}
                style={{ display: "block", opacity: 0, width: "100%", height: "100%", cursor: "pointer" }}
              />
            </label>

            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 16, fontWeight: 600 }}>{t.rot}</div>
              <div style={est.dica}>{cores[t.id] ? "Escolhida por você" : "Padrão do tema"}</div>
            </div>

            {cores[t.id] && (
              <button style={est.ghost} aria-label={`Voltar ${t.rot} à cor do tema`} onClick={() => setCor(t.id, null)}>
                Voltar
              </button>
            )}
          </div>
        ))}
      </div>

      {personalizadas.length > 1 && (
        <button style={{ ...est.ghost, width: "100%", marginBottom: 10 }} onClick={() => personalizadas.forEach((t) => setCor(t, null))}>
          Restaurar as cores do tema
        </button>
      )}

      <div style={{ ...est.card, marginTop: 14 }}>
        <p style={{ ...est.dica, marginBottom: 10 }}>
          Um dia pode ter um, dois ou os três tipos: as cores se dividem no quadrado.
        </p>
        <div aria-hidden style={{ display: "flex", gap: 8 }}>
          {[["f"], ["c"], ["a"], ["f", "c"], ["f", "c", "a"]].map((combo, i) => {
            const cs = combo.map((x) => tipos.find((t) => t.id === x)!.cor);
            return (
              <span
                key={i}
                style={{
                  flex: 1, maxWidth: 64, aspectRatio: "1", borderRadius: tema.raioP, background: fundoTipos(cs), ...sobre(cs),
                  fontFamily: FONTE.mono, fontSize: 16, fontWeight: 600, display: "grid", placeItems: "center",
                }}
              >
                {i + 1}
              </span>
            );
          })}
        </div>
      </div>

      <p style={{ ...est.dica, marginTop: 14 }}>
        As cores de cada tema foram escolhidas para quem tem daltonismo também distinguir. Ao trocar, prefira cores bem
        diferentes entre si.
      </p>
    </>
  );
}

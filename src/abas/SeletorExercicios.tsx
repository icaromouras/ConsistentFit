import { useState } from "react";
import type { AreaEx, Exercicio } from "../types";
import { useTema } from "../tema-ctx";
import { AREAS, repartirPorSubgrupo, tipoDaArea } from "../areas";
import { partirSubgrupo } from "../treino-texto";
import Icone from "../Icone";

interface Props {
  exercicios: Exercicio[];
  /** recebe também o botão tocado, para quem precisa mantê-lo no lugar enquanto a tela cresce */
  onEscolher: (e: Exercicio, botao: Element) => void;
  /** ids dos exercícios que já estão no treino sendo montado */
  noTreino: Set<string>;
  /** tira do treino o exercício já adicionado */
  onRemover: (e: Exercicio, botao: Element) => void;
}

/** Sanfona de áreas com os exercícios do catálogo; usada ao agendar e ao montar um treino. */
export default function SeletorExercicios({ exercicios, onEscolher, noTreino, onRemover }: Props) {
  const { C, est, cor, legivel, tema, pilula } = useTema();
  const [areaAberta, setAreaAberta] = useState<AreaEx | null>(null);

  const dentro = (e: Exercicio) => noTreino.has(e.id);

  const chip = (e: Exercicio, corArea: string) => {
    const posto = dentro(e);
    // o subgrupo já é o título da linha: o chip mostra o nome sem o colchete
    const nome = partirSubgrupo(e.nome).nome;
    return (
      <button
        key={e.id}
        title={e.obs || undefined}
        aria-pressed={posto}
        aria-label={`${posto ? "Tirar do treino" : "Adicionar ao treino"}: ${nome}`}
        onClick={(ev) => (posto ? onRemover : onEscolher)(e, ev.currentTarget)}
        style={pilula(posto, corArea)}
      >
        <Icone nome={posto ? "feito" : "mais"} tam={16} traco={posto ? 3 : 2} style={{ color: posto ? legivel(corArea) : C.soft }} />
        {nome}
        {posto && <Icone nome="x" tam={16} style={{ color: C.soft }} />}
      </button>
    );
  };

  const linhaChips = (itens: Exercicio[], corArea: string) => (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>{itens.map((e) => chip(e, corArea))}</div>
  );

  return (
    <div style={{ marginTop: 8, border: `1px solid ${C.line}`, borderRadius: tema.raioP, overflow: "hidden" }}>
      {exercicios.length === 0 && (
        <p style={{ ...est.dica, padding: 12 }}>
          Nenhum exercício cadastrado ainda. Cadastre em Treinos → Exercícios e eles aparecem aqui, para montar o treino com um toque.
        </p>
      )}

      {AREAS.map((area) => {
        const itens = exercicios.filter((e) => e.area === area.id);
        if (itens.length === 0) return null;
        const abertaEsta = areaAberta === area.id;
        const t = tipoDaArea(area.id);
        const corArea = t ? cor(t) : C.soft;
        // quantos desta área já estão no treino: dá para ver com a sanfona fechada
        const postos = itens.filter(dentro).length;
        const { soltos, secoes } = repartirPorSubgrupo(itens);
        return (
          <div key={area.id} style={{ borderBottom: `1px solid ${C.line}` }}>
            <button
              aria-expanded={abertaEsta}
              onClick={() => setAreaAberta(abertaEsta ? null : area.id)}
              style={{
                display: "flex", alignItems: "center", gap: 10, width: "100%", minHeight: 50, padding: "8px 12px",
                border: "none", background: abertaEsta ? C.deep : "transparent", color: C.ink,
                fontSize: 16, fontWeight: 600, lineHeight: 1.25, textAlign: "left",
              }}
            >
              <i style={{ width: 11, height: 11, borderRadius: 3, background: corArea, flexShrink: 0 }} />
              <span style={{ flex: 1 }}>{area.rot}</span>
              {postos > 0 && (
                <span style={{ ...est.num, fontSize: 14, display: "flex", alignItems: "center", gap: 3 }}>
                  {postos} <Icone nome="feito" tam={16} traco={3} />
                </span>
              )}
              <span style={{ ...est.num, fontSize: 14, fontWeight: 400, color: C.soft }}>{itens.length}</span>
              <Icone nome="baixo" tam={18} style={{ color: C.soft, transform: abertaEsta ? "rotate(180deg)" : undefined }} />
            </button>
            {abertaEsta && (
              <div style={{ padding: "12px 12px 14px", display: "flex", flexDirection: "column", gap: 14 }}>
                {soltos.length > 0 && linhaChips(soltos, corArea)}
                {secoes.map((s) => (
                  <div key={s.chave}>
                    <div style={{ ...est.eyebrow, marginBottom: 7 }}>{s.rot}</div>
                    {linhaChips(s.itens, corArea)}
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}

      {exercicios.length > 0 && (
        <p style={{ ...est.dica, padding: "10px 12px" }}>Toque para adicionar. Toque de novo para tirar.</p>
      )}
    </div>
  );
}

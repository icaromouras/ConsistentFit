import { useCallback, useState } from "react";
import type { AreaEx, Exercicio } from "../types";
import { useTema } from "../tema-ctx";
import { AREAS, repartirPorSubgrupo, tipoDaArea } from "../areas";
import { imagemDoApp } from "../biblioteca";
import { partirSubgrupo } from "../treino-texto";
import { PARADO, useFixarSobODedo, useSegurar } from "../ganchos";
import Icone from "../Icone";
import FichaExercicio from "./FichaExercicio";
import FotoImg from "./FotoImg";

interface Props {
  exercicios: Exercicio[];
  /** recebe também o elemento tocado, para quem precisa mantê-lo no lugar enquanto a tela cresce */
  onEscolher: (e: Exercicio, el: Element) => void;
  /** ids dos exercícios que já estão no treino sendo montado */
  noTreino: Set<string>;
  /** tira do treino o exercício já adicionado */
  onRemover: (e: Exercicio, el: Element) => void;
}

const LADO = 56; // da foto, e a altura mínima de cada exercício

/**
 * Sanfona de áreas com os exercícios do catálogo, para montar um treino. Tocar no
 * nome põe ou tira do treino; tocar na foto, ou segurar o dedo, abre a ficha.
 */
export default function SeletorExercicios({ exercicios, onEscolher, noTreino, onRemover }: Props) {
  const { C, est, cor, legivel, tema, pilula } = useTema();
  const [areaAberta, setAreaAberta] = useState<AreaEx | null>(null);
  const [ficha, setFicha] = useState<{ id: string; el: Element } | null>(null);
  const fixar = useFixarSobODedo();

  const abrirFicha = (e: Exercicio, el: Element) => setFicha({ id: e.id, el });
  const fecharFicha = useCallback(() => setFicha(null), []);
  const { segurar, raiz, segurou } = useSegurar(abrirFicha);
  // lido do catálogo a cada render: o exercício muda enquanto a ficha está aberta
  const naFicha = exercicios.find((e) => e.id === ficha?.id);

  const dentro = (e: Exercicio) => noTreino.has(e.id);
  const alternar = (e: Exercicio, el: Element) => (dentro(e) ? onRemover : onEscolher)(e, el);

  const linha = (e: Exercicio, corArea: string) => {
    const posto = dentro(e);
    // o subgrupo já é o título da seção: aqui vai o nome sem o colchete
    const nome = partirSubgrupo(e.nome).nome;
    const foto = e.fotos?.[0] ?? (e.modelo && imagemDoApp(e.modelo, "m"));
    const botao: React.CSSProperties = { ...PARADO, padding: 0, border: "none", background: "transparent", color: "inherit" };
    return (
      <div key={e.id} style={{ ...pilula(posto, corArea), display: "flex", alignItems: "stretch", gap: 0, padding: 0, overflow: "hidden" }}>
        <button
          aria-label={`Ver a execução: ${nome}`}
          onClick={(ev) => { if (!segurou.current) abrirFicha(e, ev.currentTarget); }}
          {...segurar(e)}
          style={{ ...botao, position: "relative", flexShrink: 0, width: LADO, minHeight: LADO, background: C.deep, color: C.soft }}
        >
          {foto && (
            // segurar o dedo é do botão: na imagem, o iPhone abriria o menu de salvar
            <FotoImg foto={foto} mini style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", pointerEvents: "none" }} />
          )}
          <span
            style={foto ? {
              position: "absolute", right: 3, bottom: 3, borderRadius: 10, background: C.panel, color: C.ink,
            } : { display: "grid", placeItems: "center" }}
          >
            <Icone nome="info" tam={foto ? 16 : 24} />
          </span>
        </button>
        <button
          aria-pressed={posto}
          aria-label={`${posto ? "Tirar do treino" : "Adicionar ao treino"}: ${nome}`}
          onClick={(ev) => { if (!segurou.current) alternar(e, ev.currentTarget); }}
          {...segurar(e)}
          style={{ ...botao, flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: 8, padding: "7px 12px", textAlign: "left" }}
        >
          <span style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>{nome}</span>
          <Icone nome={posto ? "feito" : "mais"} tam={18} traco={posto ? 3 : 2} style={{ color: posto ? legivel(corArea) : C.soft }} />
          {posto && <Icone nome="x" tam={18} style={{ color: C.soft }} />}
        </button>
      </div>
    );
  };

  const lista = (itens: Exercicio[], corArea: string) => (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>{itens.map((e) => linha(e, corArea))}</div>
  );

  return (
    <>
      <div {...raiz} style={{ marginTop: 8, border: `1px solid ${C.line}`, borderRadius: tema.raioP, overflow: "clip" }}>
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
                onClick={(ev) => {
                  // a lista que se fecha levaria este título embora. Ao abrir, a medida é a da
                  // caixa em volta: aberto, ele se prende ao alto, e a posição dele engana
                  fixar(abertaEsta ? ev.currentTarget : ev.currentTarget.parentElement!);
                  setAreaAberta(abertaEsta ? null : area.id);
                }}
                style={{
                  display: "flex", alignItems: "center", gap: 10, width: "100%", minHeight: 50, padding: "8px 12px",
                  border: "none", background: abertaEsta ? C.deep : "transparent", color: C.ink,
                  fontSize: 16, fontWeight: 600, lineHeight: 1.25, textAlign: "left",
                  // presa ao alto enquanto a lista rola: a conta fica à vista e dá para fechar do meio
                  ...(abertaEsta && { position: "sticky", top: 0, zIndex: 2 }),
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
                  {soltos.length > 0 && lista(soltos, corArea)}
                  {secoes.map((s) => (
                    <div key={s.chave}>
                      <div style={{ ...est.eyebrow, marginBottom: 7 }}>{s.rot}</div>
                      {lista(s.itens, corArea)}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {exercicios.length > 0 && (
          <p style={{ ...est.dica, padding: "10px 12px" }}>
            Toque no nome para pôr ou tirar do treino. Toque na foto, ou segure o dedo, para ver a execução, as fotos e o peso.
          </p>
        )}
      </div>

      {ficha && naFicha && (
        <FichaExercicio
          ex={naFicha}
          onFechar={fecharFicha}
          montagem={{ noTreino: dentro(naFicha), alternar: () => { alternar(naFicha, ficha.el); fecharFicha(); } }}
        />
      )}
    </>
  );
}

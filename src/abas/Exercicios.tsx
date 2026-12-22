import { useState } from "react";
import type { AreaEx, Exercicio } from "../types";
import { FONTE, diaMes } from "../temas";
import { useTema } from "../tema-ctx";
import { AREAS, repartirPorSubgrupo, tipoDaArea } from "../areas";
import { exercicioVazio, nomeOuSemNome, uid } from "../dados";
import {
  acharTrecho, chaveNome, emOrdem, normalizar, partirSubgrupo, partirSubgrupoEmEdicao, semNome,
} from "../treino-texto";
import { useAoSair } from "../ganchos";
import AreaTexto from "./AreaTexto";
import FotosExercicio from "./FotosExercicio";
import FotoImg from "./FotoImg";

interface Props {
  exercicios: Exercicio[];
  hojeIso: string;
  addEx: (e: Exercicio) => void;
  upEx: (id: string, patch: Partial<Exercicio>) => void;
  /** troca o nome no catálogo e nos treinos que usam o exercício */
  renomearEx: (id: string, nome: string) => void;
  delEx: (id: string) => void;
  addFoto: (id: string, foto: string) => Promise<string | null>;
}

const comGrupo = (grupo: string | null, nome: string) => (grupo ? `[${grupo}] ${nome}` : nome);

export default function Exercicios({ exercicios, hojeIso, addEx, upEx, renomearEx, delEx, addFoto }: Props) {
  const { C, est, cor, tema } = useTema();
  const [busca, setBusca] = useState("");

  /* O nome em edição fica à parte e só vai para o catálogo ao terminar: assim o
     card não salta de seção a cada letra, e a troca chega de uma vez, inteira,
     aos treinos que usam o exercício. O resto da ficha grava a cada letra. */
  const [edicao, setEdicao] = useState<{ id: string; nome: string } | null>(null);
  /** o campo "novo subgrupo" aberto; `antes` é o subgrupo a que o × volta */
  const [subgrupoNovo, setSubgrupoNovo] = useState<{ valor: string; antes: string | null } | null>(null);

  const mudarNome = (nome: string) => setEdicao((e) => e && { ...e, nome });

  /**
   * Subgrupos que já existem na área, para oferecer como atalho. O próprio
   * exercício fica de fora: se ele é o único do subgrupo, trocar de subgrupo o
   * extingue, e o atalho apontaria para algo que não existe mais.
   */
  const subgruposDaArea = (e: Exercicio) =>
    repartirPorSubgrupo(exercicios.filter((x) => x.area === e.area && x.id !== e.id)).secoes.map((s) => s.rot);

  /** O nome como fica guardado: "gluteo" adota a grafia que a área já usa ("Glúteo"). */
  const nomeFinal = (e: Exercicio, nome: string) => {
    const { grupo, resto } = partirSubgrupoEmEdicao(nome);
    const canonico = grupo && (subgruposDaArea(e).find((g) => normalizar(g) === normalizar(grupo)) ?? grupo);
    return nomeOuSemNome(comGrupo(canonico, resto.trim()));
  };

  /** Termina a edição aberta, seja pelo "pronto", por abrir outro cartão ou por sair da tela. */
  const concluir = () => {
    const e = edicao && exercicios.find((x) => x.id === edicao.id);
    if (e && edicao) {
      if (!semNome(edicao.nome)) renomearEx(e.id, nomeFinal(e, edicao.nome));
      // sem nome nem nada anotado não serve para nada; o que já tinha nome fica com o de antes
      else if (exercicioVazio(e)) delEx(e.id);
      else if (semNome(e.nome)) renomearEx(e.id, nomeFinal(e, edicao.nome));
    }
    setEdicao(null);
    setSubgrupoNovo(null);
  };

  useAoSair((como) => {
    if (como === "fechou") return concluir();
    // o app foi para segundo plano e pode não voltar: guarda o nome, sem fechar o
    // cartão. Um nome pela metade igual ao de outro exercício espera, para os
    // treinos dos dois não se misturarem.
    const e = edicao && exercicios.find((x) => x.id === edicao.id);
    if (!e || !edicao || semNome(edicao.nome)) return;
    const nome = nomeFinal(e, edicao.nome);
    if (!exercicios.some((x) => x.id !== e.id && chaveNome(x.nome) === chaveNome(nome))) renomearEx(e.id, nome);
  });

  const abrirEdicao = (e: Exercicio) => {
    concluir();
    setEdicao({ id: e.id, nome: e.nome });
  };

  /** Troca só o colchete do nome, preservando o que já foi digitado depois dele. */
  const trocarSubgrupo = (grupo: string | null) => {
    if (edicao) mudarNome(comGrupo(grupo, partirSubgrupoEmEdicao(edicao.nome).resto.trimStart()));
  };

  const termo = busca.trim();
  const buscando = termo !== "";
  // durante a busca, o exercício em edição continua visível mesmo se o nome
  // deixar de bater — senão o card sumiria embaixo do dedo ao renomear
  const bate = (e: Exercicio) => !buscando || e.id === edicao?.id || acharTrecho(e.nome, termo) !== null;
  const achados = buscando ? exercicios.filter((e) => acharTrecho(e.nome, termo) !== null).length : 0;

  const novo = (area: AreaEx) => {
    const e: Exercicio = { id: uid(), area, nome: "" };
    concluir();
    addEx(e);
    setEdicao({ id: e.id, nome: "" });
    setBusca("");
  };

  /** Nome com o trecho buscado em destaque. */
  const nomeRealcado = (nome: string, corArea: string) => {
    const t = buscando ? acharTrecho(nome, termo) : null;
    if (!t) return nome;
    return (
      <>
        {nome.slice(0, t[0])}
        <span style={{ background: corArea + "33", borderRadius: 3, padding: "1px 1px" }}>{nome.slice(t[0], t[1])}</span>
        {nome.slice(t[1])}
      </>
    );
  };

  /**
   * Linha de subgrupos no cartão de edição: os que a área já tem viram atalho,
   * para não ter de reescrever "[Glúteo]" à mão a cada exercício novo.
   */
  const desistirDoSubgrupo = () => {
    trocarSubgrupo(subgrupoNovo?.antes ?? null);
    setSubgrupoNovo(null);
  };

  const seletorSubgrupo = (e: Exercicio, nome: string, corArea: string) => {
    const atual = partirSubgrupoEmEdicao(nome).grupo;
    const existentes = subgruposDaArea(e);
    // o subgrupo recém-criado ainda não está na área: entra na lista assim mesmo
    const lista = atual && !existentes.some((g) => normalizar(g) === normalizar(atual))
      ? [...existentes, atual].sort(emOrdem)
      : existentes;

    const botao = (rot: string, ligado: boolean, aoTocar: () => void, chave: string) => (
      <button
        key={chave}
        aria-pressed={ligado}
        onClick={aoTocar}
        style={{
          padding: "5px 10px", borderRadius: Math.max(3, tema.raioP - 2),
          border: `1px solid ${ligado ? corArea : C.line}`,
          background: ligado ? corArea + "26" : "transparent",
          color: ligado ? C.ink : C.soft, fontWeight: ligado ? 600 : 400,
          fontFamily: FONTE.sans, fontSize: 12, cursor: "pointer",
        }}
      >
        {rot}
      </button>
    );

    return (
      <div style={{ marginBottom: 8 }}>
        <div style={{ ...est.eyebrow, fontSize: 9, marginBottom: 5 }}>Subgrupo</div>
        {subgrupoNovo === null ? (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
            {lista.map((g) =>
              botao(g, !!atual && normalizar(g) === normalizar(atual), () =>
                trocarSubgrupo(!!atual && normalizar(g) === normalizar(atual) ? null : g), g)
            )}
            {botao("+ novo", false, () => setSubgrupoNovo({ valor: "", antes: atual }), "+novo")}
          </div>
        ) : (
          <div style={{ display: "flex", gap: 6 }}>
            <input
              value={subgrupoNovo.valor}
              autoFocus
              onChange={(ev) => {
                // vale desde a primeira letra: ninguém precisa lembrar do "ok"
                const valor = ev.target.value.replace(/[[\]]/g, "");
                setSubgrupoNovo({ ...subgrupoNovo, valor });
                trocarSubgrupo(valor.trim() || subgrupoNovo.antes);
              }}
              onKeyDown={(ev) => {
                if (ev.key === "Enter") setSubgrupoNovo(null);
                if (ev.key === "Escape") desistirDoSubgrupo();
              }}
              placeholder="Novo subgrupo (ex: Glúteo)"
              aria-label="Nome do novo subgrupo"
              style={{ ...est.input, padding: "7px 10px", fontSize: 13 }}
            />
            <button
              style={{ ...est.ghost, padding: "7px 11px", color: C.ink, borderColor: C.ink, opacity: subgrupoNovo.valor.trim() ? 1 : 0.45 }}
              disabled={!subgrupoNovo.valor.trim()}
              onClick={() => setSubgrupoNovo(null)}
            >
              ok
            </button>
            <button style={{ ...est.ghost, padding: "7px 10px" }} aria-label="Desistir do novo subgrupo" onClick={desistirDoSubgrupo}>
              ×
            </button>
          </div>
        )}
      </div>
    );
  };

  /** O exercício na lista: cartão de edição quando aberto, botão quando não. */
  const renderItem = (e: Exercicio, corArea: string) =>
    edicao?.id === e.id ? (
      <div key={e.id} style={{ ...est.card, padding: 12, marginBottom: 6, borderLeft: `3px solid ${corArea}` }}>
        {seletorSubgrupo(e, edicao.nome, corArea)}
        <input
          value={partirSubgrupoEmEdicao(edicao.nome).resto}
          // só num exercício novo: ao tocar num que já existe, o teclado cobriria o que se quer ver
          autoFocus={semNome(e.nome)}
          onChange={(ev) => {
            // o colchete é do seletor acima; aqui digita-se só o nome. Digitar
            // "[Novo] " à mão continua valendo: vira subgrupo e sobe para lá.
            const valor = ev.target.value.trimStart();
            mudarNome(valor.startsWith("[") ? valor : comGrupo(partirSubgrupoEmEdicao(edicao.nome).grupo, valor));
          }}
          placeholder="Nome do exercício (ex: agachamento livre)"
          style={{ ...est.input, marginBottom: 8, fontWeight: 600 }}
        />
        <AreaTexto
          value={e.obs || ""}
          onChange={(obs) => upEx(e.id, { obs })}
          placeholder="Observação de execução (opcional)"
          aria-label="Observação de execução"
          style={{ ...est.input, marginBottom: 8, fontSize: 13 }}
        />
        <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 8 }}>
          <input
            value={e.carga || ""}
            onChange={(ev) => {
              const carga = ev.target.value;
              // a data acompanha a carga: sem carga, não há "última vez"
              upEx(e.id, { carga, cargaEm: carga.trim() ? hojeIso : undefined });
            }}
            placeholder="Peso / carga (ex: 20 kg, placa 5)"
            aria-label="Peso ou carga do exercício"
            style={{ ...est.input, fontSize: 13 }}
          />
          {(e.carga || "").trim() && e.cargaEm && (
            <span style={{ ...est.num, fontSize: 10, color: C.soft, flexShrink: 0 }}>{diaMes(e.cargaEm)}</span>
          )}
        </div>
        <div style={{ marginBottom: 10 }}>
          <FotosExercicio ex={{ ...e, nome: edicao.nome }} addFoto={addFoto} upEx={upEx} rotulo />
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button
            style={{ flex: 1, padding: "9px", borderRadius: tema.raioP - 1, border: "none", background: C.ink, color: C.onDark, fontFamily: FONTE.mono, fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", cursor: "pointer" }}
            onClick={concluir}
          >
            Pronto
          </button>
          <button
            style={{ ...est.ghost, color: C.aero, borderColor: C.aero }}
            onClick={() => {
              const nome = nomeOuSemNome(semNome(edicao.nome) ? e.nome : edicao.nome);
              if (exercicioVazio({ ...e, nome: edicao.nome }) || confirm(`Excluir "${partirSubgrupo(nome).nome}"?`)) {
                delEx(e.id);
                setEdicao(null);
                setSubgrupoNovo(null);
              }
            }}
          >
            excluir
          </button>
        </div>
      </div>
    ) : (
      <button
        key={e.id}
        onClick={() => abrirEdicao(e)}
        style={{
          display: "block", width: "100%", textAlign: "left", marginBottom: 5,
          background: C.panel, border: `1px solid ${C.line}`, borderLeft: `3px solid ${corArea}`,
          borderRadius: tema.raioP - 1, padding: "9px 12px", cursor: "pointer",
          fontFamily: FONTE.sans, fontSize: 14, color: C.ink,
        }}
      >
        <span style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
          {/* o subgrupo já é o título da seção: o nome aparece sem o colchete */}
          <span style={{ fontWeight: 600, flex: 1 }}>{nomeRealcado(partirSubgrupo(nomeOuSemNome(e.nome)).nome, corArea)}</span>
          {(e.carga || "").trim() && (
            <span style={{ ...est.num, fontSize: 11, color: C.ink, flexShrink: 0, border: `1px solid ${C.line}`, borderRadius: 4, padding: "2px 6px" }}>
              {e.carga}
            </span>
          )}
          {!!e.fotos?.length && (
            <FotoImg
              foto={e.fotos[0]}
              mini
              style={{ width: 30, height: 30, flexShrink: 0, alignSelf: "center", objectFit: "cover", borderRadius: 4, border: `1px solid ${C.line}` }}
            />
          )}
        </span>
        {(e.obs || "").trim() && (
          <span style={{ display: "block", color: C.soft, fontSize: 12, marginTop: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {e.obs}
          </span>
        )}
      </button>
    );

  return (
    <>
      <p style={{ ...est.eyebrow, marginBottom: 16 }}>
        Nome, como executar (texto e fotos) e a carga da última vez — use-os para montar o treino do dia
      </p>

      {exercicios.length > 0 && (
        <div style={{ position: "relative", marginBottom: buscando ? 10 : 18 }}>
          <input
            value={busca}
            onChange={(ev) => setBusca(ev.target.value)}
            onKeyDown={(ev) => ev.key === "Escape" && setBusca("")}
            placeholder="Buscar exercício pelo nome…"
            aria-label="Buscar exercício pelo nome"
            style={{ ...est.input, paddingLeft: 34, paddingRight: buscando ? 40 : 12 }}
          />
          <span aria-hidden style={{ position: "absolute", left: 13, top: "50%", transform: "translateY(-50%)", color: C.soft, fontSize: 17, lineHeight: 1, pointerEvents: "none" }}>
            ⌕
          </span>
          {buscando && (
            <button
              onClick={() => setBusca("")}
              aria-label="Limpar busca"
              style={{ position: "absolute", right: 6, top: "50%", transform: "translateY(-50%)", border: "none", background: "transparent", color: C.soft, cursor: "pointer", fontSize: 16, lineHeight: 1, padding: "6px 8px" }}
            >
              ×
            </button>
          )}
        </div>
      )}

      {buscando && achados > 0 && (
        <p style={{ ...est.eyebrow, fontSize: 10, marginTop: 0, marginBottom: 14 }}>
          {achados} {achados === 1 ? "resultado" : "resultados"}
        </p>
      )}

      {buscando && achados === 0 && (
        <div style={{ ...est.card, padding: 14, marginBottom: 18 }}>
          <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6, color: C.soft }}>
            Nenhum exercício com <strong style={{ color: C.ink }}>{termo}</strong> no nome.
          </p>
        </div>
      )}

      {exercicios.length === 0 && (
        <div style={{ ...est.card, padding: 14, marginBottom: 18 }}>
          <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6, color: C.soft }}>
            Nenhum exercício ainda. Toque em <strong style={{ color: C.ink }}>+ novo</strong> numa área para cadastrar —
            depois eles viram botões de um toque ao montar o treino no calendário.
          </p>
        </div>
      )}

      {AREAS.map((area) => {
        const itens = exercicios.filter((e) => e.area === area.id && bate(e));
        // buscando, uma área sem resultado sai da tela em vez de virar cabeçalho vazio
        if (buscando && itens.length === 0) return null;
        const t = tipoDaArea(area.id);
        const corArea = t ? cor(t) : C.soft;
        const { soltos, secoes } = repartirPorSubgrupo(itens);
        return (
          <div key={area.id} style={{ marginBottom: 18 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
              <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <i style={{ width: 10, height: 10, borderRadius: 3, background: corArea, display: "inline-block" }} />
                <span style={{ fontSize: 15, fontWeight: 700, letterSpacing: "-0.01em" }}>{area.rot}</span>
                {itens.length > 0 && <span style={{ ...est.num, fontSize: 11, color: C.soft }}>{itens.length}</span>}
              </span>
              {!buscando && (
                <button
                  style={{ ...est.ghost, padding: "4px 10px", fontSize: 10 }}
                  aria-label={`Novo exercício em ${area.rot}`}
                  onClick={() => novo(area.id)}
                >
                  + novo
                </button>
              )}
            </div>

            {soltos.map((e) => renderItem(e, corArea))}

            {secoes.map((s) => (
              <div key={s.chave} style={{ marginTop: 10 }}>
                <div style={{ ...est.eyebrow, fontSize: 10, letterSpacing: "0.1em", display: "flex", alignItems: "center", gap: 6, margin: "0 0 5px 2px" }}>
                  {s.rot}
                  <span style={{ ...est.num, fontSize: 10, opacity: 0.75 }}>{s.itens.length}</span>
                </div>
                {s.itens.map((e) => renderItem(e, corArea))}
              </div>
            ))}
          </div>
        );
      })}
    </>
  );
}

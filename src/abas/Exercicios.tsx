import { useState, type Dispatch, type SetStateAction } from "react";
import { flushSync } from "react-dom";
import type { AreaEx, Exercicio } from "../types";
import { diaMes } from "../temas";
import { useTema } from "../tema-ctx";
import { useAcoes } from "../acoes-ctx";
import { AREAS, repartirPorSubgrupo, rotuloArea, tipoDaArea } from "../areas";
import { exercicioVazio, nomeOuSemNome, uid } from "../dados";
import {
  acharTrecho, chaveNome, emOrdem, normalizar, partirSubgrupo, partirSubgrupoEmEdicao, semNome,
} from "../treino-texto";
import { imagemDoApp, itemEquivalente } from "../biblioteca";
import { useAcompanhar, useAoSair } from "../ganchos";
import Icone from "../Icone";
import AreaTexto from "./AreaTexto";
import FotosExercicio from "./FotosExercicio";
import FotoImg from "./FotoImg";
import HistoricoCarga from "./HistoricoCarga";
import ImagensExecucao from "./ImagensExecucao";

interface Props {
  exercicios: Exercicio[];
  hojeIso: string;
  addEx: (e: Exercicio) => void;
  /** troca o nome no catálogo e nos treinos que usam o exercício */
  renomearEx: (id: string, nome: string) => void;
  delEx: (id: string) => void;
  /** áreas abertas; a lista começa toda fechada, para achar o grupo do dia sem rolar por todos */
  abertas: ReadonlySet<AreaEx>;
  setAbertas: Dispatch<SetStateAction<ReadonlySet<AreaEx>>>;
}

const comGrupo = (grupo: string | null, nome: string) => (grupo ? `[${grupo}] ${nome}` : nome);

export default function Exercicios({ exercicios, hojeIso, addEx, renomearEx, delEx, abertas, setAbertas }: Props) {
  const { C, est, cor, tema, primario, pilula } = useTema();
  const { upEx, anotarCarga, apagarCarga } = useAcoes();
  const [busca, setBusca] = useState("");

  /* O nome e a carga em edição ficam à parte e só vão para o catálogo ao terminar:
     assim o card não salta de seção a cada letra, a troca de nome chega inteira aos
     treinos que usam o exercício, e uma carga pela metade não entra no histórico. O
     resto da ficha grava a cada letra. `carga` só existe depois de digitada: até lá,
     o campo mostra a do catálogo, que muda se a pessoa apagar uma anotação. */
  const [edicao, setEdicao] = useState<{ id: string; nome: string; carga?: string } | null>(null);
  /** o campo "novo subgrupo" aberto; `antes` é o subgrupo a que o × volta */
  const [subgrupoNovo, setSubgrupoNovo] = useState<{ valor: string; antes: string | null } | null>(null);

  // o cartão abre no lugar do exercício tocado; ao terminar, o exercício continua à vista
  const tocado = useAcompanhar(edicao?.id ?? null, (id, antes) => document.getElementById(`ex-${id ?? antes}`));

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

  /** O que está no campo da carga. */
  const cargaNoCampo = (e: Exercicio) => edicao?.carga ?? e.carga ?? "";
  /** A carga digitada é outra: a que já estava, sem mudança, não ganha a data de hoje. */
  const cargaMudou = (e: Exercicio) => cargaNoCampo(e).trim() !== (e.carga ?? "").trim();

  /** Termina a edição aberta, seja pelo "pronto", por abrir outro cartão ou por sair da tela. */
  const concluir = () => {
    const e = edicao && exercicios.find((x) => x.id === edicao.id);
    if (e && edicao) {
      if (cargaMudou(e)) {
        const carga = cargaNoCampo(e).trim();
        if (carga) anotarCarga(e.id, carga, hojeIso);
        else apagarCarga(e.id, e.cargaEm); // volta a valer a anterior, se houver
      }
      if (!semNome(edicao.nome)) renomearEx(e.id, nomeFinal(e, edicao.nome));
      // sem nome nem nada anotado não serve para nada; o que já tinha nome fica com o de antes
      else if (exercicioVazio({ ...e, carga: cargaNoCampo(e) })) delEx(e.id);
      else if (semNome(e.nome)) renomearEx(e.id, nomeFinal(e, edicao.nome));
    }
    setEdicao(null);
    setSubgrupoNovo(null);
  };

  useAoSair((como) => {
    if (como === "fechou") return concluir();
    // o app foi para segundo plano e pode não voltar: guarda a carga e o nome, sem
    // fechar o cartão. Um nome pela metade igual ao de outro exercício espera, para
    // os treinos dos dois não se misturarem.
    const e = edicao && exercicios.find((x) => x.id === edicao.id);
    if (!e || !edicao) return;
    const carga = cargaNoCampo(e).trim();
    if (carga && cargaMudou(e)) {
      anotarCarga(e.id, carga, hojeIso);
      setEdicao({ ...edicao, carga: undefined });
    }
    if (semNome(edicao.nome)) return;
    const nome = nomeFinal(e, edicao.nome);
    if (!exercicios.some((x) => x.id !== e.id && chaveNome(x.nome) === chaveNome(nome))) renomearEx(e.id, nome);
  });

  const mostrarArea = (area: AreaEx) => setAbertas((a) => new Set(a).add(area));

  const alternarArea = (area: AreaEx, secao: Element | null) => {
    const abrindo = !abertas.has(area);
    // fechar a área com um cartão em edição dentro vale como o "pronto"
    if (!abrindo && exercicios.find((e) => e.id === edicao?.id)?.area === area) concluir();
    flushSync(() => setAbertas((a) => {
      const n = new Set(a);
      if (abrindo) n.add(area);
      else n.delete(area);
      return n;
    }));
    // fechada pelo cabeçalho preso ao alto, a área ficaria fora da tela
    if (!abrindo) secao?.scrollIntoView({ block: "nearest" });
  };

  const abrirEdicao = (e: Exercicio) => {
    concluir();
    mostrarArea(e.area);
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
    mostrarArea(area);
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
        <span style={{ background: corArea + "33", borderRadius: 3, padding: 1 }}>{nome.slice(t[0], t[1])}</span>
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

    return (
      <div role="group" aria-label="Subgrupo" style={{ marginBottom: 14 }}>
        <div style={{ ...est.dica, marginBottom: 6 }}>Subgrupo</div>
        {subgrupoNovo === null ? (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {lista.map((g) => {
              const ligado = !!atual && normalizar(g) === normalizar(atual);
              return (
                <button key={g} aria-pressed={ligado} onClick={() => trocarSubgrupo(ligado ? null : g)} style={pilula(ligado, corArea)}>
                  {g}
                </button>
              );
            })}
            <button
              aria-label="+ novo"
              onClick={() => setSubgrupoNovo({ valor: "", antes: atual })}
              style={{ ...pilula(false), border: `1px dashed ${C.borda}` }}
            >
              <Icone nome="mais" tam={16} />novo
            </button>
          </div>
        ) : (
          <div style={{ display: "flex", gap: 8 }}>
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
              placeholder="Ex: Glúteo"
              aria-label="Nome do novo subgrupo"
              style={{ ...est.input, flex: 1, minWidth: 0 }}
            />
            <button style={primario(!!subgrupoNovo.valor.trim())} disabled={!subgrupoNovo.valor.trim()} onClick={() => setSubgrupoNovo(null)}>
              ok
            </button>
            <button style={{ ...est.nav, height: 48, flexShrink: 0 }} aria-label="Desistir do novo subgrupo" onClick={desistirDoSubgrupo}>
              <Icone nome="x" tam={20} />
            </button>
          </div>
        )}
      </div>
    );
  };

  /** Avisa que o nome digitado é outro jeito de dizer um exercício que já está na lista. */
  const avisoDeRepetido = (e: Exercicio, nome: string) => {
    const item = itemEquivalente({ area: e.area, nome });
    const igual = item && exercicios.find((x) => x.id !== e.id && itemEquivalente(x) === item);
    return igual && (
      <span role="status" style={{ display: "block", marginTop: 6, fontSize: 14, lineHeight: 1.4, color: C.ink }}>
        Já está na lista: <strong>{partirSubgrupo(igual.nome).nome}</strong>
        {igual.area !== e.area && `, em ${rotuloArea(igual.area)}`}.
      </span>
    );
  };

  /** As duas imagens do app: dá para tirar e, enquanto ele reconhecer o nome, pôr de volta. */
  const imagensDoApp = (e: Exercicio, nome: string) => {
    const item = itemEquivalente({ area: e.area, nome });
    if (!e.modelo) {
      return item && (
        <button style={{ ...est.ghost, marginBottom: 14 }} onClick={() => upEx(e.id, { modelo: item.id })}>
          Usar as imagens do app
        </button>
      );
    }
    const temVolta = item?.id === e.modelo;
    return (
      <div style={{ marginBottom: 14 }}>
        <ImagensExecucao modelo={e.modelo} nome={partirSubgrupo(nome).nome} />
        <button
          style={{ ...est.ghost, marginTop: 8 }}
          onClick={() => {
            if (temVolta || confirm("Tirar as duas imagens deste exercício? Elas não voltam depois.")) upEx(e.id, { modelo: undefined });
          }}
        >
          Tirar estas imagens
        </button>
      </div>
    );
  };

  /** O exercício na lista: cartão de edição quando aberto, botão quando não. */
  const renderItem = (e: Exercicio, corArea: string) =>
    edicao?.id === e.id ? (
      <div key={e.id} id={`ex-${e.id}`} className="trazer" style={{ ...est.card, padding: 14, marginBottom: 8, borderLeft: `4px solid ${corArea}` }}>
        {seletorSubgrupo(e, edicao.nome, corArea)}
        <label style={{ display: "block", marginBottom: 14 }}>
          <span style={{ ...est.dica, display: "block", marginBottom: 6 }}>Nome</span>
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
            placeholder="Ex: agachamento livre"
            style={est.input}
          />
          {avisoDeRepetido(e, edicao.nome)}
        </label>
        {imagensDoApp(e, edicao.nome)}
        <label style={{ display: "block", marginBottom: 14 }}>
          <span style={{ ...est.dica, display: "block", marginBottom: 6 }}>Como executar</span>
          <AreaTexto
            value={e.obs || ""}
            onChange={(obs) => upEx(e.id, { obs })}
            placeholder="Postura, ritmo, ajuste do aparelho"
            style={est.input}
          />
        </label>
        <label style={{ display: "block", marginBottom: 14 }}>
          <span style={{ ...est.dica, display: "block", marginBottom: 6 }}>
            Peso da última vez{cargaNoCampo(e).trim()
              && (cargaMudou(e) ? " (anotado hoje)" : e.cargaEm && ` (anotado em ${diaMes(e.cargaEm)})`)}
          </span>
          <input
            value={cargaNoCampo(e)}
            onChange={(ev) => setEdicao({ ...edicao, carga: ev.target.value })}
            placeholder="Ex: 20 kg, placa 5"
            style={est.input}
          />
        </label>
        {e.carga && <div style={{ marginBottom: 18 }}><HistoricoCarga ex={e} /></div>}
        <div style={{ marginBottom: 16 }}>
          <FotosExercicio ex={{ ...e, nome: edicao.nome }} rotulo />
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button style={{ ...primario(), flex: 1 }} onClick={concluir}>Pronto</button>
          <button
            style={{ ...est.ghost, minHeight: 48, color: C.perigo }}
            onClick={() => {
              const nome = nomeOuSemNome(semNome(edicao.nome) ? e.nome : edicao.nome);
              if (exercicioVazio({ ...e, nome: edicao.nome, carga: cargaNoCampo(e) }) || confirm(`Excluir "${partirSubgrupo(nome).nome}"?`)) {
                delEx(e.id);
                setEdicao(null);
                setSubgrupoNovo(null);
              }
            }}
          >
            Excluir
          </button>
        </div>
      </div>
    ) : (
      <button
        key={e.id}
        id={`ex-${e.id}`}
        className="trazer"
        onClick={(ev) => { tocado(ev.currentTarget); abrirEdicao(e); }}
        style={{
          display: "flex", alignItems: "center", gap: 10, width: "100%", minHeight: 54, textAlign: "left", marginBottom: 6,
          background: C.panel, border: `1px solid ${C.line}`, borderLeft: `4px solid ${corArea}`,
          borderRadius: tema.raioP, padding: "8px 12px", color: C.ink, fontSize: 16, lineHeight: 1.35,
        }}
      >
        <span style={{ flex: 1, minWidth: 0 }}>
          {/* o subgrupo já é o título da seção: o nome aparece sem o colchete */}
          <span style={{ display: "block", fontWeight: 600, overflowWrap: "anywhere" }}>
            {nomeRealcado(partirSubgrupo(nomeOuSemNome(e.nome)).nome, corArea)}
          </span>
          {(e.obs || "").trim() && (
            <span style={{ ...est.dica, display: "block", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {e.obs}
            </span>
          )}
        </span>
        {(e.carga || "").trim() && (
          <span style={{ ...est.num, fontSize: 14, flexShrink: 0, maxWidth: "40%", overflowWrap: "anywhere", textAlign: "right" }}>
            {e.carga}
          </span>
        )}
        {(!!e.fotos?.length || e.modelo) && (
          <FotoImg
            foto={e.fotos?.[0] ?? imagemDoApp(e.modelo!, "m")}
            mini
            style={{ width: 52, height: 52, flexShrink: 0, objectFit: "cover", borderRadius: Math.max(4, tema.raioP - 4), border: `1px solid ${C.line}` }}
          />
        )}
      </button>
    );

  return (
    <>
      {exercicios.length > 0 && (
        <div style={{ position: "relative", marginBottom: buscando ? 10 : 20 }}>
          <input
            value={busca}
            onChange={(ev) => setBusca(ev.target.value)}
            onKeyDown={(ev) => ev.key === "Escape" && setBusca("")}
            placeholder="Buscar exercício"
            aria-label="Buscar exercício pelo nome"
            enterKeyHint="search"
            style={{ ...est.input, paddingLeft: 42, paddingRight: buscando ? 48 : 12, background: C.panel }}
          />
          <Icone nome="busca" tam={20} style={{ position: "absolute", left: 13, top: "calc(50% - 10px)", color: C.soft, pointerEvents: "none" }} />
          {buscando && (
            <button
              onClick={() => setBusca("")}
              aria-label="Limpar busca"
              style={{ position: "absolute", right: 0, top: 0, width: 48, height: "100%", padding: 0, border: "none", background: "transparent", color: C.soft, display: "grid", placeItems: "center" }}
            >
              <Icone nome="x" tam={20} />
            </button>
          )}
        </div>
      )}

      {buscando && achados > 0 && (
        <p style={{ ...est.dica, marginBottom: 14 }}>
          {achados} {achados === 1 ? "resultado" : "resultados"}
        </p>
      )}

      {buscando && achados === 0 && (
        <p style={{ ...est.card, ...est.dica, fontSize: 15, marginBottom: 18 }}>
          Nenhum exercício com <strong style={{ color: C.ink }}>{termo}</strong> no nome.
        </p>
      )}

      {exercicios.length === 0 && (
        <p style={{ ...est.card, ...est.dica, fontSize: 15, marginBottom: 18 }}>
          Nenhum exercício ainda. Toque em <strong style={{ color: C.ink }}>Novo</strong> numa área para guardar como se
          executa, com fotos, e o peso da última vez. Depois eles viram botões de um toque ao montar o treino do dia.
        </p>
      )}

      {AREAS.map((area) => {
        const itens = exercicios.filter((e) => e.area === area.id && bate(e));
        // buscando, uma área sem resultado sai da tela em vez de virar cabeçalho vazio
        if (buscando && itens.length === 0) return null;
        const t = tipoDaArea(area.id);
        const corArea = t ? cor(t) : C.soft;
        const { soltos, secoes } = repartirPorSubgrupo(itens);
        // buscando, tudo o que foi achado aparece; uma área vazia não tem o que abrir
        const aberta = itens.length > 0 && (buscando || abertas.has(area.id));
        const rotulo = (
          <>
            <i style={{ width: 13, height: 13, borderRadius: 4, background: corArea, flexShrink: 0 }} />
            <span>{area.rot}</span>
            {itens.length > 0 && <span style={{ ...est.num, fontSize: 14, fontWeight: 400, color: C.soft }}>{itens.length}</span>}
          </>
        );
        const linha: React.CSSProperties = { display: "flex", alignItems: "center", gap: 9, flex: 1, minWidth: 0, minHeight: 50, textAlign: "left" };
        return (
          <section key={area.id} style={{ marginBottom: aberta ? 22 : 0, borderBottom: aberta ? undefined : `1px solid ${C.line}` }}>
            {/* preso ao alto enquanto a área rola: dá para fechá-la do meio de uma lista longa */}
            <div style={{
              display: "flex", alignItems: "center", gap: 10, background: C.paper,
              ...(aberta && { position: "sticky", top: 0, zIndex: 2, marginBottom: 8 }),
            }}>
              <h2 style={{ ...est.titulo, flex: 1, minWidth: 0 }}>
                {itens.length > 0 && !buscando ? (
                  <button
                    aria-expanded={aberta}
                    onClick={(ev) => alternarArea(area.id, ev.currentTarget.closest("section"))}
                    style={{ ...linha, width: "100%", padding: 0, border: "none", background: "transparent", color: "inherit", font: "inherit" }}
                  >
                    {rotulo}
                    <Icone nome="baixo" tam={20} style={{ marginLeft: "auto", color: C.soft, transform: aberta ? "rotate(180deg)" : undefined }} />
                  </button>
                ) : <span style={linha}>{rotulo}</span>}
              </h2>
              {!buscando && (
                <button
                  style={{ ...est.ghost, padding: "6px 14px 6px 10px", display: "flex", alignItems: "center", gap: 5, flexShrink: 0 }}
                  aria-label={`Novo exercício em ${area.rot}`}
                  onClick={() => novo(area.id)}
                >
                  <Icone nome="mais" tam={18} />
                  Novo
                </button>
              )}
            </div>

            {aberta && soltos.map((e) => renderItem(e, corArea))}

            {aberta && secoes.map((s) => (
              <div key={s.chave} style={{ marginTop: 14 }}>
                <h3 style={{ ...est.eyebrow, fontWeight: 600, margin: "0 0 7px 2px" }}>
                  {s.rot} <span style={{ fontWeight: 400 }}>{s.itens.length}</span>
                </h3>
                {s.itens.map((e) => renderItem(e, corArea))}
              </div>
            ))}
          </section>
        );
      })}
    </>
  );
}

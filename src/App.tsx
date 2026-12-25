import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Agendamento, AreaEx, Cores, Dados, DiaInfo, Exercicio, TemaId, Tipo, TreinoSalvo } from "./types";
import { FONTE } from "./temas";
import { TemaCtx, montarCtx } from "./tema-ctx";
import {
  KEY, VAZIO, baixarArquivo, carregar, dadosIlegiveis, esquecerCopiaDeAntes, esquecerIlegiveis,
  parseIso, renomearExercicio, salvar, treinou,
} from "./dados";
import { anotarCarga, apagarCarga } from "./carga";
import { AcoesCtx, type Acoes } from "./acoes-ctx";
import { MAX_FOTOS } from "./fotos";
import {
  ajustarFotos, apagarFotos, coletarLixo, ehDataUri, fotosDe, guardarFoto, internalizarFotos,
  limparFotos, mensagemDeFalha, novoIdFoto,
} from "./fotos-db";
import { esquecerRascunhos, rolagemSuave, useHoje } from "./ganchos";
import { comTudoDoApp, trazerPronto } from "./treinos-prontos";
import { useVersaoNova } from "./versao";
import BarraAbas, { type Aba } from "./BarraAbas";
import Mes from "./abas/Mes";
import Ano from "./abas/Ano";
import Biblioteca from "./abas/Biblioteca";
import Ajustes from "./abas/Ajustes";
import Aparencia from "./abas/Aparencia";
import Exercicios from "./abas/Exercicios";

const mesDe = (k: string) => {
  const d = parseIso(k);
  return { y: d.getFullYear(), m: d.getMonth() };
};

export default function App() {
  const hoje = useHoje();
  const [dados, setDados] = useState<Dados>(carregar);
  const [ilegivel, setIlegivel] = useState(() => dadosIlegiveis() !== null); // depois de carregar()
  const [erro, setErro] = useState(false);
  const [aba, setAba] = useState<Aba>("mes");
  const [cursor, setCursor] = useState(() => mesDe(hoje));
  const [sel, setSel] = useState<string | null>(null);
  const [subTreinos, setSubTreinos] = useState<"salvos" | "exercicios">("salvos");
  // aqui, e não na tela dos exercícios, para trocar de aba e voltar sem as áreas se fecharem
  const [areasAbertas, setAreasAbertas] = useState<ReadonlySet<AreaEx>>(() => new Set());
  const versaoNova = useVersaoNova();

  /* --- os dados e a gravação ---
     dadosRef é sempre o estado mais novo, mesmo antes de a tela redesenhar: é o
     que permite gravar na hora em que o app some da tela. */
  const dadosRef = useRef(dados);
  const pendente = useRef(false); // há mudança ainda não gravada

  const gravar = useCallback(() => {
    if (!pendente.current) return;
    try {
      salvar(dadosRef.current);
      pendente.current = false;
      setErro(false);
    } catch {
      setErro(true); // segue pendente: a próxima mudança tenta de novo
    }
  }, []);

  const mudar = useCallback((fn: (d: Dados) => Dados) => {
    const novo = fn(dadosRef.current);
    if (novo === dadosRef.current) return;
    dadosRef.current = novo;
    pendente.current = true;
    setDados(novo);
    // com o app escondido não dá para contar com o atraso de baixo
    if (document.visibilityState === "hidden") gravar();
  }, [gravar]);

  useEffect(() => {
    if (!pendente.current) return;
    const t = setTimeout(gravar, 350);
    return () => clearTimeout(t);
  }, [dados, gravar]);

  useEffect(() => {
    // uma gravação pendente não pode se perder ao fechar ou esconder o app
    const aoOcultar = () => {
      if (document.visibilityState === "hidden") gravar();
    };
    // o app aberto em outra aba gravou: acompanha, senão esta gravaria por cima depois
    const aoMudarFora = (e: StorageEvent) => {
      if (e.key !== KEY || pendente.current) return;
      dadosRef.current = carregar();
      setDados(dadosRef.current);
    };
    window.addEventListener("pagehide", gravar);
    document.addEventListener("visibilitychange", aoOcultar);
    window.addEventListener("storage", aoMudarFora);
    return () => {
      window.removeEventListener("pagehide", gravar);
      document.removeEventListener("visibilitychange", aoOcultar);
      window.removeEventListener("storage", aoMudarFora);
    };
  }, [gravar]);

  // virou o mês com o app aberto: quem estava no mês corrente continua nele
  const hojeAntes = useRef(hoje);
  useEffect(() => {
    const antes = mesDe(hojeAntes.current);
    const agora = mesDe(hoje);
    hojeAntes.current = hoje;
    if (antes.y === agora.y && antes.m === agora.m) return;
    if (!sel) setCursor((c) => (c.y === antes.y && c.m === antes.m ? agora : c));
  }, [hoje, sel]);

  const ctx = useMemo(() => montarCtx(dados.tema, dados.cores), [dados.tema, dados.cores]);
  const { C, est, tab, legivel, primario } = ctx;

  // o que fica fora do React: as cores usadas no index.css, o fundo e a barra do navegador
  useLayoutEffect(() => {
    for (const nome of ["ink", "soft", "paper"] as const) document.documentElement.style.setProperty(`--${nome}`, C[nome]);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", C.paper);
    try {
      localStorage.setItem("consistentfit-fundo", C.paper); // o index.html pinta com ela na próxima abertura
    } catch {
      // sem espaço ou sem storage: a próxima abertura começa na cor padrão
    }
  }, [C]);

  const setDia = useCallback((chave: string, patch: Partial<DiaInfo>) => {
    mudar((d) => {
      const novo = { ...d.dias[chave], ...patch };
      const dias = { ...d.dias };
      if (treinou(novo) || (novo.nota || "").trim() || novo.feitos?.length) dias[chave] = novo;
      else delete dias[chave];
      return { ...d, dias };
    });
  }, [mudar]);

  const addAg = useCallback((a: Agendamento) =>
    mudar((d) => ({ ...d, agendamentos: [...d.agendamentos, a] })), [mudar]);
  const upAg = useCallback((id: string, patch: Partial<Agendamento>) =>
    mudar((d) => ({ ...d, agendamentos: d.agendamentos.map((a) => (a.id === id ? { ...a, ...patch } : a)) })), [mudar]);
  const delAg = useCallback((id: string) =>
    mudar((d) => ({ ...d, agendamentos: d.agendamentos.filter((a) => a.id !== id) })), [mudar]);

  const addSalvo = useCallback((t: TreinoSalvo) =>
    mudar((d) => ({ ...d, salvos: [...d.salvos, t] })), [mudar]);
  const upSalvo = useCallback((id: string, patch: Partial<TreinoSalvo>) =>
    mudar((d) => ({ ...d, salvos: d.salvos.map((s) => (s.id === id ? { ...s, ...patch } : s)) })), [mudar]);
  const delSalvo = useCallback((id: string) =>
    mudar((d) => ({ ...d, salvos: d.salvos.filter((s) => s.id !== id) })), [mudar]);
  const trazerSalvo = useCallback((id: string) =>
    mudar((d) => trazerPronto(d, id)), [mudar]);

  const addEx = useCallback((e: Exercicio) =>
    mudar((d) => ({ ...d, exercicios: [...d.exercicios, e] })), [mudar]);
  const mudarEx = useCallback((id: string, fn: (e: Exercicio) => Exercicio) =>
    mudar((d) => ({ ...d, exercicios: d.exercicios.map((e) => (e.id === id ? fn(e) : e)) })), [mudar]);
  const renomearEx = useCallback((id: string, nome: string) =>
    mudar((d) => renomearExercicio(d, id, nome)), [mudar]);
  const delEx = useCallback((id: string) => {
    // as fotos do exercício vão junto, senão sobrariam ocupando espaço sem dono
    const fotos = dadosRef.current.exercicios.find((e) => e.id === id)?.fotos;
    if (fotos?.length) apagarFotos(fotos).catch(() => {});
    mudar((d) => ({ ...d, exercicios: d.exercicios.filter((e) => e.id !== id) }));
  }, [mudar]);

  /**
   * Guarda uma foto de execução no depósito de fotos (IndexedDB) e põe a
   * referência no exercício. A foto é gravada ANTES de entrar no estado: se não
   * couber, é recusada com aviso e nada muda. Devolve a mensagem de erro, ou
   * null se entrou.
   */
  const addFoto = useCallback(async (id: string, foto: string): Promise<string | null> => {
    const ex = dadosRef.current.exercicios.find((e) => e.id === id);
    if (!ex) return "Exercício não encontrado.";
    if ((ex.fotos?.length ?? 0) >= MAX_FOTOS) return `No máximo ${MAX_FOTOS} fotos por exercício.`;

    const ref = novoIdFoto();
    try {
      await guardarFoto(ref, foto);
    } catch (err) {
      return mensagemDeFalha(err);
    }
    mudarEx(id, (e) => ({ ...e, fotos: [...(e.fotos ?? []), ref] }));
    return null;
  }, [mudarEx]);

  const acoes = useMemo((): Acoes => ({
    addFoto,
    upEx: (id, patch) => mudarEx(id, (e) => ({ ...e, ...patch })),
    anotarCarga: (id, carga, em) => mudarEx(id, (e) => anotarCarga(e, carga, em)),
    apagarCarga: (id, em) => mudarEx(id, (e) => apagarCarga(e, em)),
  }), [addFoto, mudarEx]);

  /**
   * Na abertura: pede ao navegador que não apague os dados do app quando faltar
   * espaço, move para o depósito as fotos que o app antigo guardava dentro do
   * localStorage (era isso que o enchia) e varre sobras sem dono.
   */
  useEffect(() => {
    navigator.storage?.persist?.().catch(() => {});
    (async () => {
      try {
        const novas = new Map<string, string>(); // data URI antigo -> id no depósito
        const antigas = [...new Set(fotosDe(dadosRef.current).filter(ehDataUri))];
        for (const d of antigas) {
          const ref = novoIdFoto();
          await guardarFoto(ref, d); // só troca no estado depois de gravada
          novas.set(d, ref);
        }
        if (novas.size) {
          mudar((d) => ({
            ...d,
            exercicios: d.exercicios.map((e) =>
              e.fotos?.some((f) => novas.has(f)) ? { ...e, fotos: e.fotos.map((f) => novas.get(f) ?? f) } : e
            ),
          }));
        }
        // com dados que não se conseguiu ler, as fotos parecem sem dono mas não são: não varre
        if (dadosIlegiveis() === null) await coletarLixo(new Set(fotosDe(dadosRef.current)));
        await ajustarFotos(fotosDe(dadosRef.current));
      } catch {
        // sem IndexedDB: as fotos antigas seguem aparecendo pelo próprio data URI
      }
    })();
  }, [mudar]);

  const setTema = useCallback((t: TemaId) => mudar((d) => ({ ...d, tema: t })), [mudar]);
  const setCor = useCallback((t: Tipo, cor: string | null) => {
    mudar((d) => {
      const cores: Cores = { ...d.cores };
      if (cor) cores[t] = cor;
      else delete cores[t];
      return { ...d, cores };
    });
  }, [mudar]);

  const ano = cursor.y;

  const totais = useMemo(() => {
    let f = 0, c = 0, a = 0, dias = 0;
    const porMes = Array.from({ length: 12 }, () => ({ f: 0, c: 0, a: 0, dias: 0 }));
    Object.entries(dados.dias).forEach(([k, v]) => {
      if (!k.startsWith(String(ano))) return;
      const mi = parseInt(k.slice(5, 7), 10) - 1;
      if (v.f) { f++; porMes[mi].f++; }
      if (v.c) { c++; porMes[mi].c++; }
      if (v.a) { a++; porMes[mi].a++; }
      if (treinou(v)) { dias++; porMes[mi].dias++; }
    });
    return { f, c, a, dias, porMes };
  }, [dados.dias, ano]);

  // com as abas sempre à mão, cada uma volta no ponto em que tinha ficado
  const rolagem = useRef<Partial<Record<Aba, number>>>({});
  useLayoutEffect(() => {
    window.scrollTo(0, rolagem.current[aba] ?? 0);
  }, [aba]);
  const irPara = (a: Aba) => {
    if (a !== aba) {
      rolagem.current[aba] = window.scrollY;
      setAba(a);
    } else if (window.scrollY > 0) {
      // tocar na aba em que já se está sobe ao topo; no Mês, de lá, volta para hoje
      window.scrollTo({ top: 0, behavior: rolagemSuave() });
    } else if (a === "mes") {
      setSel(null);
      setCursor(mesDe(hoje));
    }
  };

  // o dia aberto pertence ao mês que estava na tela: ao sair dele, fecha
  const navegar = (meses: number) => {
    setSel(null);
    setCursor((p) => {
      const d = new Date(p.y, p.m + meses, 1);
      return { y: d.getFullYear(), m: d.getMonth() };
    });
  };

  return (
    <TemaCtx.Provider value={ctx}>
      <AcoesCtx.Provider value={acoes}>
      <div
        style={{
          minHeight: "100svh", maxWidth: 620, margin: "0 auto", background: C.paper, color: C.ink, fontFamily: FONTE.sans,
          paddingTop: "max(14px, env(safe-area-inset-top))",
          paddingRight: "max(16px, env(safe-area-inset-right))",
          paddingBottom: "calc(var(--pe) + 28px)",
          paddingLeft: "max(16px, env(safe-area-inset-left))",
        }}
      >
        <h1 style={{ margin: "0 0 12px", fontSize: 22, lineHeight: 1.3, fontWeight: ctx.tema.peso, letterSpacing: "-0.035em" }}>
          Consistent<span style={{ color: legivel(C.aero) }}>Fit</span>
        </h1>

        {ilegivel && (
          <div
            role="alert"
            style={{ ...est.card, marginBottom: 16, borderLeft: `4px solid ${C.perigo}`, fontSize: 15, lineHeight: 1.5 }}
          >
            Os dados guardados neste aparelho não puderam ser lidos, por isso o app abriu vazio. Nada foi jogado fora:
            o original está guardado à parte. Se você tem um backup, importe em <strong>Dados</strong>.
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
              <button
                style={{ ...est.ghost, flex: "1 0 auto" }}
                onClick={() => baixarArquivo("consistentfit-original.json", dadosIlegiveis() ?? "")}
              >
                Baixar original
              </button>
              <button
                style={{ ...est.ghost, flex: "1 0 auto" }}
                onClick={() => {
                  if (!confirm("Descartar o original dos dados que não puderam ser lidos? Não dá para desfazer.")) return;
                  esquecerIlegiveis();
                  setIlegivel(false);
                  // tira de vez o registro estragado do lugar, senão o aviso voltaria na próxima abertura
                  pendente.current = true;
                  gravar();
                }}
              >
                Descartar
              </button>
            </div>
          </div>
        )}

        {aba === "mes" && (
          <Mes
            dados={dados}
            cursor={cursor}
            navegar={navegar}
            sel={sel}
            setSel={setSel}
            setDia={setDia}
            addAg={addAg}
            upAg={upAg}
            delAg={delAg}
            addSalvo={addSalvo}
            totais={totais}
            hojeIso={hoje}
          />
        )}

        {aba === "ano" && (
          <Ano
            totais={totais}
            ano={ano}
            hojeIso={hoje}
            mudarAno={(anos) => navegar(anos * 12)}
            metaAno={dados.metaAno}
            setMeta={(n) => mudar((d) => ({ ...d, metaAno: n }))}
            anotacoes={dados.anotacoes}
            setAnotacoes={(t) => mudar((d) => ({ ...d, anotacoes: t }))}
          />
        )}

        {aba === "treinos" && (
          <>
            <div style={{ display: "flex", gap: 4, background: C.deep, padding: 4, borderRadius: ctx.tema.raioP + 2, marginBottom: 16 }}>
              {([["salvos", "Treinos"], ["exercicios", "Exercícios"]] as const).map(([k, l]) => (
                <button key={k} className="toque" aria-pressed={subTreinos === k} style={tab(subTreinos === k)} onClick={() => setSubTreinos(k)}>
                  {l}
                </button>
              ))}
            </div>
            {subTreinos === "salvos" ? (
              <Biblioteca
                salvos={dados.salvos}
                exercicios={dados.exercicios}
                addSalvo={addSalvo}
                upSalvo={upSalvo}
                delSalvo={delSalvo}
                trazerSalvo={trazerSalvo}
                hojeIso={hoje}
                hoje={dados.dias[hoje] || {}}
                setDia={(patch) => setDia(hoje, patch)}
              />
            ) : (
              <Exercicios
                exercicios={dados.exercicios}
                hojeIso={hoje}
                addEx={addEx}
                renomearEx={renomearEx}
                delEx={delEx}
                abertas={areasAbertas}
                setAbertas={setAreasAbertas}
              />
            )}
          </>
        )}

        {aba === "tema" && (
          <Aparencia temaAtual={dados.tema} setTema={setTema} cores={dados.cores} setCor={setCor} />
        )}

        {aba === "dados" && (
          <Ajustes
            dados={dados}
            importar={async (d) => {
              // as fotos do arquivo vão para o depósito antes de os dados trocarem
              const { dados: novo, perdidas } = await internalizarFotos(comTudoDoApp(d));
              const antigas = fotosDe(dadosRef.current);
              salvar(novo); // se não couber, falha aqui, com os dados de antes ainda no lugar
              setSel(null);
              mudar(() => novo);
              esquecerRascunhos();
              // só agora, com o novo já gravado, as fotos de antes ficaram sem dono
              apagarFotos(antigas).catch(() => {});
              ajustarFotos(fotosDe(novo)).catch(() => {});
              return perdidas;
            }}
            apagarTudo={() => {
              setSel(null);
              limparFotos().catch(() => {});
              esquecerRascunhos();
              esquecerIlegiveis();
              esquecerCopiaDeAntes();
              setIlegivel(false);
              // preferências de aparência não são dados de treino: sobrevivem ao "apagar tudo"
              mudar((d) => comTudoDoApp({ ...VAZIO, tema: d.tema, cores: d.cores }));
            }}
          />
        )}

        <p style={{ ...est.eyebrow, textAlign: "center", margin: "32px 0 0" }}>constância antes de intensidade</p>
      </div>

      <BarraAbas
        atual={aba}
        aoTocar={irPara}
        // sem conseguir gravar, tudo o que for marcado se perde ao fechar o app: o
        // aviso fica preso à barra, à vista em qualquer ponto da tela
        aviso={erro ? (
          <p
            role="alert"
            style={{ margin: 0, padding: "10px 16px", borderLeft: `4px solid ${C.perigo}`, borderBottom: `1px solid ${C.line}`, fontSize: 14, lineHeight: 1.45, color: C.ink }}
          >
            <strong>O app não está conseguindo salvar.</strong> Exporte um backup em Dados agora: até isso se resolver, o
            que você marcar pode se perder ao fechar.
          </p>
        ) : versaoNova && (
          <div
            role="status"
            style={{ display: "flex", alignItems: "center", justifyContent: "center", flexWrap: "wrap", gap: "4px 14px", padding: "8px 16px", borderBottom: `1px solid ${C.line}`, fontSize: 15, color: C.ink }}
          >
            Chegou uma versão nova do app.
            <button style={{ ...primario(), minHeight: 44, fontSize: 15 }} onClick={() => location.reload()}>Atualizar</button>
          </div>
        )}
      />
      </AcoesCtx.Provider>
    </TemaCtx.Provider>
  );
}

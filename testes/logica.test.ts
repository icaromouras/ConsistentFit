/**
 * Testes da lógica pura (texto do treino, agenda, renomeação, backup).
 * Rodam com o próprio Node, sem dependência nenhuma: npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import {
  anunciosDeSubgrupo, comMedidaJunta, ehItem, indiceDoCatalogo, nomesDoTreino, partesDaLinha, partirSubgrupo,
  progresso,
} from "../src/treino-texto.ts";
import { agendadosNoDia, patchRepeticao, renomearExercicio, lerBackup, VAZIO } from "../src/dados.ts";
import { chaveDoExercicio, comBiblioteca, itemEquivalente } from "../src/biblioteca.ts";
import { ITENS } from "../src/biblioteca-itens.ts";
import {
  MAX_ANOTACOES, anotacoesDe, anotarCarga, apagarCarga, cargaNoDia, comMedida, marcasDoEixo, mudanca, serieDe,
} from "../src/carga.ts";
import { inserirNoTexto, sugerirCategoria, tiposDoTexto, tiposDoTreino } from "../src/areas.ts";
import {
  abrirLinha, arrumarTexto, escreverLinha, juntarTreino, removerLinha, removerSecao, temTreino, textoDaLinha, tirarTreino,
} from "../src/montagem.ts";
import { TEMAS, contraste, corLegivel, textoSobre, type Paleta } from "../src/temas.ts";
import { PRONTOS, comTudoDoApp, prontosExcluidos, trazerPronto } from "../src/treinos-prontos.ts";
import type { Agendamento, Dados, Exercicio, TreinoSalvo } from "../src/types.ts";

const ag = (extra: Partial<Agendamento> = {}): Agendamento => ({
  id: "a", texto: "PEITO\n- Supino", tipos: ["f"], inicio: "2026-12-01", repet: "semanal", diasSemana: [2], ...extra,
});
const ex = (nome: string, extra: Partial<Exercicio> = {}): Exercicio => ({ id: nome, area: "peito", nome, ...extra });
const caiEm = (a: Agendamento, k: string) => agendadosNoDia([a], k).length === 1;

test("separa nome e séries pelo travessão, mesmo com hífen no nome", () => {
  assert.deepEqual(partesDaLinha("- Supino reto — 4x10"), { nome: "Supino reto", detalhe: "4x10" });
  assert.deepEqual(partesDaLinha("- Remada - pegada neutra — 3x12"), { nome: "Remada - pegada neutra", detalhe: "3x12" });
  assert.deepEqual(partesDaLinha("- Supino reto — "), { nome: "Supino reto", detalhe: "" });
});

test("reconhece as séries do jeito que se digita no celular", () => {
  assert.deepEqual(partesDaLinha("- Supino reto - 4x10"), { nome: "Supino reto", detalhe: "4x10" });
  assert.deepEqual(partesDaLinha("- Supino reto – 4x10"), { nome: "Supino reto", detalhe: "4x10" });
  assert.deepEqual(partesDaLinha("- Supino reto: 4x10"), { nome: "Supino reto", detalhe: "4x10" });
  assert.deepEqual(partesDaLinha("- Supino reto 4x10"), { nome: "Supino reto", detalhe: "4x10" });
  assert.deepEqual(partesDaLinha("- Paralelas 3x até a falha"), { nome: "Paralelas", detalhe: "3x até a falha" });
  assert.deepEqual(partesDaLinha("- Leg press 45 - 4x12"), { nome: "Leg press 45", detalhe: "4x12" });
  assert.deepEqual(partesDaLinha("- Mobilidade 90/90 2x8"), { nome: "Mobilidade 90/90", detalhe: "2x8" });
});

test("não inventa séries onde não há", () => {
  for (const nome of ["Remada - pegada neutra", "Leg press 45°", "Supino 8–12 reps", "Treino das 12:30", "Extensão de tríceps", "Agachamento 1/2", "[Médio] Supino reto"]) {
    assert.deepEqual(partesDaLinha(`- ${nome}`), { nome, detalhe: "" });
  }
});

test("aceita os marcadores de lista de quem cola de outro app", () => {
  assert.ok(ehItem("- Supino") && ehItem("• Supino") && ehItem("  – Supino"));
  assert.ok(!ehItem("PEITO") && !ehItem("*PEITO*") && !ehItem(""));
  assert.equal(partesDaLinha("• Supino — 4x10").nome, "Supino");
  assert.deepEqual(progresso("PEITO\n• Supino — 4x10\n- Crucifixo", ["supino"]), { total: 2, feitos: 1 });
});

test("um treino acha o exercício mesmo se o subgrupo mudou ou o acento difere", () => {
  const achar = indiceDoCatalogo([ex("[Médio] Supino reto"), ex("Rosca direta")]);
  for (const n of ["[Médio] Supino reto", "[medio] supino reto", "[Superior] Supino reto", "Supino reto", " SUPINO  RETO "]) {
    assert.equal(achar(n)?.nome, "[Médio] Supino reto", n);
  }
  assert.equal(achar("Supino"), undefined);
  assert.equal(achar(""), undefined);
});

test("na dúvida entre dois exercícios, não liga a nenhum", () => {
  const achar = indiceDoCatalogo([ex("[Lateral] Elevação"), ex("[Frontal] Elevação")]);
  assert.equal(achar("[Lateral] Elevação")?.nome, "[Lateral] Elevação");
  assert.equal(achar("Elevação"), undefined);
});

test("cada seção anuncia os seus subgrupos, uma vez por sequência", () => {
  const l = "PEITO\n- [Superior] A\n- [Superior] B\n- [Médio] C\n\nOMBRO\n- [Superior] D\n- E".split("\n");
  assert.deepEqual(anunciosDeSubgrupo(l), [null, "Superior", null, "Médio", null, null, "Superior", null]);
  assert.deepEqual(partirSubgrupo("[Superior]"), { grupo: null, nome: "[Superior]" });
});

test("treino mensal no dia 31 cai no último dia dos meses curtos", () => {
  const a = ag({ repet: "mensal", inicio: "2026-10-31" });
  assert.ok(caiEm(a, "2026-10-31") && caiEm(a, "2026-11-30") && caiEm(a, "2026-12-31") && caiEm(a, "2027-02-28") && caiEm(a, "2028-02-29"));
  assert.ok(!caiEm(a, "2026-12-30") && !caiEm(a, "2027-02-27") && !caiEm(a, "2026-09-30"));
  const b = ag({ repet: "mensal", inicio: "2026-10-15" });
  assert.ok(caiEm(b, "2026-11-15") && !caiEm(b, "2026-11-30"));
});

test("quinzenal alterna as semanas, inclusive na virada do ano", () => {
  const a = ag({ repet: "quinzenal", inicio: "2026-12-01" });
  assert.deepEqual(["2026-12-01", "2026-12-08", "2026-12-15", "2026-12-22", "2026-12-29", "2027-01-05", "2027-01-12"].filter((k) => caiEm(a, k)),
    ["2026-12-01", "2026-12-15", "2026-12-29", "2027-01-12"]);
});

test("trocar a repetição mantém o treino no dia em que se está", () => {
  for (const repet of ["nunca", "semanal", "quinzenal", "mensal"] as const) {
    for (const de of ["nunca", "semanal", "quinzenal", "mensal"] as const) {
      // terça 22/dez cai em semana ímpar do quinzenal; sexta 1º/jan cai em outro dia da semana
      for (const [k, dias] of [["2026-12-22", [2]], ["2027-01-01", [2, 5]]] as const) {
        const a = ag({ repet: de, diasSemana: [...dias] });
        const novo = { ...a, ...patchRepeticao(a, repet, k) };
        assert.equal(novo.repet, repet);
        assert.ok(caiEm(novo, k), `de ${de} para ${repet}, visto em ${k}`);
      }
    }
  }
});

test("trocar a repetição preserva o começo quando pode", () => {
  assert.equal({ ...ag(), ...patchRepeticao(ag(), "semanal", "2026-12-22") }.inicio, "2026-12-01");
  assert.equal({ ...ag(), ...patchRepeticao(ag(), "quinzenal", "2026-12-15") }.inicio, "2026-12-01");
  assert.equal({ ...ag(), ...patchRepeticao(ag(), "nunca", "2026-12-22") }.inicio, "2026-12-22");
});

const base = (): Dados => ({
  ...VAZIO,
  exercicios: [ex("[Médio] Supino reto", { id: "e1" }), ex("Crucifixo", { id: "e2" })],
  agendamentos: [ag({ texto: "PEITO\n- [Médio] Supino reto — 4x10\n- Crucifixo — 3x12" })],
  salvos: [{ id: "s", cat: "peito", nome: "A", texto: "PEITO\n- Supino reto - 4x8\nSupino reto é o principal" }],
  dias: { "2026-12-01": { f: true, feitos: ["[médio] supino reto", "crucifixo"] }, "2026-12-08": { feitos: ["supino reto"] } },
});

test("na tela, o número não se separa da medida na quebra de linha", () => {
  assert.equal(comMedidaJunta("4x8 · suba em 1 ou 2 s · descanso 2 min"), "4x8 · suba em 1 ou 2\u00a0s · descanso 2\u00a0min");
  assert.equal(comMedidaJunta("3x10 a 12 · 8 sem carga · 2 séries · 90s"), "3x10 a 12 · 8 sem carga · 2 séries · 90s");
});

test("renomear no catálogo leva junto treinos e marcações de feito", () => {
  const r = renomearExercicio(base(), "e1", "[Superior] Supino inclinado");
  assert.deepEqual(r.exercicios.map((e) => e.nome), ["[Superior] Supino inclinado", "Crucifixo"]);
  assert.equal(r.agendamentos[0].texto, "PEITO\n- [Superior] Supino inclinado — 4x10\n- Crucifixo — 3x12");
  // o treino antigo, sem subgrupo, era o mesmo exercício; o texto livre não é item e fica como está
  assert.equal(r.salvos[0].texto, "PEITO\n- [Superior] Supino inclinado - 4x8\nSupino reto é o principal");
  assert.deepEqual(r.dias["2026-12-01"].feitos, ["[superior] supino inclinado", "crucifixo"]);
  assert.deepEqual(r.dias["2026-12-08"].feitos, ["[superior] supino inclinado"]);
  assert.equal(r.dias["2026-12-01"].f, true);
});

test("renomear não mexe em nada quando dois exercícios têm o mesmo nome", () => {
  const d = base();
  d.exercicios.push(ex("Prancha", { id: "p1", area: "core" }), ex("Prancha", { id: "p2", area: "mobilidade" }));
  d.salvos[0].texto = "CORE\n- Prancha";
  const r = renomearExercicio(d, "p2", "Prancha lateral");
  assert.equal(r.exercicios[3].nome, "Prancha lateral");
  assert.equal(r.salvos[0].texto, "CORE\n- Prancha");
});

test("batizar um exercício novo não toca nos treinos", () => {
  const d = base();
  d.exercicios.push(ex("", { id: "novo" }));
  const r = renomearExercicio(d, "novo", "Supino reto");
  assert.equal(r.exercicios[2].nome, "Supino reto");
  assert.equal(r.salvos, d.salvos);
});

test("nomes do treino: só os itens, na chave usada para marcar feito", () => {
  assert.deepEqual(nomesDoTreino("PEITO\n- [Médio] Supino — 4x10\ntexto\n- Crucifixo"), ["[médio] supino", "crucifixo"]);
});

test("inserir agrupa por área e subgrupo", () => {
  let t = inserirNoTexto("", "peito", "[Superior] Inclinado");
  t = inserirNoTexto(t, "costas", "Remada");
  t = inserirNoTexto(t, "peito", "[Médio] Reto");
  t = inserirNoTexto(t, "peito", "[Superior] Crucifixo");
  t = inserirNoTexto(t, "peito", "Flexão");
  assert.equal(t, "PEITO\n- Flexão — \n- [Superior] Inclinado — \n- [Superior] Crucifixo — \n- [Médio] Reto — \n\nCOSTAS\n- Remada — ");
  assert.equal(sugerirCategoria(t), "combinado");
  assert.deepEqual(tiposDoTexto("CORE\n- x\n\nPEITO\n- y"), ["f", "c"]);
});

test("backup: conta só dias treinados, conta exercícios e avisa o que descartou", () => {
  const r = lerBackup(JSON.stringify({ dados: { ...base(), dias: { "2026-12-01": { f: true }, "2026-12-02": { nota: "descanso" } },
    exercicios: [ex("A"), ex(""), ex("B", { id: "b", fotos: ["data:image/svg+xml;base64,AAAA", "data:image/jpeg;base64,AAAA"] })] } }));
  assert.ok(r);
  assert.deepEqual(r.resumo, { dias: 1, agendamentos: 1, salvos: 1, exercicios: 2 });
  assert.equal(Object.keys(r.dados.dias).length, 2);
  assert.equal(r.dados.exercicios[1].fotos?.length, 1);
  assert.equal(r.descartados, 2); // o exercício sem nome e a foto em formato não aceito
  assert.equal(lerBackup("{}"), null);
  assert.equal(lerBackup("isto não é json"), null);
});

test("juntar um treino salvo marca, e tirar desfaz", () => {
  const peito = { id: "p", cat: "peito" as const, nome: "Peito 1", texto: "PEITO\n- [Médio] Supino — 4x10\n- Crucifixo — 3x12" };
  const biceps = { id: "b", cat: "biceps" as const, nome: "Bíceps", texto: "- Rosca direta — 4x10" };
  const corrida = { id: "c", cat: "aerobico" as const, nome: "Corrida leve", texto: "5 km em ritmo de conversa" };
  let t = juntarTreino("", peito);
  t = juntarTreino(t, biceps);
  t = juntarTreino(t, corrida);
  assert.equal(t, "PEITO\n- [Médio] Supino — 4x10\n- Crucifixo — 3x12\n\nBÍCEPS\n- Rosca direta — 4x10\n\nAERÓBICO\n5 km em ritmo de conversa");
  assert.ok(temTreino(t, peito) && temTreino(t, biceps) && temTreino(t, corrida));
  // mudar as séries não desmarca; tirar um exercício, sim
  assert.ok(temTreino(t.replace("3x12", "3x15 leve"), peito));
  assert.ok(!temTreino(t.replace("- Crucifixo — 3x12\n", ""), peito));
  assert.equal(tirarTreino(t, corrida), "PEITO\n- [Médio] Supino — 4x10\n- Crucifixo — 3x12\n\nBÍCEPS\n- Rosca direta — 4x10");
  assert.equal(tirarTreino(tirarTreino(t, corrida), peito), "BÍCEPS\n- Rosca direta — 4x10");
  assert.ok(!temTreino("", peito));
});

test("desmarcar um treino tira uma ocorrência só do que ele divide com outro", () => {
  const a = { id: "a", cat: "peito" as const, nome: "A", texto: "PEITO\n- Supino — 4x10\n- Crucifixo — 3x12" };
  const b = { id: "b", cat: "peito" as const, nome: "B", texto: "PEITO\n- Supino — 5x5\n- Paralelas — 3x8" };
  const t = juntarTreino(juntarTreino("", a), b);
  assert.equal(tirarTreino(t, a), "PEITO\n- Supino — 5x5\n- Paralelas — 3x8");
  assert.ok(temTreino(tirarTreino(t, a), b));
});

test("ajustar uma linha esconde o colchete e o devolve ao gravar", () => {
  const t = "PEITO\n- [Médio] Supino reto — \n- Crucifixo\n5 km leve";
  const l = abrirLinha(t, 1);
  assert.equal(l.valor, "Supino reto — ");
  assert.equal(escreverLinha(t, l, "Supino reto — 4x10").split("\n")[1], "- [Médio] Supino reto — 4x10");
  assert.equal(escreverLinha(t, l, "[Superior] Supino — 4x10").split("\n")[1], "- [Superior] Supino — 4x10");
  // esvaziar some com a linha na hora de guardar, sem mexer nas outras enquanto se digita
  const vazia = escreverLinha(t, l, "");
  assert.equal(vazia.split("\n").length, 4);
  assert.equal(arrumarTexto(vazia), "PEITO\n- Crucifixo\n5 km leve");
  // o título segue sendo título, e a linha livre não vira exercício
  assert.equal(escreverLinha(t, abrirLinha(t, 0), "Peito e ombro").split("\n")[0], "PEITO E OMBRO");
  assert.equal(escreverLinha(t, abrirLinha(t, 3), "6 km leve").split("\n")[3], "6 km leve");
  assert.equal(textoDaLinha("- [Glúteo] Abdução — 3x15"), "Abdução — 3x15");
  assert.equal(textoDaLinha("- [Glúteo] Abdução — "), "Abdução");
});

test("tirar a última linha de uma seção leva o título junto", () => {
  assert.equal(removerLinha("PEITO\n- A\n\nCORE\n- B", 1), "CORE\n- B");
  assert.equal(removerSecao("PEITO\n- A\n- B\n\nCORE\n- C", 0), "CORE\n- C");
});

const FUNDOS = ["paper", "panel", "deep", "agenda"] as const;

test("textos e contornos têm contraste para ler no celular, nos quatro temas", () => {
  for (const { nome, p } of TEMAS) {
    const passa = (cor: keyof Paleta, fundo: keyof Paleta, minimo: number) => {
      const c = contraste(p[cor], p[fundo]);
      assert.ok(c >= minimo, `${nome}: ${cor} sobre ${fundo} dá ${c.toFixed(2)}, e precisa de ${minimo}`);
    };
    for (const fundo of FUNDOS) {
      passa("ink", fundo, 4.5);
      passa("soft", fundo, 4.5);
      if (fundo !== "deep") passa("perigo", fundo, 4.5);
      if (fundo !== "deep") passa("borda", fundo, 3);
    }
    passa("agendaInk", "agenda", 4.5);
    passa("onDark", "ink", 4.5);
  }
});

test("o número do dia se lê sobre qualquer combinação das cores do tema, sem halo", () => {
  for (const { nome, p } of TEMAS) {
    const [f, c, a] = [p.forca, p.core, p.aero];
    for (const cores of [[f], [c], [a], [f, c], [f, a], [c, a], [f, c, a]]) {
      const { color, textShadow } = textoSobre(cores, p);
      assert.equal(textShadow, undefined, `${nome}: ${cores} precisou de halo`);
      for (const fundo of cores) assert.ok(contraste(String(color), fundo) >= 4.5, `${nome}: ${color} sobre ${fundo}`);
    }
  }
});

test("cor personalizada extrema é ajustada para continuar legível como texto", () => {
  for (const { nome, p } of TEMAS) {
    for (const cor of ["#ffff00", "#ffffff", "#000000", "#000080", "#00ff00", "#808080"]) {
      const lida = corLegivel(cor, p);
      for (const fundo of FUNDOS) {
        assert.ok(contraste(lida, p[fundo]) >= 4.5, `${nome}: ${cor} virou ${lida}, ilegível sobre ${fundo}`);
      }
    }
    // amarelo e azul-marinho na mesma célula: nenhum texto serve nos dois, então entra o halo
    assert.ok(textoSobre(["#ffff00", "#000080"], p).textShadow);
  }
});

/* ---------- os exercícios que vêm com o app ---------- */

const catalogo = (exercicios: Exercicio[] = [], extra: Partial<Dados> = {}) => comBiblioteca({ ...VAZIO, exercicios, ...extra });
const doApp = (id: string, d: Dados) => d.exercicios.filter((e) => e.modelo === id || itemEquivalente(e)?.id === id);

test("a biblioteca não tem dois nomes para o mesmo exercício, e toda ela tem imagem e texto", () => {
  const donos = new Map<string, Set<string>>();
  for (const i of ITENS) {
    for (const n of [i.nome, ...i.outros]) {
      const k = chaveDoExercicio(n);
      donos.set(k, (donos.get(k) ?? new Set()).add(i.id));
      assert.equal(itemEquivalente({ area: i.area, nome: n })?.id, i.id, `"${n}" (${i.id})`);
    }
    for (const q of ["1", "2", "m"]) assert.ok(existsSync(`public/exercicios/${i.id}-${q}.webp`), `${i.id}-${q}`);
    assert.ok(i.obs.length > 60 && i.obs.length < 330, `${i.id}: ${i.obs.length} letras`);
    assert.ok(!i.nome.includes("—") && partesDaLinha(`- ${i.nome} — 3x10`).nome === i.nome);
  }
  assert.equal(readdirSync("public/exercicios").length, ITENS.length * 3);
  // o mesmo nome em duas áreas só vale quando são mesmo dois exercícios
  assert.deepEqual([...donos.values()].filter((ids) => ids.size > 1).map((ids) => [...ids].sort().join(" ")).sort(), [
    "coice-polia kickback-polia", "remada-alta remada-alta-deltoide-posterior",
  ]);
});

test("a biblioteca entra uma vez só, e o que foi excluído não volta", () => {
  const d = catalogo();
  assert.equal(d.exercicios.length, ITENS.length);
  assert.equal(new Set(d.exercicios.map((e) => e.id)).size, ITENS.length);
  assert.equal(comBiblioteca(d), d);
  const sem = { ...d, exercicios: d.exercicios.slice(1) };
  assert.equal(comBiblioteca(sem), sem);
  // um exercício acrescentado ao app no futuro entra sozinho
  const antes = { ...sem, exercicios: sem.exercicios.filter((e) => e.modelo !== "face-pull"), biblioteca: d.biblioteca!.filter((i) => i !== "face-pull") };
  assert.equal(comBiblioteca(antes).exercicios.length, sem.exercicios.length);
});

test("reconhece o que a pessoa já cadastrou, escrito do jeito dela", () => {
  const casos: [Exercicio["area"], string, string][] = [
    ["inferiores", "[Glúteo] Abdução com pé no cabo", "abducao-polia"],
    ["inferiores", "bulgaro", "agachamento-bulgaro-halteres"],
    ["inferiores", "[Quadríceps] AGACHAMENTO SMITH", "agachamento-smith"],
    ["inferiores", "Hip thrust no smith", "elevacao-pelvica-smith"],
    ["peito", "[Superior] Supino inclinado halter", "supino-inclinado-halteres"],
    ["peito", "[Medio] Supino halteres", "supino-reto-halteres"],
    ["peito", "Cross over", "crossover-media"],
    ["costas", "Pulley frente", "puxada-aberta"],
    ["costas", "Serrote", "remada-serrote"],
    ["peito", "Pull over", "pullover-halter"],
    ["triceps", "Corda", "triceps-corda"],
    ["triceps", "Tríceps pulley", "triceps-barra-polia"],
    ["biceps", "Martelo", "rosca-martelo-halteres"],
    ["ombro", "Elevação Lateral", "elevacao-lateral-halteres"],
    ["peito", "[Medio] Crucifixo na polia na altura do peito", "crossover-media"],
    ["peito", "Crucifixo na polia", "crossover-media"],
    ["peito", "Crucifixo na polia de cima para baixo", "crossover-alta"],
    ["peito", "Crossover na altura dos ombros", "crossover-media"],
    ["peito", "Crucifixo na polia no banco inclinado", "crucifixo-inclinado-polia"],
    ["costas", "Puxada alta aberta", "puxada-aberta"],
    ["costas", "Pullover na polia com corda", "pulldown-corda"],
    ["biceps", "Bíceps corda", "rosca-martelo-corda"],
    ["triceps", "Tríceps corda na polia alta", "triceps-corda"],
    ["inferiores", "Glúteo coice no cabo", "coice-polia"],
    ["inferiores", "Kickback no cabo", "coice-polia"],
    ["triceps", "Kickback no cabo", "kickback-polia"],
    ["biceps", "Rosca concentrada com alteres", "rosca-concentrada"],
    ["costas", "Remada alta na polia", "remada-alta-deltoide-posterior"],
    ["ombro", "Remada alta na polia", "remada-alta"],
    ["core", "Prancha", "prancha-frontal"],
    ["mobilidade", "Gato e vaca", "cat-cow"],
  ];
  for (const [area, nome, id] of casos) {
    const d = catalogo([{ id: "meu", area, nome, carga: "20 kg" }]);
    assert.equal(d.exercicios.length, ITENS.length, `${nome} foi repetido`);
    assert.deepEqual(doApp(id, d).map((e) => e.id), ["meu"], nome);
    // o nome fica como ela escreveu; só ganha subgrupo se estava solto
    const [antes, depois] = [nome, d.exercicios[0].nome].map(partirSubgrupo);
    assert.equal(depois.nome.replace("halteres", "alteres"), antes.nome.replace("halteres", "alteres"));
    if (antes.grupo) assert.equal(depois.grupo, antes.grupo);
    assert.equal(d.exercicios[0].carga, "20 kg");
    assert.equal(d.exercicios[0].modelo, id);
  }
});

test("não confunde variações feitas em outro aparelho ou ângulo", () => {
  const outros: [Exercicio["area"], string][] = [
    ["peito", "[Superior] Supino inclinado"], ["peito", "[Medio] Supino reto"], ["peito", "[Superior] Flexão"],
    ["peito", "[Superior] Crossover"], ["inferiores", "Agachamento livre"], ["inferiores", "Stiff"], ["triceps", "Tríceps testa"],
    ["inferiores", "Cadeira abdutora"], ["peito", "[Inferior] Supino declinado com barra"], ["costas", "Remada curvada"],
    ["ombro", "Remada alta com barra"], ["core", "Extensão lombar na bola"], ["inferiores", "Leg press"],
  ];
  for (const [area, nome] of outros) assert.equal(itemEquivalente({ area, nome }), undefined, nome);
});

test("não mexe no que a pessoa escreveu nem troca as fotos dela", () => {
  const meu = ex("[Medio] Supino reto com halteres", { obs: "Meu jeito", fotos: ["f-1"] });
  const vazio = ex("[Medio] Crucifixo com halteres");
  const d = catalogo([meu, vazio]);
  assert.deepEqual(d.exercicios[0], { ...meu, modelo: undefined });
  assert.equal(d.exercicios[1].modelo, "crucifixo-reto-halteres");
  assert.ok(d.exercicios[1].obs);
  assert.equal(d.exercicios[1].nome, vazio.nome);
});

test("o nome que era apelido de outro exercício passa para o que ganhou só para ele", () => {
  const item = (id: string) => ITENS.find((i) => i.id === id)!;
  const novo = "supino-baixo-para-cima-halteres", antigo = "supino-declinado-halteres";
  const meu = { ...ex("[Inferior] Supino inclinado de baixo pra cima com halteres", { carga: "10 kg", modelo: antigo, obs: item(antigo).obs }), id: "s" };
  const meu2 = { ...meu, id: "t", obs: "Do meu jeito" };
  const extra = { biblioteca: ITENS.map((i) => i.id).filter((i) => i !== novo), unificado: true };
  const d = catalogo([meu, meu2], extra);
  assert.deepEqual(d.exercicios, [
    { ...meu, modelo: novo, obs: item(novo).obs },
    { ...meu2, modelo: novo },
    // o que emprestava a figura constava como entregue, mas não estava na lista: chega agora
    { id: `app-${antigo}`, area: "peito", nome: "[Inferior] Supino declinado com halteres", obs: item(antigo).obs, modelo: antigo },
  ]);
  // depois de entregue, não mexe mais
  assert.equal(comBiblioteca(d), d);
  // e o de verdade, com o banco declinado, continua com a figura dele
  const outro = ex("Supino declinado com halteres", { modelo: antigo, obs: item(antigo).obs });
  assert.deepEqual(catalogo([outro], extra).exercicios.map((e) => e.modelo), [antigo, novo]);
  assert.deepEqual(catalogo([outro, meu], extra).exercicios, [outro, { ...meu, modelo: novo, obs: item(novo).obs }]);
});

test("os novos entram nos subgrupos que a pessoa já usa, com a grafia dela", () => {
  const d = catalogo([ex("[medio] Flexão"), ex("[Posteriores] Mesa flexora", { area: "inferiores" }), ex("[Frontal] Meu", { area: "ombro" })]);
  const nome = (id: string) => d.exercicios.find((e) => e.modelo === id)!.nome;
  assert.equal(nome("supino-reto-smith"), "[medio] Supino reto no Smith");
  assert.equal(nome("stiff-halteres"), "[Posteriores] Stiff com halteres");
  assert.equal(nome("desenvolvimento-smith"), "[Frontal] Desenvolvimento no Smith");
  assert.equal(nome("rosca-spider"), "Rosca spider no banco inclinado");
});

test("o backup leva o que já foi entregue e recusa imagem que não existe", () => {
  const d = catalogo();
  const sem = { ...d, exercicios: d.exercicios.slice(5) };
  const volta = lerBackup(JSON.stringify({ dados: sem }))!.dados;
  assert.equal(comBiblioteca(volta).exercicios.length, ITENS.length - 5);
  assert.equal(volta.exercicios[0].modelo, sem.exercicios[0].modelo);
  const falso = lerBackup(JSON.stringify({ dados: { ...VAZIO, exercicios: [{ ...ex("Meu"), modelo: "../x" }], biblioteca: ["nada", 3] } }))!.dados;
  assert.equal(falso.exercicios[0].modelo, undefined);
  assert.deepEqual(falso.biblioteca, []);
  // backup de antes da biblioteca: ela entra na importação
  const antigo = lerBackup(JSON.stringify({ dados: { ...VAZIO, exercicios: [ex("Meu")] } }))!.dados;
  assert.equal(comBiblioteca(antigo).exercicios.length, ITENS.length + 1);
});

test("o tipo do treino vem dos cabeçalhos e, sem eles, do catálogo", () => {
  const achar = indiceDoCatalogo([ex("Prancha", { area: "core" }), ex("Supino"), ex("Gato", { area: "mobilidade" })]);
  assert.deepEqual(tiposDoTreino("CORE\n- Supino", achar), ["c"]);
  assert.deepEqual(tiposDoTreino("- Prancha — 45s\n- Supino 3x10", achar), ["f", "c"]);
  assert.deepEqual(tiposDoTreino("- Gato\n- Outro", achar), []);
  // aquecer com um agachamento não faz do dia um dia de força
  assert.deepEqual(tiposDoTreino("AQUECIMENTO\n- Supino — 10", achar), []);
  assert.deepEqual(tiposDoTreino("AQUECIMENTO:\n- Supino\n\nPARTE PRINCIPAL\n- Prancha", achar), ["c"]);
});

test("equilíbrio e agilidade é uma área como as outras, sem contar como força, core ou aeróbico", () => {
  const nome = "[Agilidade] Deslocamento lateral";
  const texto = inserirNoTexto("", "equilibrio", nome);
  assert.equal(texto, `EQUILÍBRIO E AGILIDADE\n- ${nome} — `);
  assert.deepEqual(tiposDoTexto(texto), []);
  assert.equal(sugerirCategoria(texto), "equilibrio");
  const d = { ...VAZIO, exercicios: [ex(nome, { area: "equilibrio" })], salvos: [{ id: "s", cat: "equilibrio", nome: "Meu", texto }] };
  const { dados, descartados } = lerBackup(JSON.stringify({ dados: d }))!;
  assert.equal(descartados, 0);
  assert.deepEqual([dados.exercicios[0].area, dados.salvos[0].cat], ["equilibrio", "equilibrio"]);
});

test("junta a cópia do app com o exercício da pessoa que só agora é reconhecido", () => {
  const cheio = catalogo();
  const meu = ex("[Medio] Crucifixo na polia na altura do peito", { id: "meu", carga: "15 kg" });
  const com = (extra = {}, e: Exercicio = meu) => ({ ...cheio, exercicios: [e, ...cheio.exercicios], ...extra });
  const r = comBiblioteca(com());
  assert.equal(r.exercicios.length, ITENS.length);
  assert.deepEqual([r.exercicios[0].nome, r.exercicios[0].carga, r.exercicios[0].modelo], [meu.nome, "15 kg", "crossover-media"]);
  assert.ok(!r.exercicios.some((e) => e.id === "app-crossover-media"));
  assert.equal(comBiblioteca(r), r);
  // com foto dela, fica a foto
  const comFoto = comBiblioteca(com({}, { ...meu, fotos: ["f1"] })).exercicios[0];
  assert.deepEqual([comFoto.fotos, comFoto.modelo], [["f1"], undefined]);
  // a cópia que já está num treino, ou que ela mudou, não sai
  const emUso = com({ salvos: [{ id: "s", cat: "peito" as const, nome: "A", texto: "PEITO\n- [Médio] Crucifixo na polia na altura do peito — 3x12" }] });
  assert.equal(comBiblioteca(emUso), emUso);
  const mudada = { ...cheio, exercicios: [meu, ...cheio.exercicios.map((e) => e.id === "app-crossover-media" ? { ...e, carga: "10 kg" } : e)] };
  assert.equal(comBiblioteca(mudada), mudada);
});

/** Um catálogo de antes da lista única: exercícios da pessoa, cópias do app e treinos que citam os dois. */
const antesDaListaUnica = (): Dados => ({
  ...VAZIO,
  biblioteca: ["puxada-aberta", "triceps-frances-polia", "afundo-halteres", "crucifixo-inverso-inclinado", "supino-reto-smith"],
  exercicios: [
    { id: "a", area: "triceps", nome: "[CABEÇA LONGA] Tríceps francês na polia", obs: "Cotovelo parado", modelo: "triceps-frances-polia" },
    { id: "b", area: "triceps", nome: "   [CABEÇA LONGA] Extensão de tríceps acima da cabeça na polia", carga: "20 kg", cargaEm: "2026-12-01" },
    { id: "app-puxada-aberta", area: "costas", nome: "[Dorsal] Puxada frontal aberta", carga: "50 kg", cargaEm: "2026-12-10", modelo: "puxada-aberta" },
    { id: "c", area: "costas", nome: "[DORSAL (latíssimo)] Puxada alta pronada (aberta) ", carga: "45 kg", cargaEm: "2026-11-01", fotos: ["f1"] },
    { id: "d", area: "inferiores", nome: "[Glúteo] Passada com halteres", modelo: "afundo-halteres", obs: ITENS.find((i) => i.id === "afundo-halteres")!.obs },
    { id: "e", area: "ombro", nome: "Crucifixo inverso com halteres", fotos: ["f2"] },
    { id: "f", area: "ombro", nome: "Remada alta na polia" },
    { id: "g", area: "costas", nome: "[DELTOIDE POSTERIOR] Remada alta na polia" },
    { id: "h", area: "core", nome: "Inventei este" },
  ],
  agendamentos: [ag({
    texto: "TRÍCEPS\n- [CABEÇA LONGA] Tríceps francês na polia — 3x12\n- Tríceps francês na polia: 2x15\n\nCOSTAS\n- [Dorsal] Puxada frontal aberta — 4x10\n- [DELTOIDE POSTERIOR] Remada alta na polia\n- Remada alta na polia 3x10\nTríceps francês na polia é o principal",
  })],
  salvos: [{ id: "s", cat: "core", nome: "A", texto: "- Inventei este\n- Nem cadastrei este — 10 por lado" }],
  dias: { "2026-12-10": { f: true, feitos: ["[cabeça longa] tríceps francês na polia", "remada alta na polia", "outra coisa"] }, "2026-12-11": { a: true } },
});

test("na primeira vez, os repetidos viram um só, e os treinos e as marcações vão junto", () => {
  const antes = antesDaListaUnica();
  const d = comBiblioteca(antes);
  const por = (id: string) => d.exercicios.find((e) => e.id === id);
  // fica o que tem o nome da lista, com a observação e o peso dos dois
  assert.equal(por("a"), undefined);
  assert.deepEqual(por("b"), {
    id: "b", area: "triceps", nome: "[CABEÇA LONGA] Extensão de tríceps acima da cabeça na polia",
    obs: "Cotovelo parado", carga: "20 kg", cargaEm: "2026-12-01", modelo: "triceps-frances-polia",
  });
  // entre a pessoa e a cópia do app fica o dela, com o peso mais novo e só a foto dela
  assert.equal(por("app-puxada-aberta"), undefined);
  assert.deepEqual([por("c")!.nome, por("c")!.carga, por("c")!.fotos, por("c")!.modelo],
    ["[DORSAL (latíssimo)] Puxada alta pronada (aberta)", "50 kg", ["f1"], undefined]);
  // e a anotação de carga do outro não se perde: entra no histórico
  assert.deepEqual(por("c")!.historico, [{ em: "2026-11-01", carga: "45 kg" }]);
  assert.equal(d.agendamentos[0].texto,
    "TRÍCEPS\n- [CABEÇA LONGA] Extensão de tríceps acima da cabeça na polia — 3x12\n- [CABEÇA LONGA] Extensão de tríceps acima da cabeça na polia: 2x15\n\nCOSTAS\n- [DORSAL (latíssimo)] Puxada alta pronada (aberta) — 4x10\n- [DELTOIDE POSTERIOR] Remada alta na polia\n- [Lateral] Remada alta na polia 3x10\nTríceps francês na polia é o principal");
  assert.deepEqual(d.dias["2026-12-10"], { f: true, feitos: ["[cabeça longa] extensão de tríceps acima da cabeça na polia", "[lateral] remada alta na polia", "outra coisa"] });
  assert.equal(d.dias["2026-12-11"], antes.dias["2026-12-11"]);
  assert.deepEqual(d.salvos, antes.salvos);
  assert.equal(por("h"), antes.exercicios[8]);
});

test("a lista única corrige a figura trocada e não junta exercícios diferentes de mesmo nome", () => {
  const d = comBiblioteca(antesDaListaUnica());
  const por = (id: string) => d.exercicios.find((e) => e.id === id)!;
  const item = (id: string) => ITENS.find((i) => i.id === id)!;
  assert.deepEqual([por("d").modelo, por("d").obs], ["passada-halteres", item("passada-halteres").obs]);
  assert.deepEqual([por("f").modelo, por("f").nome], ["remada-alta", "[Lateral] Remada alta na polia"]);
  assert.deepEqual([por("g").modelo, por("g").nome], ["remada-alta-deltoide-posterior", "[DELTOIDE POSTERIOR] Remada alta na polia"]);
  // o do banco inclinado tinha sido confundido com o em pé, e agora chega
  assert.deepEqual([por("e").nome, por("e").modelo], ["[Posterior] Crucifixo inverso com halteres", undefined]);
  assert.ok(por("app-crucifixo-inverso-inclinado"));
  // o que ela tinha excluído continua fora, e cada exercício do app aparece uma vez só
  const presentes = d.exercicios.map((e) => itemEquivalente(e)?.id).filter((i) => i !== undefined);
  assert.equal(new Set(presentes).size, presentes.length);
  assert.deepEqual(ITENS.map((i) => i.id).filter((i) => !presentes.includes(i)).sort(), ["afundo-halteres", "supino-reto-smith"]);
  assert.equal(d.exercicios.length, ITENS.length - 2 + 1);
});

test("na lista única, o subgrupo que a pessoa escolheu fica, e o que era só do app dá lugar ao novo", () => {
  const copia = (id: string, grupo: string): Exercicio => {
    const i = ITENS.find((x) => x.id === id)!;
    return { id: `app-${id}`, area: i.area, nome: `${grupo}${i.nome}`, obs: i.obs, modelo: id };
  };
  const minha = { ...ex("[ESCAPULARES (TRAPÉZIO MÉDIO E ROMBOIDES)] Encolhimento na máquina", { area: "costas" }), id: "z" };
  const com = (extra: Exercicio[]) => new Map(catalogo([
    copia("remada-serrote", "[Dorsal] "), copia("pullover-halter", "[Meu grupo] "), copia("elevacao-lateral-halteres", "[Posterior] "),
    copia("encolhimento-smith", "[Trapézio] "), copia("triceps-corda", ""), minha, ...extra,
  ]).exercicios.map((e) => [e.id, partirSubgrupo(e.nome).grupo]));
  const g = com([]);
  assert.equal(g.get("app-remada-serrote"), "DORSAL (latíssimo)");
  assert.equal(g.get("app-pullover-halter"), "Meu grupo");
  assert.equal(g.get("app-elevacao-lateral-halteres"), "Lateral");
  assert.equal(g.get("app-triceps-corda"), "CABEÇA LATERAL");
  // só a grafia muda: os dois acabam no mesmo subgrupo, escrito como a pessoa escreveu
  assert.equal(g.get("app-encolhimento-smith"), g.get("z"));
  // o mesmo "[Dorsal]", se for a pessoa que usa, é dela
  assert.equal(com([ex("[Dorsal] Meu exercício", { area: "costas" })]).get("app-remada-serrote"), "Dorsal");
});

test("juntar os repetidos acontece uma vez só, e o backup lembra disso", () => {
  const d = comBiblioteca(antesDaListaUnica());
  assert.equal(comBiblioteca(d), d);
  const volta = lerBackup(JSON.stringify({ dados: d }))!.dados;
  assert.equal(volta.unificado, true);
  assert.equal(lerBackup(JSON.stringify({ dados: antesDaListaUnica() }))!.dados.unificado, undefined);
  // depois disso, dois que ela cadastre com nomes parecidos são escolha dela
  const dois = { ...d, exercicios: [...d.exercicios, { id: "n1", area: "triceps" as const, nome: "Tríceps acima da cabeça na polia", carga: "10 kg" }] };
  assert.equal(comBiblioteca(dois), dois);
});

/* ---------- os treinos que vêm com o app ---------- */

const pronto = (d: Dados, id: string) => d.salvos.find((s) => s.id === id)!;

test("os treinos prontos chegam uma vez só, e o que foi excluído não volta", () => {
  const ids = PRONTOS.map((p) => p.id);
  const d = comTudoDoApp(VAZIO);
  assert.deepEqual(d.salvos.map((s) => s.id), ids);
  assert.equal(comTudoDoApp(d), d);
  const sem = { ...d, salvos: d.salvos.slice(1) };
  assert.equal(comTudoDoApp(sem), sem);
  const volta = lerBackup(JSON.stringify({ dados: sem }))!.dados;
  assert.deepEqual(comTudoDoApp(volta).salvos, sem.salvos);
  // um backup de antes deles: entram depois dos que a pessoa já tinha
  const meu: TreinoSalvo = { id: "m", cat: "peito", nome: "Peito 1", texto: "PEITO\n- Supino" };
  assert.deepEqual(comTudoDoApp({ ...d, salvos: [meu], prontos: undefined }).salvos.map((s) => s.id), ["m", ...ids]);
  // a lista do que foi entregue se perdeu, mas os treinos estão lá: não repete
  assert.equal(comTudoDoApp({ ...d, prontos: undefined }).salvos.length, ids.length);
});

test("um treino pronto novo entra no lugar dele, e o que a pessoa excluiu continua fora", () => {
  const d = comTudoDoApp(VAZIO);
  const meu: TreinoSalvo = { id: "m", cat: "peito", nome: "Peito 1", texto: "PEITO\n- Supino" };
  // como era antes do C e do D, com o A excluído e um treino da pessoa no começo
  const daqui = (...ids: string[]) => ids.map((id) => (id === "m" ? meu : pronto(d, id)));
  const antes = {
    ...d, prontos: ["app-ski-a", "app-ski-b", "app-ski-bosu", "app-ski-montanha"],
    salvos: daqui("m", "app-ski-b", "app-ski-bosu", "app-ski-montanha"),
  };
  const depois = comTudoDoApp(antes);
  assert.deepEqual(depois.salvos, daqui("m", "app-ski-b", "app-ski-c", "app-ski-d", "app-ski-bosu", "app-ski-montanha"));
  assert.deepEqual(prontosExcluidos(depois.salvos).map((t) => t.id), ["app-ski-a"]);
  assert.equal(comTudoDoApp(depois), depois);
  // sem nenhum dos que viriam depois dele, vai para o fim
  assert.deepEqual(comTudoDoApp({ ...antes, salvos: daqui("app-ski-b", "m") }).salvos, daqui("app-ski-b", "m", "app-ski-c", "app-ski-d"));
});

test("um treino pronto excluído volta quando a pessoa pede, como veio e no mesmo lugar", () => {
  const d = comTudoDoApp(VAZIO);
  const meu: TreinoSalvo = { id: "m", cat: "peito", nome: "Peito 1", texto: "PEITO\n- Supino" };
  const sem = { ...d, salvos: [...d.salvos.slice(1), meu] };
  assert.deepEqual(prontosExcluidos(sem.salvos).map((t) => t.id), ["app-ski-a"]);
  const volta = trazerPronto(sem, "app-ski-a");
  assert.deepEqual(volta, { ...d, salvos: [...d.salvos, meu] });
  assert.deepEqual(prontosExcluidos(volta.salvos), []);
  // dois toques seguidos não repetem o treino
  assert.equal(trazerPronto(volta, "app-ski-a"), volta);
  // todos excluídos e trazidos fora de ordem: ficam na ordem em que vieram
  const ids = ["app-ski-montanha", "app-ski-c", "app-ski-a", "app-ski-d", "app-ski-bosu", "app-ski-b"];
  assert.deepEqual(ids.reduce<Dados>((x, id) => trazerPronto(x, id), { ...d, salvos: [] }).salvos, d.salvos);
});

test("os treinos prontos só têm exercício do catálogo, com séries, e cada linha se marca sozinha", () => {
  const d = comTudoDoApp(VAZIO);
  const achar = indiceDoCatalogo(d.exercicios);
  for (const s of d.salvos) {
    for (const { nome, detalhe } of s.texto.split("\n").filter(ehItem).map(partesDaLinha)) {
      assert.ok(achar(nome), `${s.nome}: ${nome}`);
      assert.ok(detalhe, `${s.nome}: ${nome} sem séries`);
    }
    const nomes = nomesDoTreino(s.texto);
    assert.ok(nomes.length > 0);
    assert.equal(new Set(nomes).size, nomes.length, `${s.nome}: marcar um exercício marcaria outro`);
    assert.equal(arrumarTexto(s.texto), s.texto);
    // guardado onde o próprio app o poria: o editor não sugere mudar de lugar
    assert.equal(sugerirCategoria(s.texto) ?? s.cat, s.cat, s.nome);
    const junto = juntarTreino("PEITO\n- Supino", s);
    assert.ok(temTreino(junto, s));
    assert.equal(tirarTreino(junto, s), "PEITO\n- Supino");
  }
  const tipos = (id: string) => tiposDoTreino(pronto(d, id).texto, achar);
  assert.deepEqual(["app-ski-a", "app-ski-b", "app-ski-c", "app-ski-d"].map(tipos), [["f", "c"], ["f"], ["f", "c"], ["f", "c"]]);
  // os dois que só complementam não marcam o dia
  assert.deepEqual(["app-ski-bosu", "app-ski-montanha"].map(tipos), [[], []]);
});

test("os treinos prontos usam o nome que a pessoa deu a cada exercício", () => {
  const meus = [
    ex("[Coxa] Agachamento guiado", { area: "inferiores" }),
    ex("[Posteriores] Terra romeno com halteres", { area: "inferiores", fotos: ["f-1"] }),
  ];
  const d = comTudoDoApp({ ...VAZIO, exercicios: meus });
  const a = pronto(d, "app-ski-a").texto;
  assert.match(a, /^- \[Coxa\] Agachamento guiado — 4x8/m);
  assert.match(a, /^- \[Posteriores\] Terra romeno com halteres — 3x10/m);
  assert.match(a, /^- \[Posteriores\] Leg curl na bola — /m);
  // também quando volta depois de excluído
  assert.equal(pronto(trazerPronto({ ...d, salvos: [] }, "app-ski-a"), "app-ski-a").texto, a);
  // o que ela excluiu do catálogo entra com o nome do app
  const sem = { ...d, exercicios: d.exercicios.filter((e) => e.modelo !== "pallof-press"), salvos: [], prontos: undefined };
  assert.match(pronto(comTudoDoApp(sem), "app-ski-a").texto, /^- \[OBLÍQUOS E QUADRADO LOMBAR\] Pallof press — /m);
});

/* ---------- o histórico de carga ---------- */

/** O exercício com uma anotação por vez, na ordem dada. */
const comCargas = (...cargas: [em: string, carga: string][]) =>
  cargas.reduce((e, [em, carga]) => anotarCarga(e, carga, em), ex("Rosca direta", { area: "biceps", obs: "x" }));
const serie = (...cargas: string[]) =>
  serieDe(cargas.map((carga, i) => ({ em: `2026-11-${String(i + 1).padStart(2, "0")}`, carga })));

test("anotar uma carga nova guarda a de antes, uma por dia", () => {
  const e = comCargas(["2026-11-03", "10 kg"], ["2026-11-10", "12 kg"], ["2026-11-10", "12,5 kg"]);
  assert.deepEqual([e.carga, e.cargaEm, e.historico], ["12,5 kg", "2026-11-10", [{ em: "2026-11-03", carga: "10 kg" }]]);
  assert.equal(e.obs, "x");
  // o mesmo peso em outro dia também conta: é a confirmação de que ele foi usado
  assert.equal(anotacoesDe(anotarCarga(e, "12,5 kg", "2026-11-17")).length, 3);
  // quem só tinha a carga, sem histórico, não perde nada
  const antigo = anotarCarga(ex("Stiff", { carga: "30 kg", cargaEm: "2026-09-06" }), "32 kg", "2026-12-23");
  assert.deepEqual(antigo.historico, [{ em: "2026-09-06", carga: "30 kg" }]);
});

test("anotar no treino de um dia que passou não troca a carga mais nova", () => {
  const e = comCargas(["2026-11-03", "10 kg"], ["2026-11-17", "14 kg"], ["2026-11-10", "12 kg"]);
  assert.deepEqual([e.carga, e.cargaEm], ["14 kg", "2026-11-17"]);
  assert.deepEqual(anotacoesDe(e).map((a) => a.carga), ["10 kg", "12 kg", "14 kg"]);
  // cada dia mostra a dele; sem anotação no dia, a mais nova
  assert.equal(cargaNoDia(e, "2026-11-10")?.carga, "12 kg");
  assert.deepEqual(cargaNoDia(e, "2026-11-24"), { em: "2026-11-17", carga: "14 kg" });
  assert.equal(cargaNoDia(ex("Stiff"), "2026-11-24"), undefined);
});

test("apagar uma anotação faz valer a anterior", () => {
  const e = comCargas(["2026-11-03", "10 kg"], ["2026-11-10", "120 kg"]);
  const sem = apagarCarga(e, "2026-11-10");
  assert.deepEqual([sem.carga, sem.cargaEm, sem.historico], ["10 kg", "2026-11-03", undefined]);
  const nada = apagarCarga(sem, "2026-11-03");
  assert.deepEqual([nada.carga, nada.cargaEm, nada.historico], [undefined, undefined, undefined]);
  // uma carga sem data, de um backup antigo, também sai
  assert.equal(apagarCarga(ex("Stiff", { carga: "30 kg" }), undefined).carga, undefined);
});

test("o histórico tem um teto, e sai a anotação mais antiga", () => {
  let e = ex("Stiff");
  for (let i = 0; i < MAX_ANOTACOES + 5; i++) e = anotarCarga(e, `${i} kg`, new Date(Date.UTC(2020, 0, 1 + i)).toISOString().slice(0, 10));
  const todas = anotacoesDe(e);
  assert.deepEqual([todas.length, todas[0].carga, e.carga], [MAX_ANOTACOES, "5 kg", `${MAX_ANOTACOES + 4} kg`]);
});

test("o histórico vai e volta no backup, e o que estiver estragado fica de fora", () => {
  const ler = (e: object) => lerBackup(JSON.stringify({ dados: { ...VAZIO, exercicios: [{ ...ex("Stiff"), ...e }] } }))!;
  const e = comCargas(["2026-11-03", "10 kg"], ["2026-11-10", "12 kg"], ["2026-11-17", "14 kg"]);
  const { dados, descartados } = ler(e);
  assert.deepEqual([anotacoesDe(dados.exercicios[0]), descartados], [anotacoesDe(e), 0]);

  const ruim = ler({ carga: "20 kg", cargaEm: "2026-11-10", historico: [
    { em: "2026-11-17", carga: "22 kg" }, { em: "2026-13-40", carga: "9 kg" }, { em: "2026-11-03", carga: "  " }, null, "x",
    { em: "2026-11-10", carga: "outra do mesmo dia" }, { em: "2026-11-01", carga: "18 kg" },
  ] });
  const lido = ruim.dados.exercicios[0];
  // fora de ordem, a mais nova assume o lugar; no mesmo dia, vale a que estava como atual
  assert.deepEqual([lido.carga, lido.cargaEm], ["22 kg", "2026-11-17"]);
  assert.deepEqual(lido.historico, [{ em: "2026-11-01", carga: "18 kg" }, { em: "2026-11-10", carga: "20 kg" }]);
  assert.equal(ruim.descartados, 4);
  // um backup de antes do histórico continua igual, com data ou sem
  assert.deepEqual([ler({ carga: "20 kg", cargaEm: "2026-11-10" }).dados.exercicios[0].historico, ler({ carga: "20 kg" }).dados.exercicios[0].carga], [undefined, "20 kg"]);
});

test("o gráfico lê o número da carga escrita de qualquer jeito", () => {
  const ns = (...cargas: string[]) => { const s = serie(...cargas); return [s.medida, s.pontos.map((p) => p.n)]; };
  assert.deepEqual(ns("10kg", "12,5 kg", "15.5 quilos", "20 k"), ["kg", [10, 12.5, 15.5, 20]]);
  assert.deepEqual(ns("placa 5", "6 placas", "7ª placa"), ["placa", [5, 6, 7]]);
  assert.deepEqual(ns("3x12 20 kg", "2 x 10kg", "4 séries com 30 kg"), ["kg", [20, 10, 30]]);
  assert.deepEqual(ns("3 séries de 12 repetições", "3x15"), ["rep", [12, 15]]);
  assert.deepEqual(ns("30 segundos", "45s"), ["s", [30, 45]]);
  // de segundos a minutos é a mesma medida; só minutos continuam em minutos
  assert.deepEqual(ns("35 s", "1 min", "1 min e 15 seg", "1min30 cada lado", "1:45"), ["s", [35, 60, 75, 90, 105]]);
  assert.deepEqual(ns("20 min", "25", "30 minutos"), ["min", [20, 25, 30]]);
  assert.deepEqual(ns("20 min 8 km/h", "25 min 5%", "2 min 3x"), ["min", [20, 25, 2]]);
  // com peso e repetições, ou peso e tempo, o gráfico é do peso
  assert.deepEqual(ns("10 repetições com 20 kg", "8 reps 22 kg"), ["kg", [20, 22]]);
  assert.deepEqual(ns("1 min 12 kg", "1 min 14 kg"), ["kg", [12, 14]]);
  // sem medida nenhuma vale o número; sem medida no meio das outras, vale a delas
  assert.deepEqual(ns("12 cada lado", "14"), ["", [12, 14]]);
  assert.deepEqual(ns("10 kg", "12", "14 kg"), ["kg", [10, 12, 14]]);
  assert.deepEqual(ns("20 kg de aquecimento, depois 30 kg"), ["kg", [30]]);
  // kg e placas não se comparam: vale a medida da mais nova
  assert.deepEqual(ns("20 kg", "22 kg", "9 placas"), ["placa", [9]]);
  // a que tem as duas serve às duas, e fica a que mostra mais da história
  assert.deepEqual(ns("6 placas", "7 placas", "12,5kg (na polia) / 8 placas no pulley"), ["placa", [6, 7, 8]]);
  // o que não tem número fica só na lista
  assert.deepEqual(ns("elástico roxo", "10 kg"), ["kg", [10]]);
  assert.deepEqual(ns("elástico roxo"), ["", []]);
});

test("a evolução é dita com a medida, e o eixo tem números redondos", () => {
  const de = (...cargas: string[]) => { const s = serie(...cargas); return mudanca(s.pontos, s.medida); };
  assert.equal(de("20 kg", "18 kg", "22,5 kg"), "+2,5 kg");
  assert.equal(de("9 placas", "8 placas"), "−1 placa");
  assert.equal(de("20 kg", "25 kg", "20 kg"), "");
  assert.equal(comMedida(1234.5, "kg"), "1.234,5 kg");
  assert.deepEqual(marcasDoEixo([20, 22.5]), [20, 21, 22, 23]);
  assert.deepEqual(marcasDoEixo([7, 8]), [7, 8]);
  assert.deepEqual(marcasDoEixo([20, 20]), [15, 20, 25]);
  assert.deepEqual(marcasDoEixo([0]), [0, 1]);
  for (const ns of [[10, 17], [2.5, 40], [100, 102.5], [1, 1], [7.9, 12.5], [5, 180], [0.5, 0.5]]) {
    const m = marcasDoEixo(ns);
    assert.ok(m.length >= 2 && m.length <= 5 && m[0] <= Math.min(...ns) && m[m.length - 1] >= Math.max(...ns) && m[0] >= 0, `${ns}: ${m}`);
  }
});

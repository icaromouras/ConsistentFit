import type { CSSProperties } from "react";
import type { Cores, TemaId, Tipo } from "./types";

export interface Paleta {
  paper: string;   // fundo da página
  panel: string;   // cartões e células
  deep: string;    // trilhos e botões apagados
  ink: string;     // texto principal
  soft: string;    // texto secundário
  line: string;    // divisórias e contorno de cartões
  borda: string;   // contorno do que se toca: campos, caixinhas e botões
  onDark: string;  // texto sobre preenchimento colorido
  agenda: string;  // célula de dia agendado
  agendaInk: string;
  perigo: string;  // excluir e mensagens de erro; não acompanha as cores personalizadas
  forca: string;
  core: string;
  aero: string;
}

export interface Tema {
  id: TemaId;
  nome: string;
  desc: string;
  escuro: boolean;
  raio: number;   // cartões
  raioP: number;  // células e botões
  peso: number;   // peso do título
  p: Paleta;
}

/* As três cores de cada tema se distinguem por quem tem daltonismo e deixam ler
   o número do dia escrito sobre elas. O contraste de todos os pares usados na
   tela (4,5:1 para texto, 3:1 para contorno) é conferido em testes/logica.test.ts. */
export const TEMAS: Tema[] = [
  {
    id: "papel",
    nome: "Papel",
    desc: "Quente e editorial",
    escuro: false,
    raio: 14,
    raioP: 10,
    peso: 800,
    p: {
      paper: "#E8E7DD", panel: "#F4F3EB", deep: "#DAD9CC", ink: "#1A1B17",
      soft: "#5B5C51", line: "#C8C7B8", borda: "#7A7A6F", onDark: "#F7F5EA",
      agenda: "#E2E3D0", agendaInk: "#5A5D47", perigo: "#AC2722",
      forca: "#41609F", core: "#866C10", aero: "#9D1924",
    },
  },
  {
    id: "carbono",
    nome: "Carbono",
    desc: "Escuro, bom à noite",
    escuro: true,
    raio: 14,
    raioP: 10,
    peso: 800,
    p: {
      paper: "#141519", panel: "#1E1F23", deep: "#2A2B30", ink: "#EDECE5",
      soft: "#9B9B94", line: "#35363C", borda: "#747475", onDark: "#12130F",
      agenda: "#282A22", agendaInk: "#A8AC8C", perigo: "#DF7784",
      forca: "#5794D8", core: "#AE8B1D", aero: "#D6556D",
    },
  },
  {
    id: "nevoa",
    nome: "Névoa",
    desc: "Claro, frio e suave",
    escuro: false,
    raio: 20,
    raioP: 14,
    peso: 700,
    p: {
      paper: "#EBEEF3", panel: "#F7F8FA", deep: "#DDE2EA", ink: "#151A22",
      soft: "#586170", line: "#D3D9E2", borda: "#7C818A", onDark: "#F9FAFC",
      agenda: "#DFE7F2", agendaInk: "#546177", perigo: "#AC2722",
      forca: "#3A6BB5", core: "#866C10", aero: "#9D1924",
    },
  },
  {
    id: "fita",
    nome: "Fita",
    desc: "Alto contraste, geométrico",
    escuro: false,
    raio: 4,
    raioP: 3,
    peso: 800,
    p: {
      paper: "#F2F2F2", panel: "#FFFFFF", deep: "#E2E2E2", ink: "#000000",
      soft: "#5A5A5A", line: "#BFBFBF", borda: "#7F7F7F", onDark: "#FFFFFF",
      agenda: "#E8E8E8", agendaInk: "#3D3D3D", perigo: "#AC2722",
      forca: "#1D4ED8", core: "#866C10", aero: "#9D1924",
    },
  },
];

export const TEMA_PADRAO: TemaId = "papel";

export const acharTema = (id: TemaId | undefined): Tema =>
  TEMAS.find((t) => t.id === id) ?? TEMAS[0];

export const FONTE = {
  sans: "'Archivo', system-ui, sans-serif",
  mono: "'IBM Plex Mono', monospace",
};

export const MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
export const MES_CURTO = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
export const SEM = ["D", "S", "T", "Q", "Q", "S", "S"];
export const DIA_CURTO = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
export const DIA_LONGO = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

/** "2026-12-15" → "15/dez" */
export const diaMes = (chave: string) => `${Number(chave.slice(8, 10))}/${MES_CURTO[Number(chave.slice(5, 7)) - 1]}`;

/** "1 dia", "3 dias" */
export const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

export const ROTULO_TIPO: Record<Tipo, string> = { f: "Força", c: "Core", a: "Aeróbico" };

export interface InfoTipo {
  id: Tipo;
  rot: string;
  cor: string;
}

/** Cores em uso: as do tema, com as personalizações do usuário por cima. */
export function coresEmUso(tema: Tema, cores: Cores | undefined): Record<Tipo, string> {
  return {
    f: cores?.f || tema.p.forca,
    c: cores?.c || tema.p.core,
    a: cores?.a || tema.p.aero,
  };
}

/* --- cores que se adaptam: as três cores dos treinos podem ser trocadas por
       qualquer outra, então o que se escreve com elas ou sobre elas é calculado --- */

const canais = (cor: string) => [1, 3, 5].map((i) => parseInt(cor.slice(i, i + 2), 16));

const luminancia = (cor: string) => {
  const [r, g, b] = canais(cor).map((v) => {
    const x = v / 255;
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** Contraste entre duas cores "#rrggbb": de 1 (iguais) a 21 (preto e branco). */
export const contraste = (a: string, b: string) => {
  const [x, y] = [luminancia(a), luminancia(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

/** A cor de um treino puxada para a do texto só o bastante para ser lida em qualquer fundo do tema. */
export function corLegivel(cor: string, p: Paleta): string {
  const [de, para] = [canais(cor), canais(p.ink)];
  for (let t = 0; t < 1; t += 0.05) {
    const c = `#${de.map((v, i) => Math.round(v + (para[i] - v) * t).toString(16).padStart(2, "0")).join("")}`;
    if ([p.paper, p.panel, p.deep, p.agenda].every((fundo) => contraste(c, fundo) >= 4.5)) return c;
  }
  return p.ink;
}

/** Texto sobre um preenchimento colorido: claro ou escuro, o que se ler melhor em todas as cores dele. */
export function textoSobre(cores: string[], p: Paleta): CSSProperties {
  const pior = (texto: string) => Math.min(...cores.map((c) => contraste(texto, c)));
  const [melhor, outro] = pior(p.onDark) >= pior(p.ink) ? [p.onDark, p.ink] : [p.ink, p.onDark];
  // cores personalizadas muito diferentes na mesma célula: nenhum texto serve nas duas
  // metades, e um halo da cor oposta separa o número do fundo
  return pior(melhor) >= 4.5 ? { color: melhor } : { color: melhor, textShadow: `0 0 3px ${outro}, 0 0 3px ${outro}` };
}

/* --- estilos ---
   Medidas pensadas para o celular na mão: letra a partir de 12px (16px nos campos,
   senão o iPhone dá zoom ao tocar), e 44px de altura para o que se toca. Quando o
   desenho precisa ser menor, a classe .toque (index.css) aumenta só a área do dedo. */

export interface Estilos {
  /** rótulo curto em maiúsculas; para frase, use `dica` */
  eyebrow: CSSProperties;
  titulo: CSSProperties;
  dica: CSSProperties;
  card: CSSProperties;
  num: CSSProperties;
  area: CSSProperties;
  input: CSSProperties;
  nav: CSSProperties;
  ghost: CSSProperties;
}

export function criarEstilos(tema: Tema): Estilos {
  const { p, raio, raioP } = tema;
  return {
    eyebrow: { fontFamily: FONTE.mono, fontSize: 12, lineHeight: 1.4, letterSpacing: "0.06em", textTransform: "uppercase", color: p.soft },
    titulo: { margin: 0, fontSize: 18, lineHeight: 1.3, fontWeight: 700, letterSpacing: "-0.015em", color: p.ink },
    dica: { margin: 0, fontSize: 14, lineHeight: 1.5, color: p.soft },
    card: { background: p.panel, border: `1px solid ${p.line}`, borderRadius: raio, padding: 16 },
    // o espaço da fonte mono é largo demais entre o número e a unidade ("15 kg")
    num: { fontFamily: FONTE.mono, fontWeight: 600, wordSpacing: "-0.25em" },
    area: { display: "block", width: "100%", minHeight: 110, background: p.panel, border: `1px solid ${p.borda}`, borderRadius: raioP, padding: 12, fontSize: 16, lineHeight: 1.5, color: p.ink, resize: "vertical" },
    input: { display: "block", width: "100%", minHeight: 48, padding: "10px 12px", borderRadius: raioP, border: `1px solid ${p.borda}`, background: p.paper, fontSize: 16, lineHeight: 1.4, color: p.ink },
    nav: { width: 44, height: 44, padding: 0, borderRadius: raioP, border: `1px solid ${p.borda}`, background: p.panel, color: p.ink, display: "grid", placeItems: "center" },
    ghost: { minHeight: 44, padding: "8px 14px", borderRadius: raioP, border: `1px solid ${p.borda}`, background: "transparent", color: p.ink, fontSize: 15, fontWeight: 600, lineHeight: 1.2 },
  };
}

/** O botão que conclui a tarefa da tela; apagado enquanto falta algo. */
export const primarioEst = (tema: Tema, ativo: boolean): CSSProperties => ({
  minHeight: 48, padding: "8px 16px", borderRadius: tema.raioP, border: "none",
  background: ativo ? tema.p.ink : tema.p.deep, color: ativo ? tema.p.onDark : tema.p.soft,
  fontSize: 16, fontWeight: 600, lineHeight: 1.2,
});

export const tabEst = (tema: Tema, on: boolean): CSSProperties => ({
  flex: 1, minHeight: 40, padding: "6px 4px", border: "none", borderRadius: Math.max(2, tema.raioP - 2),
  background: on ? tema.p.ink : "transparent", color: on ? tema.p.onDark : tema.p.soft,
  fontSize: 15, fontWeight: 600, lineHeight: 1.2,
});

/** Marcar força, core e aeróbico: ligado, enche com a cor do treino. */
export const chipEst = (tema: Tema, on: boolean, cor: string): CSSProperties => ({
  flex: 1, minWidth: 0, minHeight: 48, padding: "8px 4px", borderRadius: tema.raioP,
  border: `1.5px solid ${on ? cor : tema.p.borda}`, background: on ? cor : "transparent",
  fontSize: 16, fontWeight: 600, lineHeight: 1.2, ...(on ? textoSobre([cor], tema.p) : { color: tema.p.ink }),
});

/** Botões pequenos que ligam e desligam, em fileira: exercícios, treinos salvos, subgrupos. */
export const pilulaEst = (tema: Tema, on: boolean, cor: string): CSSProperties => ({
  display: "inline-flex", alignItems: "center", gap: 6, minHeight: 44, padding: "8px 12px", textAlign: "left",
  borderRadius: Math.max(3, tema.raioP - 2), border: `1px solid ${on ? cor : tema.p.borda}`,
  background: on ? `${cor}26` : tema.p.panel, color: tema.p.ink,
  fontSize: 15, fontWeight: on ? 600 : 400, lineHeight: 1.25,
});

/** Preenchimento de uma célula: 1, 2 ou 3 faixas diagonais. */
export const fundoTipos = (cores: string[]): string => {
  if (cores.length === 1) return cores[0];
  if (cores.length === 2) return `linear-gradient(135deg, ${cores[0]} 0 50%, ${cores[1]} 50% 100%)`;
  return `linear-gradient(135deg, ${cores[0]} 0 33.4%, ${cores[1]} 33.4% 66.7%, ${cores[2]} 66.7% 100%)`;
};

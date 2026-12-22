/**
 * Ícones de traço desenhados aqui: caracteres como ⌕, ＋ e ✓ vêm da fonte do
 * aparelho e mudam de tamanho, peso e alinhamento de um para outro.
 */
const DESENHO = {
  mes: <><rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M3.5 10h17M8 2.8v4M16 2.8v4" /></>,
  ano: <path d="M5 20.5v-8M12 20.5v-17M19 20.5v-12" />,
  treinos: <path d="M8 12h8M8 6v12M16 6v12M4.7 8.5v7M19.3 8.5v7M1.8 12h2.9M19.3 12h2.9" />,
  tema: <><circle cx="12" cy="12" r="8.7" /><path d="M12 3.3a8.7 8.7 0 0 1 0 17.4z" fill="currentColor" /></>,
  dados: <><ellipse cx="12" cy="6" rx="7.6" ry="3.1" /><path d="M4.4 6v12c0 1.7 3.4 3.1 7.6 3.1s7.6-1.4 7.6-3.1V6M4.4 12c0 1.7 3.4 3.1 7.6 3.1s7.6-1.4 7.6-3.1" /></>,
  esquerda: <path d="M14.5 5.5 8 12l6.5 6.5" />,
  direita: <path d="M9.5 5.5 16 12l-6.5 6.5" />,
  baixo: <path d="M5.5 9 12 15.5 18.5 9" />,
  mais: <path d="M12 5.5v13M5.5 12h13" />,
  x: <path d="m6.5 6.5 11 11M17.5 6.5l-11 11" />,
  feito: <path d="m5 12.7 4.6 4.6L19.2 7.2" />,
  busca: <><circle cx="10.5" cy="10.5" r="6.3" /><path d="m15.2 15.2 5.3 5.3" /></>,
  info: <><circle cx="12" cy="12" r="9.2" /><path d="M12 11.2v5.3" /><circle cx="12" cy="7.6" r="0.6" fill="currentColor" /></>,
  camera: <><path d="M4.2 7.6h3l1.7-2.8h6.2l1.7 2.8h3a1.7 1.7 0 0 1 1.7 1.7v8.6a1.7 1.7 0 0 1-1.7 1.7H4.2a1.7 1.7 0 0 1-1.7-1.7V9.3a1.7 1.7 0 0 1 1.7-1.7z" /><circle cx="12" cy="13.2" r="3.6" /></>,
};

export type NomeIcone = keyof typeof DESENHO;

export default function Icone({ nome, tam = 22, traco = 2, style }: {
  nome: NomeIcone;
  tam?: number;
  traco?: number;
  style?: React.CSSProperties;
}) {
  return (
    <svg
      aria-hidden
      width={tam}
      height={tam}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={traco}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ display: "block", flexShrink: 0, ...style }}
    >
      {DESENHO[nome]}
    </svg>
  );
}

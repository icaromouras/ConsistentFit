import { useTema } from "../tema-ctx";
import Icone from "../Icone";

/**
 * Lista de escolha com rótulo e a seta desenhada aqui: a do sistema some ou muda
 * de lugar quando o campo tem estilo próprio.
 */
export default function Escolha({ rotulo, children, ...resto }: React.SelectHTMLAttributes<HTMLSelectElement> & { rotulo: string }) {
  const { C, est } = useTema();
  return (
    <label style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <span style={{ ...est.dica, flexShrink: 0 }}>{rotulo}</span>
      <span style={{ position: "relative", flex: 1, minWidth: 0 }}>
        <select {...resto} style={{ ...est.input, appearance: "none", WebkitAppearance: "none", paddingRight: 38, cursor: "pointer" }}>
          {children}
        </select>
        <Icone nome="baixo" tam={18} style={{ position: "absolute", right: 12, top: "calc(50% - 9px)", color: C.soft, pointerEvents: "none" }} />
      </span>
    </label>
  );
}

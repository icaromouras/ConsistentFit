import { useLayoutEffect, useRef } from "react";

interface Props extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "onChange"> {
  value: string;
  onChange: (v: string) => void;
}

/**
 * Caixa de texto que cresce com o conteúdo: num celular, rolar dentro de uma
 * caixa que já está numa página que rola é onde o texto se esconde. A altura
 * mínima vem de `rows` ou do `style`.
 */
export default function AreaTexto({ value, onChange, style, ...resto }: Props) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ajustar = () => {
      const rolagem = window.scrollY;
      el.style.height = "auto";
      el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
      // encolher por um instante para medir pode mexer na rolagem da página
      if (window.scrollY !== rolagem) window.scrollTo(0, rolagem);
    };
    ajustar();
    // a largura muda ao girar o celular; a letra, quando a fonte termina de carregar
    window.addEventListener("resize", ajustar);
    document.fonts?.addEventListener("loadingdone", ajustar);
    return () => {
      window.removeEventListener("resize", ajustar);
      document.fonts?.removeEventListener("loadingdone", ajustar);
    };
  }, [value]);

  return (
    <textarea
      rows={1}
      {...resto}
      ref={ref}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      style={{ ...style, resize: "none", overflow: "hidden" }}
    />
  );
}

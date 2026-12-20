import { useEffect, useState } from "react";
import { useTema } from "../tema-ctx";
import { fotoEmMemoria, lerFoto } from "../fotos-db";

interface Props {
  /** referência guardada em `Exercicio.fotos`: id do depósito, ou um data URI antigo */
  foto: string;
  alt?: string;
  style?: React.CSSProperties;
}

/**
 * A foto de uma referência. As fotos moram no IndexedDB, que só se lê de forma
 * assíncrona: até chegar, desenha uma caixa do mesmo tamanho (sem pulo de layout).
 */
export default function FotoImg({ foto, alt = "", style }: Props) {
  const { C } = useTema();
  const [src, setSrc] = useState<string | null>(() => fotoEmMemoria(foto));

  useEffect(() => {
    let vivo = true;
    const pronta = fotoEmMemoria(foto);
    if (pronta) {
      setSrc(pronta);
    } else {
      setSrc(null);
      lerFoto(foto).then((d) => vivo && setSrc(d));
    }
    return () => {
      vivo = false;
    };
  }, [foto]);

  return src ? (
    <img src={src} alt={alt} style={style} />
  ) : (
    <span aria-hidden style={{ ...style, display: "block", background: C.deep }} />
  );
}

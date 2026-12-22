import { useEffect, useRef, useState } from "react";
import { useTema } from "../tema-ctx";
import { ehDoApp, enderecoDaImagem } from "../biblioteca";
import { fotoEmMemoria, lerFoto, lerMini, miniEmMemoria } from "../fotos-db";

interface Props {
  /** uma foto da pessoa (id do depósito, ou um data URI antigo) ou uma imagem do app */
  foto: string;
  alt?: string;
  style?: React.CSSProperties;
  /** versão pequena, para listas e tiras de fotos */
  mini?: boolean;
}

/** A imagem de uma referência, venha ela com o app ou do depósito de fotos. */
export default function FotoImg(props: Props) {
  return ehDoApp(props.foto) ? <ImagemDoApp key={props.foto} {...props} /> : <FotoGuardada {...props} />;
}

function ImagemDoApp({ foto, alt = "", style, mini }: Props) {
  const { C } = useTema();
  const [falhou, setFalhou] = useState(false);
  if (!falhou) {
    return <img src={enderecoDaImagem(foto)} alt={alt} style={style} loading={mini ? "lazy" : undefined} decoding="async" onError={() => setFalhou(true)} />;
  }
  return (
    <span
      style={{
        background: C.deep, color: C.soft, fontSize: 14, lineHeight: 1.35, textAlign: "center", ...style,
        display: "flex", alignItems: "center", justifyContent: "center",
      }}
    >
      {!mini && "Esta imagem precisa de internet na primeira vez"}
    </span>
  );
}

/**
 * A foto de uma referência. As fotos moram no IndexedDB, que só se lê de forma
 * assíncrona: até chegar, desenha uma caixa do mesmo tamanho (sem pulo de
 * layout). Miniaturas esperam chegar perto da tela para serem lidas.
 */
function FotoGuardada({ foto, alt = "", style, mini }: Props) {
  const { C } = useTema();
  const emMemoria = mini ? miniEmMemoria : fotoEmMemoria;
  const [src, setSrc] = useState<string | null>(() => emMemoria(foto));
  const [sumiu, setSumiu] = useState(false);
  const caixaRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const pronta = emMemoria(foto);
    setSrc(pronta);
    setSumiu(false);
    if (pronta) return;

    let vivo = true;
    const buscar = () =>
      (mini ? lerMini : lerFoto)(foto).then((d) => {
        if (!vivo) return;
        setSrc(d);
        setSumiu(!d);
      });

    let olheiro: IntersectionObserver | undefined;
    if (mini && caixaRef.current && "IntersectionObserver" in window) {
      olheiro = new IntersectionObserver((vistas) => {
        if (!vistas.some((v) => v.isIntersecting)) return;
        olheiro?.disconnect();
        buscar();
      }, { rootMargin: "300px" });
      olheiro.observe(caixaRef.current);
    } else {
      buscar();
    }
    return () => {
      vivo = false;
      olheiro?.disconnect();
    };
  }, [foto, mini, emMemoria]);

  if (src) return <img src={src} alt={alt} style={style} />;
  return (
    <span
      ref={caixaRef}
      role={sumiu ? "img" : undefined}
      aria-label={sumiu ? "Foto não encontrada neste aparelho" : undefined}
      aria-hidden={!sumiu}
      style={{
        background: C.deep, color: C.soft, fontSize: 16, ...style,
        display: "flex", alignItems: "center", justifyContent: "center",
      }}
    >
      {sumiu && (mini ? "?" : "Foto não encontrada neste aparelho")}
    </span>
  );
}

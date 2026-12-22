import { useState } from "react";
import { useTema } from "../tema-ctx";
import { imagemDoApp, itemDaBiblioteca } from "../biblioteca";
import FotoImg from "./FotoImg";
import Visor from "./Visor";

const LEGENDAS = ["Início", "Fim"];

/**
 * As duas imagens que vêm com o app, lado a lado: como começa e como termina o
 * movimento. Tocar numa abre em tela cheia.
 */
export default function ImagensExecucao({ modelo, nome }: { modelo: string; nome: string }) {
  const { C, est, tema } = useTema();
  const [aberta, setAberta] = useState<number | null>(null);
  const item = itemDaBiblioteca(modelo);
  if (!item) return null;
  const imagens = [imagemDoApp(item.id, 1), imagemDoApp(item.id, 2)];

  return (
    <>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        {imagens.map((img, i) => (
          <button
            key={img}
            onClick={() => setAberta(i)}
            aria-label={`Ampliar a imagem: ${LEGENDAS[i].toLowerCase()} do movimento`}
            style={{ display: "block", minWidth: 0, padding: 0, border: "none", background: "transparent", color: C.ink, textAlign: "left" }}
          >
            <FotoImg
              foto={img}
              style={{
                display: "block", width: "100%", aspectRatio: item.prop, boxSizing: "border-box",
                borderRadius: tema.raioP, border: `1px solid ${C.line}`, background: C.deep,
              }}
            />
            <span style={{ ...est.dica, display: "block", marginTop: 5, color: C.ink, fontWeight: 600 }}>
              {i + 1}. {LEGENDAS[i]}
            </span>
          </button>
        ))}
      </div>
      {aberta !== null && (
        <Visor fotos={imagens} inicial={aberta} nome={nome} legendas={LEGENDAS} aoFechar={() => setAberta(null)} />
      )}
    </>
  );
}

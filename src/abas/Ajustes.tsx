import { useEffect, useRef, useState } from "react";
import type { Dados } from "../types";
import { FONTE } from "../temas";
import { useTema } from "../tema-ctx";
import { baixarBackup, lerBackup, treinou } from "../dados";
import { tamanhoLegivel } from "../fotos";
import { embutirFotos, fotosDe, tamanhoDasFotos } from "../fotos-db";

interface Props {
  dados: Dados;
  /** aplica os dados importados; devolve quantas fotos do arquivo não couberam */
  importar: (d: Dados) => Promise<number>;
  apagarTudo: () => void;
}

type Aviso = { tipo: "ok" | "erro"; texto: string } | null;

const plural = (n: number, sing: string, plur: string) => `${n} ${n === 1 ? sing : plur}`;

const descrever = (r: { dias: number; agendamentos: number; salvos: number; exercicios: number }) =>
  `${plural(r.dias, "dia treinado", "dias treinados")}, ${plural(r.agendamentos, "treino agendado", "treinos agendados")}, ${plural(r.salvos, "treino salvo", "treinos salvos")} e ${plural(r.exercicios, "exercício", "exercícios")}`;

export default function Ajustes({ dados, importar, apagarTudo }: Props) {
  const { C, est, tema } = useTema();
  const inputRef = useRef<HTMLInputElement>(null);
  const [aviso, setAviso] = useState<Aviso>(null);

  const atual = {
    dias: Object.values(dados.dias).filter(treinou).length,
    agendamentos: dados.agendamentos.length,
    salvos: dados.salvos.length,
    exercicios: dados.exercicios.length,
  };
  // as fotos são o único dado pesado do app: vale mostrar quanto ocupam
  const refsFotos = fotosDe(dados);
  const totalFotos = refsFotos.length;
  const [bytesFotos, setBytesFotos] = useState(0);
  const chaveFotos = refsFotos.join("|");
  useEffect(() => {
    let vivo = true;
    tamanhoDasFotos(chaveFotos ? chaveFotos.split("|") : []).then((b) => vivo && setBytesFotos(b)).catch(() => {});
    return () => {
      vivo = false;
    };
  }, [chaveFotos]);

  const aoExportar = async () => {
    try {
      // no app as fotos ficam num depósito à parte; no arquivo vão embutidas
      const { dados: comFotos, faltaram } = await embutirFotos(dados);
      baixarBackup(comFotos);
      setAviso(faltaram > 0
        ? { tipo: "erro", texto: `Backup gerado, mas ${plural(faltaram, "foto não pôde ser lida e ficou", "fotos não puderam ser lidas e ficaram")} de fora. Feche o app, abra de novo e exporte outra vez.` }
        : { tipo: "ok", texto: "Backup gerado. Guarde o arquivo fora do celular (e-mail, Drive, iCloud)." });
    } catch {
      setAviso({ tipo: "erro", texto: "Não foi possível gerar o arquivo de backup." });
    }
  };

  const aoImportar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const arquivo = e.target.files?.[0];
    e.target.value = ""; // permite escolher o mesmo arquivo de novo
    if (!arquivo) return;

    let texto: string;
    try {
      texto = await arquivo.text();
    } catch {
      setAviso({ tipo: "erro", texto: "Não foi possível ler o arquivo." });
      return;
    }

    const r = lerBackup(texto);
    if (!r) {
      setAviso({ tipo: "erro", texto: "Arquivo inválido — escolha um backup exportado pelo ConsistentFit." });
      return;
    }

    const novo = descrever(r.resumo);
    if (!confirm(`Importar ${novo}?\n\nIsso substitui tudo o que está no app agora (${descrever(atual)}) e não dá para desfazer.`)) return;

    let perdidas = 0;
    try {
      perdidas = await importar(r.dados);
    } catch {
      setAviso({ tipo: "erro", texto: "Não foi possível importar o backup. Nada foi alterado." });
      return;
    }
    setAviso({
      tipo: "ok",
      texto: `Backup importado: ${novo}.${r.descartados > 0 ? ` ${plural(r.descartados, "registro inválido foi ignorado", "registros inválidos foram ignorados")}.` : ""}${perdidas > 0 ? ` ${plural(perdidas, "foto não coube no navegador e ficou de fora", "fotos não couberam no navegador e ficaram de fora")}.` : ""}`,
    });
  };

  const botao = (primario: boolean): React.CSSProperties => ({
    width: "100%",
    padding: "13px",
    borderRadius: tema.raioP,
    border: primario ? "none" : `1px solid ${C.line}`,
    background: primario ? C.ink : "transparent",
    color: primario ? C.onDark : C.ink,
    fontFamily: FONTE.mono,
    fontSize: 12,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    cursor: "pointer",
  });

  return (
    <>
      <div style={{ ...est.eyebrow, marginBottom: 8 }}>Backup</div>
      <p style={{ margin: "0 0 14px", fontSize: 14, lineHeight: 1.5, color: C.soft }}>
        Seus treinos ficam salvos só neste navegador. Exporte um arquivo de vez em quando para não perder nada se
        trocar de aparelho ou limpar os dados do navegador.
      </p>

      <div style={{ ...est.card, marginBottom: 14 }}>
        <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
          {[
            ["Dias", atual.dias],
            ["Agendados", atual.agendamentos],
            ["Salvos", atual.salvos],
            ["Exercícios", atual.exercicios],
          ].map(([rot, n]) => (
            <div key={rot as string} style={{ flex: 1 }}>
              <div style={{ ...est.num, fontSize: 20 }}>{n}</div>
              <div style={{ ...est.eyebrow, fontSize: 9, marginTop: 2 }}>{rot}</div>
            </div>
          ))}
        </div>

        {totalFotos > 0 && (
          <p style={{ margin: "0 0 12px", fontSize: 12, lineHeight: 1.55, color: C.soft }}>
            <span style={{ ...est.num, color: C.ink }}>
              {plural(totalFotos, "foto de execução", "fotos de execução")}
            </span>{" "}
            ocupando cerca de <span style={{ ...est.num, color: C.ink }}>{tamanhoLegivel(bytesFotos)}</span> — elas
            vão no backup e são quase todo o tamanho dele.
          </p>
        )}

        <button style={{ ...botao(true), marginBottom: 8 }} onClick={aoExportar}>
          Exportar backup
        </button>
        <button style={botao(false)} onClick={() => inputRef.current?.click()}>
          Importar backup
        </button>
        <input
          ref={inputRef}
          type="file"
          accept=".json,application/json"
          onChange={aoImportar}
          style={{ display: "none" }}
        />
      </div>

      {aviso && (
        <div
          role="status"
          style={{
            ...est.card,
            padding: 12,
            marginBottom: 14,
            borderLeft: `3px solid ${aviso.tipo === "ok" ? C.forca : C.aero}`,
            fontSize: 13,
            lineHeight: 1.5,
            color: C.ink,
          }}
        >
          {aviso.texto}
        </div>
      )}

      <p style={{ ...est.eyebrow, fontSize: 10, lineHeight: 1.6, color: C.soft, marginBottom: 30 }}>
        No celular, o arquivo vai para os downloads ou para a folha de compartilhamento — de lá dá para salvar no
        Drive, iCloud ou mandar por e-mail.
      </p>

      <div style={{ borderTop: `1px solid ${C.line}`, paddingTop: 20 }}>
        <button
          onClick={() => {
            if (confirm("Apagar TODOS os dados do app (dias treinados, treinos, exercícios, fotos e metas)?\n\nNão dá para desfazer.")) {
              apagarTudo();
              setAviso({ tipo: "ok", texto: "Tudo apagado. O app voltou ao estado inicial." });
            }
          }}
          style={{ ...est.ghost, width: "100%", padding: "11px", color: C.aero, borderColor: C.aero }}
        >
          Apagar tudo
        </button>
      </div>
    </>
  );
}

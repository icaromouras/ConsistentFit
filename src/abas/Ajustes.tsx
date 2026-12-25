import { useEffect, useRef, useState } from "react";
import type { Dados } from "../types";
import { plural } from "../temas";
import { useTema } from "../tema-ctx";
import { baixarBackup, lerBackup, treinou } from "../dados";
import { tamanhoLegivel } from "../fotos";
import { embutirFotos, fotosDe, tamanhoDasFotos } from "../fotos-db";
import { VERSAO } from "../versao";
import Icone from "../Icone";

interface Props {
  dados: Dados;
  /** aplica os dados importados; devolve quantas fotos do arquivo não couberam */
  importar: (d: Dados) => Promise<number>;
  apagarTudo: () => void;
}

type Aviso = { tipo: "ok" | "erro"; texto: string } | null;

const descrever = (r: { dias: number; agendamentos: number; salvos: number; exercicios: number }) =>
  `${plural(r.dias, "dia treinado", "dias treinados")}, ${plural(r.agendamentos, "treino agendado", "treinos agendados")}, ${plural(r.salvos, "treino salvo", "treinos salvos")} e ${plural(r.exercicios, "exercício", "exercícios")}`;

export default function Ajustes({ dados, importar, apagarTudo }: Props) {
  const { C, est, primario } = useTema();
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

  return (
    <>
      <h2 style={{ ...est.titulo, marginBottom: 6 }}>Backup</h2>
      <p style={{ ...est.dica, fontSize: 15, marginBottom: 14 }}>
        Seus treinos ficam só neste aparelho. Exporte um arquivo de vez em quando para não perder nada se trocar de
        celular ou limpar os dados do navegador.
      </p>

      <div style={{ ...est.card, marginBottom: 14 }}>
        {([
          ["Dias treinados", atual.dias],
          ["Treinos agendados", atual.agendamentos],
          ["Treinos guardados", atual.salvos],
          ["Exercícios", atual.exercicios],
        ] as const).map(([rot, n], i) => (
          <div key={rot} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", minHeight: 38, borderTop: i ? `1px solid ${C.line}` : "none", fontSize: 16 }}>
            {rot}
            <span style={est.num}>{n}</span>
          </div>
        ))}
        {totalFotos > 0 && (
          // as fotos vão no arquivo e são quase todo o tamanho dele
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, minHeight: 38, borderTop: `1px solid ${C.line}`, fontSize: 16 }}>
            <span>{plural(totalFotos, "foto de execução", "fotos de execução")}</span>
            <span style={{ ...est.num, whiteSpace: "nowrap" }}>{tamanhoLegivel(bytesFotos)}</span>
          </div>
        )}

        <button style={{ ...primario(), width: "100%", margin: "14px 0 8px" }} onClick={aoExportar}>
          Exportar backup
        </button>
        <button style={{ ...est.ghost, width: "100%", minHeight: 48 }} onClick={() => inputRef.current?.click()}>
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
            ...est.card, display: "flex", gap: 10, padding: 14, marginBottom: 14, fontSize: 15, lineHeight: 1.5,
            borderLeft: `4px solid ${aviso.tipo === "ok" ? C.ink : C.perigo}`,
          }}
        >
          <Icone nome={aviso.tipo === "ok" ? "feito" : "info"} style={{ color: aviso.tipo === "ok" ? C.ink : C.perigo }} />
          <span>{aviso.texto}</span>
        </div>
      )}

      <p style={est.dica}>
        No celular, o arquivo vai para os downloads ou abre a folha de compartilhamento. De lá dá para salvar no Drive,
        no iCloud ou mandar por e-mail.
      </p>

      <button
        onClick={() => {
          if (confirm("Apagar TODOS os dados do app (dias treinados, treinos, exercícios, fotos e metas)?\n\nNão dá para desfazer.")) {
            apagarTudo();
            setAviso({ tipo: "ok", texto: "Tudo apagado. Ficaram só os exercícios e os treinos que vêm com o app." });
          }
        }}
        style={{ ...est.ghost, width: "100%", minHeight: 48, marginTop: 40, color: C.perigo }}
      >
        Apagar tudo
      </button>

      <p style={{ ...est.dica, textAlign: "center", marginTop: 20 }}>
        Versão de {new Date(VERSAO).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}
      </p>
    </>
  );
}

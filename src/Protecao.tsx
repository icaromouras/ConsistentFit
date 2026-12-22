import { Component, type ReactNode } from "react";
import { KEY, baixarArquivo } from "./dados";

const botao: React.CSSProperties = {
  display: "block", width: "100%", minHeight: 48, marginTop: 10, borderRadius: 10,
  border: "1px solid currentColor", background: "transparent", color: "inherit", font: "inherit", fontWeight: 600,
};

/**
 * Se uma tela quebrar, o React tira tudo do ar e sobraria uma página em branco.
 * Os dados só existem neste aparelho: aqui dá para reabrir o app e, se o
 * problema insistir, levar uma cópia deles embora.
 */
export default class Protecao extends Component<{ children: ReactNode }, { quebrou: boolean }> {
  state = { quebrou: false };

  static getDerivedStateFromError() {
    return { quebrou: true };
  }

  render() {
    if (!this.state.quebrou) return this.props.children;
    return (
      <div role="alert" style={{ maxWidth: 420, margin: "0 auto", padding: "25vh 20px 40px", font: "16px/1.5 system-ui, sans-serif" }}>
        <strong style={{ fontSize: 20 }}>Algo deu errado nesta tela.</strong>
        <p style={{ margin: "8px 0 18px" }}>
          Seus treinos continuam guardados neste aparelho. Abra o app de novo; se o erro voltar, baixe uma cópia dos dados.
        </p>
        <button style={botao} onClick={() => location.reload()}>Abrir de novo</button>
        <button style={botao} onClick={() => baixarArquivo("consistentfit-copia.json", localStorage.getItem(KEY) ?? "")}>
          Baixar uma cópia dos dados
        </button>
      </div>
    );
  }
}

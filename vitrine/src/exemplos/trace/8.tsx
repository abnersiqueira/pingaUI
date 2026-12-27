// Com outra marca, outra forma e outras medidas
import { PingaTheme, Trace, type TraceStep } from "pingaui";
import type { CSSProperties } from "react";

const numero = (p: TraceStep) => p.status === "success" ? <b style={{ fontSize: 12 }}>{p.id}</b> : undefined;

export default () => (
  <PingaTheme theme="light" accent="#d9480f" shape="square" density="compact" colors={{ surface: "#fffaf5", surfaceAlt: "#ffefe0", border: "#f0d5bd", muted: "#75543c" }}>
    <Trace
      appearance="flat" summary defaultOpen label="Pedido 1042" renderMark={numero}
      labels={{ success: "Pronto", waiting: "Precisa de você", summary: n => `${n} passos do pedido` }}
      style={{ width: "100%", maxWidth: 440, "--g-trace-gap": "14px", "--g-trace-padding": "12px" } as CSSProperties}
      steps={[
        { id: "1", title: "Estoque separado", status: "success", duration: 840 },
        { id: "2", title: "Nota fiscal emitida", status: "success", duration: 2150, result: "nº 8.812" },
        { id: "3", title: "Escolher a transportadora", status: "waiting", input: { "Mais barata": "Rota Sul, R$ 38,00", "Mais rápida": "Via Leste, amanhã" } },
        { id: "4", title: "Avisar o cliente", status: "pending" },
      ]}
    />
  </PingaTheme>
);

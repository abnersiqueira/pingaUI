// Todos os estados
import { StreamingResponse, type ResponseStatus } from "pingaui";

const estados: [status: ResponseStatus, nome: string, texto: string][] = [
  ["pending", "Preparando", ""],
  ["running", "Chegando", "O pedido 1042 saiu para entrega às **9h40** e deve"],
  ["success", "Pronta", "O pedido 1042 saiu para entrega às **9h40** e deve chegar até as 14h."],
  ["interrupted", "Conexão caiu", "O pedido 1042 saiu para entrega às **9h"],
  ["cancelled", "Parada pela pessoa", "O pedido 1042 saiu"],
  ["truncated", "Cortada pelo limite", "Entregas de dezembro:\n\n- 1040, entregue\n- 1041, entregue\n- 1042, saiu para"],
  ["error", "Falhou", ""],
];

export default () => (
  <div style={{ width: "100%", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))", gap: 16 }}>
    {estados.map(([status, nome, texto]) => (
      <section key={status} style={{ minWidth: 0, display: "grid", gap: 8, alignContent: "start" }}>
        <small style={{ color: "var(--g-muted)" }}>{nome}</small>
        <StreamingResponse appearance="flat" content={texto} status={status} onRetry={() => {}} onResume={() => {}} error={status === "error" ? "O serviço de entregas não respondeu." : undefined} />
      </section>
    ))}
  </div>
);

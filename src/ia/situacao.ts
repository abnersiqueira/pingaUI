/** Situação de uma etapa, ferramenta ou pedido da IA. */
export type AgentStatus = "pending" | "running" | "waiting" | "success" | "error" | "denied" | "cancelled" | "timeout";
/** Situação de uma resposta. */
export type ResponseStatus = "pending" | "running" | "success" | "error" | "cancelled" | "interrupted" | "truncated";

export const situacoes: AgentStatus[] = ["pending", "running", "waiting", "success", "error", "denied", "cancelled", "timeout"];
export const textosSituacao: Record<AgentStatus, string> = {
  pending: "Na fila", running: "Em andamento", waiting: "Esperando você", success: "Concluído",
  error: "Falhou", denied: "Recusado", cancelled: "Cancelado", timeout: "Sem resposta",
};

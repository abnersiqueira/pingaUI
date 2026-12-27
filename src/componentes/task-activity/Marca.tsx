"use client";

import { CloudOff, TriangleAlert } from "lucide-react";
import marca from "../../ia/marca.module.css";
import { MarcaSituacao } from "../../ia/MarcaSituacao";
import type { AgentStatus } from "../../ia/situacao";
import { traco } from "../../pecas/icone";
import css from "./task-activity.module.css";
import type { TaskActivityStatus } from "./tipos";

const daIa: Partial<Record<TaskActivityStatus, AgentStatus>> = { queued: "pending", cancelling: "cancelled", failed: "error", done: "success" };

/** Cada situação tem o seu desenho. Com porcentagem, o anel enche parado: só gira quem não sabe quanto falta. */
export function Marca({ status, progresso }: { status: TaskActivityStatus; progresso?: number }) {
  if (status === "partial" || status === "offline") {
    const Desenho = status === "partial" ? TriangleAlert : CloudOff;
    return <Desenho className={css.alerta} size={18} {...traco} />;
  }
  if (status !== "running" || progresso === undefined) return <MarcaSituacao status={daIa[status] ?? "running"} />;
  return (
    <svg className={marca.marca} data-status="running" width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <circle className={marca.trilho} cx="9" cy="9" r="6.5" />
      <circle cx="9" cy="9" r="6.5" pathLength="100" strokeDasharray={`${progresso} 100`} strokeLinecap="butt" transform="rotate(-90 9 9)" />
    </svg>
  );
}

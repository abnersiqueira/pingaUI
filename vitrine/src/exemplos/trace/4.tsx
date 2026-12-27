// Todas as situações, com repetir e cancelar
import { Trace, type TraceStatus, type TraceStep } from "pingaui";
import { useState } from "react";

const agora = Date.now(), espera = (ms: number) => new Promise<void>(ok => setTimeout(ok, ms));
const etapas: TraceStep[] = [
  { id: "ler", title: "Leu a planilha de cobranças", status: "success", duration: 620, result: "148 linhas" },
  { id: "boleto", title: "Gerar o boleto da Padaria Aurora", status: "error", duration: 2300, detail: "O banco recusou: o CNPJ do pagador está incompleto. Corrija o cadastro e repita." },
  { id: "email", title: "Enviar o boleto por e-mail", status: "timeout", duration: 30_000 },
  { id: "desconto", title: "Aplicar 10% de desconto", status: "denied", detail: "Marina recusou às 14:32: “sem desconto em dezembro”." },
  { id: "sms", title: "Mandar um SMS", status: "cancelled" },
  { id: "extrato", title: "Conferindo o extrato do banco", status: "running", startedAt: agora - 48_000 },
  { id: "whats", title: "Enviar lembrete a 3 clientes", status: "waiting", startedAt: agora - 130_000 },
  { id: "resumo", title: "Escrever o resumo do dia", status: "pending" },
];

export default function Exemplo() {
  const [mudou, setMudou] = useState<Record<string, TraceStatus>>({});
  const mudar = (id: string, status: TraceStatus) => async () => { await espera(700); setMudou(m => ({ ...m, [id]: status })); };
  return (
    <Trace label="Situações" style={{ width: "100%", maxWidth: 560 }} steps={etapas.map(p => {
      const status = mudou[p.id] ?? p.status;
      return { ...p, status, startedAt: mudou[p.id] === "running" ? Date.now() : p.startedAt, onRetry: mudar(p.id, "running"), onCancel: mudar(p.id, "cancelled") };
    })} />
  );
}

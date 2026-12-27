// O estado comum neutro, e o que pede ação em cor
import { StatusGrid, type StatusGridItem, type StatusGridStatus } from "pingaui";

const situacoes: StatusGridStatus[] = [
  { id: "ia", label: "Com a IA" }, { id: "espera", label: "Espera uma pessoa", tone: "warning" },
  { id: "falhou", label: "Falhou", tone: "danger" }, { id: "fim", label: "Encerrando", tone: "muted" },
];
const situacaoDe = (i: number) => (i % 61 === 7 ? "falhou" : i % 23 === 5 ? "espera" : i % 17 === 3 ? "fim" : "ia");
const conversas: StatusGridItem[] = Array.from({ length: 480 }, (_, i) => ({ id: `c${i}`, label: `Conversa ${4100 + i}`, status: situacaoDe(i) }));
const tempo = (c: StatusGridItem) => `há ${1 + (Number(c.id.slice(1)) * 7) % 26} min`;

export default () => <StatusGrid label="Conversas" unit={{ one: "conversa em andamento", other: "conversas em andamento" }} statuses={situacoes} items={conversas} describe={tempo} />;

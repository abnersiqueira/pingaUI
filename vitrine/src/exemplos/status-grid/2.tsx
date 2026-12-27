// Ao vivo: quem sai deixa a vaga, e ninguém muda de lugar
import { Button, StatusGrid, type StatusGridItem, type StatusGridStatus } from "pingaui";
import { useEffect, useState } from "react";

const situacoes: StatusGridStatus[] = [{ id: "iniciando", label: "Iniciando", tone: "warning" }, { id: "rodando", label: "Rodando", tone: "accent" }, { id: "parando", label: "Parando", tone: "muted" }];
const nova = (n: number, status = "iniciando"): StatusGridItem => ({ id: `t${n}`, label: `Tarefa ${n}`, status });
/** Um passo: 3 terminam, 4 mudam de situação e 3 chegam. */
const passo = (tarefas: StatusGridItem[], n: number) => {
  const mudar = (t: StatusGridItem, i: number) => (t.status === "iniciando" ? { ...t, status: "rodando" } : (i * 13 + n) % 57 === 0 ? { ...t, status: "parando" } : t);
  return [...tarefas.filter(t => t.status !== "parando").map(mudar), nova(300 + n * 3), nova(301 + n * 3), nova(302 + n * 3)].slice(-220);
};

export default function AoVivo() {
  const [tarefas, setTarefas] = useState(() => Array.from({ length: 200 }, (_, i) => nova(i, "rodando"))), [vivo, setVivo] = useState(true);
  useEffect(() => {
    if (!vivo) return;
    let n = 0;
    const base = Date.now() % 1e6, relogio = setInterval(() => { n++; setTarefas(t => passo(t, base + n)); }, 1200);
    return () => clearInterval(relogio);
  }, [vivo]);
  return <StatusGrid label="Tarefas" unit={{ one: "tarefa", other: "tarefas" }} statuses={situacoes} items={tarefas} actions={<Button size="sm" variant="secondary" onClick={() => setVivo(!vivo)}>{vivo ? "Pausar" : "Continuar"}</Button>} />;
}

// Filtro e item escolhido, controlados de fora
import { StatusGrid, type StatusGridItem, type StatusGridStatus } from "pingaui";
import { useState } from "react";

const situacoes: StatusGridStatus[] = [{ id: "livre", label: "Livre", tone: "success" }, { id: "ocupada", label: "Ocupada" }, { id: "manutencao", label: "Manutenção", tone: "warning", mark: "outline" }];
const mesas: StatusGridItem[] = Array.from({ length: 64 }, (_, i) => ({ id: `m${i}`, label: `Mesa ${i + 1}`, status: i % 11 === 4 ? "manutencao" : i % 3 === 0 ? "livre" : "ocupada" }));

export default function Mesas() {
  const [filtro, setFiltro] = useState<string | null>("livre"), [mesa, setMesa] = useState<string | null>("m12");
  return (
    <StatusGrid
      label="Mesas do salão" unit={{ one: "mesa", other: "mesas" }} statuses={situacoes} items={mesas} filter={filtro} onFilterChange={setFiltro}
      selected={mesa} onItemSelect={m => setMesa(m.id)} style={{ "--g-status-grid-cell": "28px", "--g-status-grid-gap": "5px", "--g-status-grid-radius": "calc(6px * var(--g-round))" } as React.CSSProperties}
    />
  );
}

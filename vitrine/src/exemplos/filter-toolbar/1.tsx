// Filtros ativos em pastilhas, com menu para adicionar
import { FilterToolbar } from "pingaui";
import { useState } from "react";

export default function Exemplo() {
  const [filtros, setFiltros] = useState([{ id: "setor", label: "Setor", value: "Suporte" }]);
  return <FilterToolbar filters={filtros} onRemove={id => setFiltros(f => f.filter(x => x.id !== id))} onClearAll={() => setFiltros([])} addFilter={{ fields: [{ id: "situacao", label: "Situação", options: ["Aberta", "Resolvida"] }], onAdd: f => setFiltros(a => [...a.filter(x => x.id !== f.id), { id: f.id, label: f.label, value: f.value ?? "" }]) }} />;
}

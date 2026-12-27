// Campo de busca com limpar
import { SearchField } from "pingaui";
import { useState } from "react";

export default function Exemplo() {
  const [busca, setBusca] = useState("");
  return <SearchField label="Buscar clientes" value={busca} onValueChange={setBusca} placeholder="Nome ou telefone" />;
}

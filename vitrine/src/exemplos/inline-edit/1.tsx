// Edita um texto no próprio lugar
import { InlineEdit } from "pingaui";
import { useState } from "react";

export default function Exemplo() {
  const [nome, setNome] = useState("Funil de vendas");
  return <InlineEdit label="Nome do funil" value={nome} onSave={setNome} validate={v => v.trim() ? null : "Informe um nome"} />;
}

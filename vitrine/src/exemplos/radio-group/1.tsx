// Uma escolha entre poucas opções
import { RadioGroup } from "pingaui";
import { useState } from "react";

export default function Exemplo() {
  const [valor, setValor] = useState("todos");
  return <RadioGroup label="Quem pode ver" value={valor} onValueChange={setValor} options={[{ value: "todos", label: "Todos" }, { value: "equipe", label: "Só a equipe", description: "Oculto para clientes" }]} />;
}

// Lista que se reordena arrastando ou pelo teclado
import { ReorderableList } from "pingaui";
import { useState } from "react";

export default function Exemplo() {
  const [itens, setItens] = useState([{ id: "1", title: "Saudação" }, { id: "2", title: "Escolha do setor" }, { id: "3", title: "Transferência" }]);
  return <ReorderableList items={itens} onReorder={setItens} />;
}

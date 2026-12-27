// Poucas opções lado a lado, com marca que desliza
import { Badge, SegmentedControl } from "pingaui";
import { useState } from "react";

const filas = [{ value: "minhas", label: "Minhas", accessory: <Badge size="sm">4</Badge> }, { value: "equipe", label: "Da equipe", accessory: <Badge size="sm">18</Badge> }, { value: "robo", label: "Com o robô" }];

export default function Exemplo() {
  const [fila, setFila] = useState("minhas");
  return <div><SegmentedControl label="Fila" value={fila} onValueChange={setFila} options={filas} /></div>;
}

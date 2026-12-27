// Texto que gira como um caça-níqueis
import { Button, SlotText } from "pingaui";
import { useState } from "react";

export default function Exemplo() {
  const [n, setN] = useState(12480);
  return <div style={{ display: "grid", gap: 16, justifyItems: "center", fontSize: 32 }}><SlotText value={n} announce /><Button variant="secondary" onClick={() => setN(n + 1375)}>Girar</Button></div>;
}

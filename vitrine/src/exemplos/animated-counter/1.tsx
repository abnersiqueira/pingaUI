// Número que rola até o valor novo
import { AnimatedCounter, Button } from "pingaui";
import { useState } from "react";

export default function Exemplo() {
  const [n, setN] = useState(1280);
  return <div style={{ display: "flex", alignItems: "center", gap: 24 }}><AnimatedCounter value={n} label="Conversas" /><Button variant="secondary" onClick={() => setN(n + 137)}>Somar</Button></div>;
}

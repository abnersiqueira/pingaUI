// O que o sistema recebe
import { PhoneField } from "pingaui";
import { useState } from "react";

export default function Exemplo() {
  const [telefone, setTelefone] = useState("5511900000000");
  return (
    <div style={{ display: "grid", gap: 16, width: 320 }}>
      <PhoneField label="Telefone" value={telefone} onValueChange={setTelefone} />
      <span>Valor: <code>{telefone || "vazio"}</code></span>
    </div>
  );
}

// Com erro
import { Button, Cascader } from "pingaui";
import { useState } from "react";

const setores = [
  { value: "vendas", label: "Vendas", options: [{ value: "novos", label: "Clientes novos" }, { value: "renovacao", label: "Renovação" }] },
  { value: "suporte", label: "Suporte", options: [{ value: "n1", label: "Primeiro atendimento" }, { value: "n2", label: "Casos técnicos" }] },
];

export default function Exemplo() {
  const [time, setTime] = useState<string[]>([]), [tentou, setTentou] = useState(false);
  return (
    <form noValidate style={{ width: "100%", maxWidth: 340, display: "grid", gap: 16, justifyItems: "start" }} onSubmit={e => { e.preventDefault(); setTentou(true); }}>
      <div style={{ width: "100%" }}><Cascader label="Time" options={setores} value={time} onValueChange={setTime} error={tentou && !time.length ? "Escolha o time que vai atender." : undefined} /></div>
      <Button type="submit">Transferir</Button>
    </form>
  );
}

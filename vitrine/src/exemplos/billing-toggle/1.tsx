// Alterna mensal e anual, com a economia no preço
import { BillingPrice, BillingToggle } from "pingaui";
import { useState } from "react";

export default function Exemplo() {
  const [periodo, setPeriodo] = useState("monthly"), anual = periodo === "yearly";
  return (
    <div style={{ display: "grid", gap: 16, justifyItems: "start" }}>
      <BillingToggle value={periodo} onValueChange={setPeriodo} />
      <BillingPrice amount={anual ? 239 : 299} was={anual ? 299 : undefined} period="por mês" note={anual ? "R$ 2.868 cobrados uma vez por ano, R$ 720 a menos" : "Cobrado todo mês. No anual, R$ 720 a menos por ano"} />
    </div>
  );
}

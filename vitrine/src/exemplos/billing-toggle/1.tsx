// Alterna mensal e anual, com preço que rola
import { BillingPrice, BillingToggle } from "pingaui";
import { useState } from "react";

export default function Exemplo() {
  const [periodo, setPeriodo] = useState("monthly");
  return (
    <div style={{ display: "grid", gap: 16, justifyItems: "center" }}>
      <BillingToggle value={periodo} onValueChange={setPeriodo} />
      <BillingPrice amount={periodo === "monthly" ? 299 : 239} period="por mês" />
    </div>
  );
}

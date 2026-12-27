// Campo de data com calendário
import { DatePicker } from "pingaui";
import { useState } from "react";

export default function Exemplo() {
  const [dia, setDia] = useState<Date>();
  return <DatePicker label="Vencimento" value={dia} onChange={setDia} />;
}

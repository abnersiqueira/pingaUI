// Calendário de um mês
import { Calendar } from "pingaui";
import { useState } from "react";

export default function Exemplo() {
  const [dia, setDia] = useState<Date>();
  return <Calendar value={dia} onChange={setDia} showToday />;
}

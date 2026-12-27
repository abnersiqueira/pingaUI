// Muitas etapas: as concluídas em uma linha
import { Trace, type TraceStep } from "pingaui";
import { useEffect, useState } from "react";

const total = 200;

export default function Exemplo() {
  const [feitas, setFeitas] = useState(184);
  useEffect(() => {
    if (feitas >= total) return;
    const espera = setTimeout(() => setFeitas(feitas + 1), 900);
    return () => clearTimeout(espera);
  }, [feitas]);
  return (
    <Trace collapse label="Conferência de contratos" style={{ width: "100%", maxWidth: 480 }} steps={Array.from({ length: Math.min(total, feitas + 1) }, (_, i): TraceStep => ({
      id: String(i), title: `Contrato ${1001 + i}`, ...(i === 61 ? { status: "error", detail: "A última página está sem assinatura." } : i < feitas ? { status: "success", duration: 700 + i % 5 * 90 } : { status: "running" }),
    }))} />
  );
}

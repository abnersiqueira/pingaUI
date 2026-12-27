// Falha e nova tentativa
import { MetricCard } from "pingaui";
import { useState } from "react";

export default function Exemplo() {
  const [valor, setValor] = useState<number>();
  const [carregando, setCarregando] = useState(false);
  const buscar = () => {
    setCarregando(true);
    setTimeout(() => { setValor(42); setCarregando(false); }, 1200);
  };
  return (
    <div style={{ width: 280 }}>
      <MetricCard label="Na fila" value={valor} loading={carregando} error={valor === undefined && !carregando ? "falhou" : undefined} onRetry={buscar} context="agora" />
    </div>
  );
}

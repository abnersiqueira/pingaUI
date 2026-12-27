// Do começo ao resumo em uma linha
import { Button, Trace, type TraceStep } from "pingaui";
import { useEffect, useState } from "react";

const etapas = [
  { id: "ler", fazendo: "Lendo a pergunta", feito: "Leu a pergunta", ms: 900 },
  { id: "cobrancas", fazendo: "Consultando cobranças", feito: "Consultou cobranças", ms: 2600, result: "3 atrasadas", input: { Filtro: "Vencidas até 26/12", Verificou: "148 cobranças" } },
  { id: "pagamentos", fazendo: "Conferindo pagamentos de hoje", feito: "Conferiu pagamentos de hoje", ms: 1900, result: "nenhum delas", input: { Origem: "Extrato bancário", Atualizado: "Há 4 minutos" } },
];

export default function Exemplo() {
  const [feitas, setFeitas] = useState(0);
  useEffect(() => {
    if (feitas >= etapas.length) return;
    const espera = setTimeout(() => setFeitas(feitas + 1), etapas[feitas]!.ms);
    return () => clearTimeout(espera);
  }, [feitas]);
  const steps = etapas.slice(0, feitas + 1).map(({ fazendo, feito, ms, ...p }, i): TraceStep => i < feitas ? { ...p, title: feito, status: "success", duration: ms } : { id: p.id, title: fazendo, status: "running" });
  return (
    <div style={{ width: "100%", maxWidth: 480, minHeight: 210, display: "grid", gap: 12, alignContent: "start", justifyItems: "start" }}>
      <Trace summary running={feitas < etapas.length} label="O que a IA fez" steps={steps} style={{ width: "100%" }} />
      <Button size="sm" variant="secondary" disabled={feitas < etapas.length} onClick={() => setFeitas(0)}>Ver de novo</Button>
    </div>
  );
}

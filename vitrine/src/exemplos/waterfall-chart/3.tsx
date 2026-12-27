// Mudança pequena em um valor grande: o eixo pode ser cortado
import { SegmentedControl, WaterfallChart, type WaterfallBaseline } from "pingaui";
import { useState } from "react";

const contatos = [
  { id: "antes", label: "Início", value: 128400, total: true }, { id: "novos", label: "Novos", value: 1830 }, { id: "importados", label: "Importados", value: 640 },
  { id: "repetidos", label: "Repetidos", value: -12 }, { id: "apagados", label: "Apagados", value: -905 }, { id: "fim", label: "Fim", total: true },
];

export default function Exemplo() {
  const [eixo, setEixo] = useState<string>("auto");
  return (
    <WaterfallChart
      label="Contatos na base" steps={contatos} baseline={eixo as WaterfallBaseline}
      actions={<SegmentedControl label="Eixo" options={[{ value: "auto", label: "Cortado" }, { value: "zero", label: "Do zero" }]} value={eixo} onValueChange={setEixo} />}
    />
  );
}

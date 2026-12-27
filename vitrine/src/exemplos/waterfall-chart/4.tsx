// Outra marca, outra forma
import { PingaTheme, WaterfallChart } from "pingaui";

const caixa = [
  { id: "saldo", label: "Saldo", value: 32, total: true }, { id: "recebido", label: "Recebido", value: 58 }, { id: "pago", label: "Pago", value: -41 },
  { id: "imposto", label: "Imposto", value: -13 }, { id: "hoje", label: "Hoje", total: true },
];

export default () => (
  <PingaTheme theme="light" accent="#0f766e" shape="square">
    <WaterfallChart
      label="Caixa da semana" steps={caixa} appearance="flat" height={260} connectors={false} colors={["#0f766e", "#be185d", "#334155"]} defaultSelectedId="pago"
      formatValue={v => `R$ ${v} mil`} formatLabel={String}
      style={{ "--g-waterfall-chart-bar": "56px", "--g-chart-value-size": "34px" } as React.CSSProperties}
    />
  </PingaTheme>
);

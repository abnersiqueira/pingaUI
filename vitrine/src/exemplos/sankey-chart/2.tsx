// Outra marca: cor, forma, aparência, fluxo para baixo e medidas
import { PingaTheme, SankeyChart } from "pingaui";
import type { CSSProperties } from "react";

const nodes = [
  { id: "visita", label: "Visitas" }, { id: "teste", label: "Teste grátis" }, { id: "saiu", label: "Saíram" },
  { id: "mensal", label: "Mensal" }, { id: "anual", label: "Anual" }, { id: "parou", label: "Não assinou" },
];
const links = [
  { source: "visita", target: "teste", value: 640 }, { source: "visita", target: "saiu", value: 360 },
  { source: "teste", target: "mensal", value: 210 }, { source: "teste", target: "anual", value: 130 }, { source: "teste", target: "parou", value: 300 },
];
const medidas = { "--g-sankey-chart-node-width": "14px", "--g-sankey-chart-gap": "12px", "--g-chart-value-size": "22px" } as CSSProperties;

export default () => (
  <PingaTheme accent="#ff5a00" shape="square">
    <div style={{ width: "100%" }}>
      <SankeyChart label="Da visita à assinatura" unit="pessoas" nodes={nodes} links={links} appearance="flat" orientation="vertical" height={380}
        colorBy="target" colors={{ mensal: "#ff5a00", anual: "#b3261e", teste: "#ff9d5c" }} style={medidas} />
    </div>
  </PingaTheme>
);

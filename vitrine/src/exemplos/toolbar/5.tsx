// Com outra marca, forma e nomes à vista
import { PingaTheme, Toolbar, ToolbarButton, ToolbarGroup, ToolbarPanel, ToolbarSeparator } from "pingaui";
import { Bike, Car, Footprints, LocateFixed, Search } from "lucide-react";
import { useState, type CSSProperties } from "react";

const medidas = { "--g-toolbar-button": "40px", "--g-toolbar-padding": "6px", "--g-toolbar-radius": "calc(26px * var(--g-round))", "--g-toolbar-button-radius": "calc(20px * var(--g-round))", "--g-toolbar-offset": "16px" } as CSSProperties;
const ruas = ["M-20 60 L900 150", "M-20 210 L900 250", "M120 -20 L190 360", "M430 -20 L400 360", "M690 -20 L760 360"];

export default function Exemplo() {
  const [modo, setModo] = useState("pe");
  const jeito = (valor: string) => ({ pressed: modo === valor, onClick: () => setModo(valor), showLabel: true });
  return (
    <PingaTheme accent="#0d7a5f" shape="round">
      <div style={{ position: "relative", width: "100%", maxWidth: 860, height: 340, overflow: "hidden", borderRadius: "var(--g-radius-panel)", background: "var(--g-surface-2)" }}>
        <svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 860 340" preserveAspectRatio="xMidYMid slice" fill="none" stroke="var(--g-surface)" strokeWidth="22">
          {ruas.map(d => <path key={d} d={d} />)}
          <path d="M155 90 L175 215 L415 230 L420 110" stroke="var(--g-accent)" strokeWidth="6" strokeLinejoin="round" />
        </svg>
        <Toolbar label="Rota" floating placement="top" align="start" style={medidas}>
          <ToolbarGroup label="Como ir" priority={1}>
            <ToolbarButton label="A pé" icon={<Footprints />} {...jeito("pe")} />
            <ToolbarButton label="Bicicleta" icon={<Bike />} {...jeito("bicicleta")} />
            <ToolbarButton label="Carro" icon={<Car />} {...jeito("carro")} />
          </ToolbarGroup>
          <ToolbarSeparator />
          <ToolbarPanel value="buscar" label="Buscar endereço" icon={<Search />}>
            <input type="text" aria-label="Endereço" placeholder="Rua, número ou lugar" />
            <ToolbarButton label="Usar minha posição" icon={<LocateFixed />} />
          </ToolbarPanel>
        </Toolbar>
      </div>
    </PingaTheme>
  );
}

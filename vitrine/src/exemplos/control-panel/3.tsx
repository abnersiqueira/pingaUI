// Parado na página, ao lado do que ele muda
import { ControlChoice, ControlPanel, ControlRange, ControlSection, ControlToggle } from "pingaui";
import { useState } from "react";

const horas = [["8h", 6], ["9h", 14], ["10h", 22], ["11h", 19], ["12h", 9], ["13h", 11], ["14h", 24], ["15h", 21], ["16h", 17], ["17h", 8]] as const;

export default function Exemplo() {
  const [meta, setMeta] = useState(15), [valores, setValores] = useState(true), [ordem, setOrdem] = useState("hora"), [inicio, setInicio] = useState("8");
  const barras = horas.filter(([h]) => parseInt(h) >= Number(inicio)), lista = ordem === "hora" ? barras : [...barras].sort((a, b) => b[1] - a[1]);
  return (
    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", gap: 28, width: "100%", maxWidth: 760, color: "var(--g-text)", font: "400 13px/1.45 var(--g-font)" }}>
      <section aria-label="Atendimentos por hora" style={{ flex: "1 1 300px", minWidth: 0 }}>
        <strong style={{ display: "block", marginBottom: 12, fontSize: 16, fontWeight: 600 }}>Atendimentos por hora</strong>
        {lista.map(([h, n]) => (
          <div key={h} style={{ display: "grid", gridTemplateColumns: "36px 1fr 28px", alignItems: "center", gap: 8, height: 30 }}>
            <span style={{ color: "var(--g-muted)" }}>{h}</span>
            <span style={{ width: `${(n / 24) * 100}%`, height: 14, borderRadius: "calc(3px * var(--g-round))", background: n >= meta ? "var(--g-action)" : "var(--g-control-border)" }} />
            <span style={{ fontVariantNumeric: "tabular-nums" }}>{valores ? n : ""}</span>
          </div>
        ))}
        <p style={{ margin: "8px 0 0", color: "var(--g-muted)" }}>Em azul, as horas que bateram a meta de {meta}.</p>
      </section>
      <ControlPanel label="Ajustes do gráfico" appearance="flat">
        <ControlRange label="Meta por hora" min={5} max={25} value={meta} onValueChange={setMeta} />
        <ControlChoice label="Ordem" value={ordem} onValueChange={setOrdem} options={[{ value: "hora", label: "Hora" }, { value: "volume", label: "Volume" }]} />
        <ControlToggle label="Mostrar números" checked={valores} onCheckedChange={setValores} />
        <ControlSection value="inicio" label="Começar em" valueText={`${inicio}h`}>
          <ControlChoice list label="Começar em" value={inicio} onValueChange={setInicio} options={[{ value: "8", label: "8h", description: "O dia todo" }, { value: "10", label: "10h", description: "Sem a abertura" }, { value: "13", label: "13h", description: "Só a tarde" }]} />
        </ControlSection>
      </ControlPanel>
    </div>
  );
}

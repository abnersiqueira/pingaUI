// Personalizado: outra marca, forma e medida
import { Button, ControlChoice, ControlPanel, ControlRange, ControlSection, ControlToggle, PingaTheme } from "pingaui";
import { Film, Mic, MonitorUp, Video } from "lucide-react";
import { useState, type CSSProperties } from "react";

const largo = { "--g-control-panel-width": "360px", "--g-control-panel-row": "56px", "--g-control-panel-padding": "4px" } as CSSProperties;

export default function Exemplo() {
  const [microfone, setMicrofone] = useState(true), [camera, setCamera] = useState(false), [ganho, setGanho] = useState(7), [quadros, setQuadros] = useState("30"), [tela, setTela] = useState("janela");
  const ajustes = (
    <>
      <ControlSection value="microfone" icon={<Mic />} label="Microfone" checked={microfone} onCheckedChange={setMicrofone} valueText={microfone ? "Mesa, entrada 2" : "Mudo"}>
        <ControlRange label="Ganho" min={0} max={12} value={ganho} format={v => `${v} dB`} onValueCommit={setGanho} />
      </ControlSection>
      <ControlToggle icon={<Video />} label="Câmera" checked={camera} onCheckedChange={setCamera} />
      <ControlChoice icon={<Film />} label="Quadros por segundo" value={quadros} onValueChange={setQuadros} options={[{ value: "24", label: "24" }, { value: "30", label: "30" }, { value: "60", label: "60" }]} />
      <ControlSection value="tela" icon={<MonitorUp />} label="Compartilhar" valueText={tela === "janela" ? "Uma janela" : "A tela inteira"}>
        <ControlChoice list label="Compartilhar" value={tela} onValueChange={setTela} options={[{ value: "janela", label: "Uma janela" }, { value: "tela", label: "A tela inteira" }]} />
      </ControlSection>
    </>
  );
  return (
    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", justifyContent: "center", gap: 28, width: "100%", maxWidth: 760 }}>
      <PingaTheme accent="orange" shape="square"><ControlPanel label="Estúdio" style={largo}>{ajustes}</ControlPanel></PingaTheme>
      <PingaTheme accent="green" shape="round"><ControlPanel label="Estúdio" labels={{ on: "No ar", off: "Fora do ar" }} trigger={<Button variant="secondary">Abrir ajustes</Button>} align="center">{ajustes}</ControlPanel></PingaTheme>
    </div>
  );
}

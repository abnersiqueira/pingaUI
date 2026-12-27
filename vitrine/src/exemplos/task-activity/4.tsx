// Outra marca, medidas e textos
import { PingaTheme, TaskActivity, type TaskActivityItem } from "pingaui";
import type { CSSProperties } from "react";

const medidas = { "--g-task-activity-height": "48px", "--g-task-activity-width": "400px", "--g-task-activity-row": "64px", "--g-task-activity-radius": "calc(24px * var(--g-round))", "--g-task-activity-gap": "20px" } as CSSProperties;
const envios: TaskActivityItem[] = [
  { id: "1", title: "Casamento na serra", detail: "118 de 240 fotos", status: "running", progress: 49 },
  { id: "2", title: "Retratos da família Prado", status: "queued" },
  { id: "3", title: "Feira de domingo", detail: "2 fotos não abriram", status: "partial" },
];
const fotos = ["#8a5a44", "#c9a27a", "#4f6d7a", "#d8d2c4", "#7a8f5a", "#2f3e46", "#b5651d", "#e0c9a6", "#5b7f95", "#a3b18a"];

export default () => (
  <PingaTheme accent="#0d7a5f" shape="square">
    <div style={{ position: "relative", width: "100%", maxWidth: 860, height: 380, overflow: "hidden", background: "var(--g-surface)" }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 8, padding: 8 }}>{fotos.map(cor => <div key={cor} style={{ height: 178, background: cor }} />)}</div>
      <TaskActivity
        position="absolute" placement="bottom-start" defaultOpen tasks={envios} style={medidas} onCancel={() => {}} onRetry={() => {}}
        labels={{ title: "Envios", cancel: "Parar", queued: "Esperando a vez", partial: "Faltou", summary: l => `${l.length} álbuns, 1 com pendência` }}
      />
    </div>
  </PingaTheme>
);

// Alternar entre dois estados
import { ActionSwap } from "pingaui";
import { Pause, Play } from "lucide-react";

const icone = { size: 16, strokeWidth: 1.75, absoluteStrokeWidth: true };

export default function Exemplo() {
  return (
    <ActionSwap
      states={[
        { id: "ativo", label: "Pausar robô", icon: <Pause {...icone} />, variant: "secondary", pendingLabel: "Retomando…" },
        { id: "pausado", label: "Retomar robô", icon: <Play {...icone} />, variant: "primary", pendingLabel: "Pausando…" },
      ]}
      onAction={() => new Promise(r => setTimeout(r, 900))}
    />
  );
}

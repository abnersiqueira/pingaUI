// Confirmação que volta sozinha
import { ActionSwap } from "pingaui";
import { Check, Send } from "lucide-react";

const icone = { size: 16, strokeWidth: 1.75, absoluteStrokeWidth: true };

export default function Exemplo() {
  return (
    <ActionSwap
      states={[
        { id: "enviar", label: "Enviar convite", icon: <Send {...icone} /> },
        { id: "enviado", label: "Convite enviado", icon: <Check {...icone} />, variant: "soft", pendingLabel: "Enviando…", holdMs: 2000 },
      ]}
      onAction={() => new Promise(r => setTimeout(r, 900))}
    />
  );
}

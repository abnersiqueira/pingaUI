// Outra marca, outra forma e um painel próprio
import { PingaTheme, SelectionBar } from "pingaui";
import { Mail, Printer } from "lucide-react";
import { useState } from "react";

export default function Exemplo() {
  const [mesas, setMesas] = useState(["4", "7", "12"]);
  return (
    <PingaTheme accent="green" shape="square">
      <div style={{ "--g-selection-bar-gap": "20px" } as React.CSSProperties}>
        <SelectionBar
          count={mesas.length} noun={["mesa", "mesas"]} onClear={() => setMesas([])} total={18} onSelectAll={() => setMesas(Array.from({ length: 18 }, (_, i) => String(i + 1)))}
          labels={{ count: (n, nome) => `${nome}: ${n}`, selectAll: total => `As ${total} do salão`, clear: "Desmarcar" }}
          renderItems={() => <p style={{ margin: 8 }}>Mesas {mesas.join(", ")}</p>}
          actions={[
            { id: "imprimir", label: "Imprimir conta", icon: <Printer />, tone: "primary", onAction: () => {} },
            { id: "avisar", label: "Avisar a cozinha", icon: <Mail />, onAction: () => {} },
          ]}
        />
      </div>
    </PingaTheme>
  );
}

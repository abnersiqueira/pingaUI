// Os estados, lado a lado
import { SelectionBar, type SelectionBarAction } from "pingaui";
import { Archive, Tag } from "lucide-react";
import { useEffect, useRef } from "react";

const itens = Array.from({ length: 12 }, (_, i) => ({ id: String(i), label: `Cliente ${i + 1}` }));
const done = ["arquivado", "arquivados"] as const;
const estados: Record<string, Partial<SelectionBarAction>> = {
  "Seleção": {},
  "Pergunta antes": { confirm: true, tone: "danger", label: "Excluir" },
  "Em andamento": { onAction: () => new Promise(() => {}) },
  "Concluído": { undo: () => {} },
  "Parte falhou": { onAction: () => ({ failed: ["2", "5", "7"] }) },
  "Falhou": { onAction: () => { throw new Error("O servidor não respondeu."); } },
};

function Estado({ nome, acao }: { nome: string; acao: Partial<SelectionBarAction> }) {
  const barra = useRef<HTMLDivElement>(null);
  // Só para a vitrine: aciona o botão, para a barra já aparecer neste estado.
  useEffect(() => { if (nome !== "Seleção") barra.current!.querySelector<HTMLElement>("[data-acao=arquivar]")?.click(); }, [nome]);
  return (
    <div>
      <p style={{ margin: 0, color: "var(--g-muted)", fontSize: 13, textAlign: "center" }}>{nome}</p>
      <SelectionBar
        ref={barra} shortcut={null} labels={{ region: nome }} count={12} noun={["cliente", "clientes"]} items={itens} onClear={() => {}}
        actions={[{ id: "arquivar", label: "Arquivar", icon: <Archive />, done, onAction: () => {}, ...acao }, { id: "etiquetar", label: "Etiquetar", icon: <Tag />, onAction: () => {} }]}
      />
    </div>
  );
}

export default function Exemplo() {
  return <div style={{ display: "grid", gap: 8 }}>{Object.entries(estados).map(([nome, acao]) => <Estado key={nome} {...{ nome, acao }} />)}</div>;
}

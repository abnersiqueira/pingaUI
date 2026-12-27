// Numa lista própria, com itens de outra página e uma parte que falha
import { Checkbox, SelectionBar } from "pingaui";
import { FolderInput, Mail, Trash2 } from "lucide-react";
import { useState } from "react";

const arquivos = Array.from({ length: 24 }, (_, i) => ({ id: `a${i + 1}`, nome: `${["Contrato", "Proposta", "Recibo", "Planta"][i % 4]} ${String(i + 1).padStart(2, "0")}.pdf`, pagina: i < 12 ? 1 : 2 }));
const espera = (ms: number) => new Promise<void>(pronto => setTimeout(pronto, ms));

export default function Exemplo() {
  const [pagina, setPagina] = useState(1);
  const [ids, setIds] = useState(["a1", "a3", "a14"]);
  const trocar = (id: string) => setIds(l => (l.includes(id) ? l.filter(i => i !== id) : [...l, id]));
  return (
    <div style={{ maxWidth: 640, marginInline: "auto" }}>
      <div role="group" aria-label="Páginas" style={{ display: "flex", gap: 16, paddingBottom: 8 }}>
        {[1, 2].map(p => <label key={p} style={{ display: "flex", alignItems: "center", gap: 6, minHeight: 32 }}><input type="radio" name="pagina-de-arquivos" checked={p === pagina} onChange={() => setPagina(p)} />Página {p}</label>)}
      </div>
      {/* A caixa que rola. A barra vem por último, dentro dela. */}
      <div data-rolagem="" style={{ position: "relative", height: 300, overflow: "auto", border: "1px solid var(--g-border)", borderRadius: "var(--g-radius)", background: "var(--g-surface)" }}>
        <ul style={{ margin: 0, padding: 0, listStyle: "none" }}>
          {arquivos.filter(a => a.pagina === pagina).map(a => (
            <li key={a.id} data-row-id={a.id} style={{ borderBottom: "1px solid var(--g-border)", background: ids.includes(a.id) ? "var(--g-selected)" : undefined }}>
              <div style={{ display: "flex", alignItems: "center", minHeight: 44, padding: "0 16px" }}><Checkbox label={a.nome} checked={ids.includes(a.id)} onCheckedChange={() => trocar(a.id)} /></div>
            </li>
          ))}
        </ul>
        <SelectionBar
          count={ids.length} noun={["arquivo", "arquivos"]} onClear={() => setIds([])}
          items={arquivos.filter(a => ids.includes(a.id)).map(a => ({ id: a.id, label: a.nome, detail: a.pagina === pagina ? undefined : `página ${a.pagina}` }))} onRemoveItem={trocar}
          actions={[
            { id: "enviar", label: "Enviar", icon: <Mail />, tone: "primary", done: ["enviado", "enviados"], onAction: async ({ ids: quais = [], retry }) => { await espera(800); return { failed: retry ? [] : quais.slice(-1) }; } },
            { id: "mover", label: "Mover", icon: <FolderInput />, onAction: async () => { await espera(800); throw new Error("A pasta está sem espaço. Libere espaço e tente de novo."); } },
            { id: "excluir", label: "Excluir", icon: <Trash2 />, tone: "danger", confirm: n => `Excluir ${n === 1 ? "este arquivo" : `estes ${n} arquivos`}? Não dá para desfazer.`, done: ["excluído", "excluídos"], onAction: () => espera(700) },
          ]}
        />
      </div>
    </div>
  );
}

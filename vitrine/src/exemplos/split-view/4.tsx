// Outra marca, medidas e partes
import { Badge, Button, PingaTheme, SplitView } from "pingaui";
import { Download } from "lucide-react";
import { useState, type CSSProperties } from "react";

const medidas = {
  height: 480, "--g-split-view-header": "64px", "--g-split-view-title": "18px", "--g-split-view-padding": "24px", "--g-split-view-bg": "var(--g-surface-2)",
} as CSSProperties;
const amostras = [
  { nome: "Linho cru", ref: "TX-204", cor: "#d9cbb2", usos: ["Cortina", "Almofada"], largura: "2,80 m", peso: "240 g/m²", rolos: 14 },
  { nome: "Sarja oliva", ref: "TX-187", cor: "#6b7046", usos: ["Estofado", "Bolsa"], largura: "1,60 m", peso: "310 g/m²", rolos: 6 },
  { nome: "Veludo telha", ref: "TX-311", cor: "#a4492e", usos: ["Estofado"], largura: "1,40 m", peso: "380 g/m²", rolos: 3 },
  { nome: "Lona areia", ref: "TX-098", cor: "#c2b08d", usos: ["Área externa"], largura: "1,50 m", peso: "420 g/m²", rolos: 21 },
  { nome: "Tricoline azul", ref: "TX-266", cor: "#4d6f94", usos: ["Camisa", "Forro"], largura: "1,50 m", peso: "115 g/m²", rolos: 32 },
  { nome: "Jacquard chumbo", ref: "TX-140", cor: "#4a4c52", usos: ["Estofado", "Cortina"], largura: "1,40 m", peso: "350 g/m²", rolos: 8 },
  { nome: "Algodão rosado", ref: "TX-222", cor: "#c99a90", usos: ["Cama"], largura: "2,50 m", peso: "180 g/m²", rolos: 17 },
  { nome: "Brim índigo", ref: "TX-175", cor: "#2f3f5c", usos: ["Uniforme"], largura: "1,60 m", peso: "290 g/m²", rolos: 11 },
];

export default function Exemplo() {
  const [ref, setRef] = useState<string | null>("TX-311"), atual = amostras.find(a => a.ref === ref);
  return (
    <PingaTheme accent="#0d7a5f" shape="square">
      <SplitView
        style={medidas} appearance="none" breakpoints={{ column: 640, drawer: 480 }} defaultWidth={300} classNames={{ list: "amostras", title: "nome-do-tecido" }} labels={{ list: "Tecidos", resize: "Largura da ficha" }}
        open={Boolean(atual)} onOpenChange={() => setRef(null)} inspectorLabel={atual?.nome ?? ""}
        actions={<Button iconOnly size="sm" variant="ghost" aria-label="Baixar ficha"><Download size={16} aria-hidden="true" /></Button>}
        inspector={atual && (
          <div key={atual.ref} style={{ display: "grid", gap: 20 }}>
            <div style={{ height: 140, background: atual.cor }} />
            <dl style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "10px 24px", margin: 0 }}>
              {[["Referência", atual.ref], ["Largura", atual.largura], ["Gramatura", atual.peso], ["Em estoque", `${atual.rolos} rolos`]].map(([nome, valor]) => (
                <div key={nome} style={{ display: "contents" }}><dt style={{ color: "var(--g-muted)" }}>{nome}</dt><dd style={{ margin: 0, textAlign: "end", fontVariantNumeric: "tabular-nums" }}>{valor}</dd></div>
              ))}
            </dl>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{atual.usos.map(u => <Badge key={u}>{u}</Badge>)}</div>
          </div>
        )}
      >
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(132px, 1fr))", alignContent: "start", gap: 12, padding: 4 }}>
          {amostras.map(a => (
            <button key={a.ref} type="button" aria-current={a.ref === ref || undefined} onClick={() => setRef(a.ref)}
              style={{ display: "grid", alignContent: "start", gap: 8, padding: 8, border: "1px solid", borderColor: a.ref === ref ? "var(--g-accent)" : "var(--g-border)", background: "var(--g-surface)", color: "var(--g-text)", font: "inherit", textAlign: "start", cursor: "pointer" }}>
              <span style={{ height: 96, background: a.cor }} />
              <span>{a.nome}<br /><small style={{ color: "var(--g-muted)" }}>{a.ref}</small></span>
            </button>
          ))}
        </div>
      </SplitView>
    </PingaTheme>
  );
}

// Outra marca, sobre conteúdo colorido
import { Button, PingaTheme, StickyBar } from "pingaui";
import { ArrowLeft } from "lucide-react";

const cores = ["#e4572e", "#f3a712", "#2e86ab", "#3b8c5a", "#f5f0e6", "#8d3b72", "#17324d", "#d7263d", "#76b041"];

export default () => (
  <PingaTheme accent="green" shape="round">
    <div style={{ width: "100%", maxWidth: 520, height: 440, overflow: "auto", border: "1px solid var(--g-border)", borderRadius: "var(--g-radius-panel)", background: "var(--g-surface)" }}>
      <StickyBar title="Coleção de verão" status={{ tone: "busy", label: "Enviando 3 fotos…" }} classNames={{ title: "titulo-da-colecao" }}
        style={{ "--g-sticky-bar-height": "64px", "--g-sticky-bar-padding": "20px", "--g-sticky-bar-title-size": "17px" } as React.CSSProperties}
        start={<Button iconOnly size="sm" variant="ghost" aria-label="Voltar"><ArrowLeft size={18} aria-hidden="true" /></Button>} />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, padding: "0 20px 20px" }}>
        {[...cores, ...cores].map((cor, i) => <div key={i} style={{ aspectRatio: i % 3 ? "1" : "2 / 1", gridColumn: i % 3 ? undefined : "1 / -1", borderRadius: "var(--g-radius)", background: cor }} />)}
      </div>
    </div>
  </PingaTheme>
);

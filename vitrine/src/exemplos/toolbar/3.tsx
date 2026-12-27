// Fluxo: barra vertical presa à esquerda
import { Toolbar, ToolbarButton, ToolbarGroup, ToolbarPanel, ToolbarSeparator } from "pingaui";
import { Clock, GitBranch, Maximize, MessageCircle, Minus, MousePointer2, Plus, Search, Split, Tag } from "lucide-react";
import { useState } from "react";

const passos = [["Início", "Mensagem recebida"], ["Horário", "Seg. a sex., 8 h às 18 h"], ["Menu", "1 pedidos, 2 financeiro"], ["Transferir", "Time de pedidos"], ["Etiqueta", "Aguardando retorno"], ["Fim", "Conversa encerrada"]];

export default function Exemplo() {
  const [modo, setModo] = useState("selecionar"), [zoom, setZoom] = useState(100), [termo, setTermo] = useState("");
  const criar = (valor: string) => ({ pressed: modo === valor, onClick: () => setModo(valor) });
  return (
    <div style={{ position: "relative", width: "100%", maxWidth: 860, height: 440, overflow: "hidden", border: "1px solid var(--g-border)", borderRadius: "var(--g-radius-panel)", background: "var(--g-bg)", color: "var(--g-text)", font: "400 13px/1.4 var(--g-font)" }}>
      <div tabIndex={0} role="region" aria-label="Fluxo de atendimento" style={{ height: "100%", boxSizing: "border-box", overflow: "auto", padding: "20px 20px 20px var(--g-toolbar-left, 68px)" }}>
        <ol style={{ display: "grid", gap: 28, width: 260, margin: 0, padding: 0, listStyle: "none", zoom: zoom / 100 }}>
          {passos.map(([nome, texto]) => {
            const achou = termo && `${nome} ${texto}`.toLowerCase().includes(termo.toLowerCase());
            return <li key={nome} style={{ padding: 14, border: "1px solid var(--g-border)", borderRadius: "var(--g-radius)", background: "var(--g-surface)", outline: achou ? "2px solid var(--g-accent)" : undefined }}><strong style={{ fontSize: 14 }}>{nome}</strong><br /><span style={{ color: "var(--g-muted)" }}>{texto}</span></li>;
          })}
        </ol>
      </div>
      <Toolbar label="Ferramentas do fluxo" floating placement="left">
        <ToolbarButton label="Selecionar" shortcut="V" icon={<MousePointer2 />} {...criar("selecionar")} />
        <ToolbarSeparator />
        <ToolbarGroup label="Blocos" priority={1}>
          <ToolbarButton label="Mensagem" icon={<MessageCircle />} {...criar("mensagem")} />
          <ToolbarButton label="Condição" icon={<GitBranch />} {...criar("condicao")} />
          <ToolbarButton label="Horário" icon={<Clock />} {...criar("horario")} />
          <ToolbarButton label="Dividir" icon={<Split />} {...criar("dividir")} />
          <ToolbarButton label="Etiqueta" icon={<Tag />} {...criar("etiqueta")} />
        </ToolbarGroup>
        <ToolbarSeparator />
        <ToolbarGroup label="Buscar" priority={2}>
          <ToolbarPanel value="buscar" label="Buscar bloco" icon={<Search />}><input type="text" aria-label="Buscar bloco" placeholder="Nome ou texto" value={termo} onChange={e => setTermo(e.target.value)} style={{ width: 200 }} /></ToolbarPanel>
        </ToolbarGroup>
        <ToolbarGroup label="Zoom">
          <ToolbarButton label="Aproximar" icon={<Plus />} disabled={zoom >= 150} onClick={() => setZoom(zoom + 10)} />
          <ToolbarButton label="Afastar" icon={<Minus />} disabled={zoom <= 50} onClick={() => setZoom(zoom - 10)} />
          <ToolbarButton label="Tamanho real" icon={<Maximize />} onClick={() => setZoom(100)} />
        </ToolbarGroup>
      </Toolbar>
    </div>
  );
}

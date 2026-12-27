// Todos os estados
import { Toolbar, ToolbarButton, ToolbarGroup, ToolbarPanel, ToolbarSeparator, type ToolbarProps } from "pingaui";
import { AlignLeft, Bold, Italic, Search, Trash2, Underline } from "lucide-react";
import type { ReactNode } from "react";

const Barra = ({ nomes = true, ...props }: Partial<ToolbarProps> & { nomes?: boolean }) => (
  <Toolbar label="Formatação" {...props}>
    <ToolbarGroup label="Estilo" priority={1}>
      <ToolbarButton label="Negrito" icon={<Bold />} pressed />
      <ToolbarButton label="Itálico" icon={<Italic />} pressed={false} />
      <ToolbarButton label="Sublinhado" icon={<Underline />} disabled />
    </ToolbarGroup>
    <ToolbarSeparator />
    <ToolbarGroup label="Bloco">
      <ToolbarButton label="À esquerda" icon={<AlignLeft />} />
      <ToolbarButton label="Excluir" icon={<Trash2 />} />
    </ToolbarGroup>
    <ToolbarPanel value="buscar" label="Buscar" icon={<Search />} showLabel={nomes}><input type="text" aria-label="Buscar no texto" placeholder="Buscar" /></ToolbarPanel>
  </Toolbar>
);
const Caso = ({ nome, children }: { nome: string; children: ReactNode }) => <div style={{ display: "grid", gap: 8, minWidth: 0 }}><span style={{ color: "var(--g-muted)", font: "400 13px/1.4 var(--g-font)" }}>{nome}</span>{children}</div>;
const area = { position: "relative", height: 92, border: "1px solid var(--g-border)", borderRadius: "var(--g-radius)", background: "var(--g-surface)" } as const;

export default () => (
  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))", gap: 24, width: "100%", maxWidth: 760 }}>
    <Caso nome="Parada: ligado, desligado e indisponível"><Barra /></Caso>
    <Caso nome="Parada, com contorno"><Barra appearance="flat" /></Caso>
    <Caso nome="Sem espaço: o que não cabe vai para Mais"><div style={{ width: 256 }}><Barra appearance="panel" /></div></Caso>
    <Caso nome="Com a ferramenta aberta"><Barra appearance="flat" defaultActivePanel="buscar" /></Caso>
    <Caso nome="Flutuando em cima"><div style={area}><Barra floating placement="top" /></div></Caso>
    <Caso nome="Flutuando, com a ferramenta aberta"><div style={area}><Barra floating defaultActivePanel="buscar" /></div></Caso>
    <Caso nome="Vertical"><Barra nomes={false} orientation="vertical" appearance="flat" /></Caso>
    <Caso nome="Vertical, à direita, sem espaço"><div style={{ ...area, height: 210 }}><Barra floating placement="right" nomes={false} /></div></Caso>
  </div>
);

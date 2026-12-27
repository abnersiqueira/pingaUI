// Menu de um sistema de atendimento
import { Item, Avatar, Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarHeader, SidebarItem, SidebarProvider, SidebarSubmenu, SidebarTrigger } from "pingaui";
import { BarChart3, Bot, MessageCircle, Settings, Users } from "lucide-react";
import { useState } from "react";

export default function Exemplo() {
  const [pagina, setPagina] = useState("Conversas");
  const item = (nome: string) => ({ active: pagina === nome, onSelect: () => setPagina(nome), children: nome });
  return (
    <SidebarProvider>
      <div style={{ display: "flex", width: "100%", height: 520, overflow: "hidden", border: "1px solid var(--g-border)", borderRadius: 16 }}>
        <Sidebar label="Sistema">
          <SidebarHeader style={{ fontWeight: 700, paddingInline: 22, whiteSpace: "nowrap" }}>Empresa</SidebarHeader>
          <SidebarContent>
            <SidebarGroup label="Atendimento">
              <SidebarItem icon={<MessageCircle size={18} />} badge={3} {...item("Conversas")} />
              <SidebarItem icon={<Users size={18} />} {...item("Contatos")} />
              <SidebarItem icon={<Bot size={18} />} {...item("Robôs")} />
            </SidebarGroup>
            <SidebarGroup label="Gestão">
              <SidebarSubmenu icon={<BarChart3 size={18} />} label="Relatórios">
                <SidebarItem {...item("Vendas")} />
                <SidebarItem {...item("Tempo de resposta")} />
              </SidebarSubmenu>
              <SidebarItem icon={<Settings size={18} />} {...item("Configurações")} />
            </SidebarGroup>
          </SidebarContent>
          <SidebarFooter style={{ padding: 6 }}><Item size="sm" style={{ width: 250, flexWrap: "nowrap" }} media={<Avatar name="Ana Souza" aria-hidden="true" />} title="Ana Souza" description="Gestora" /></SidebarFooter>
        </Sidebar>
        <div style={{ flex: 1, minWidth: 0, padding: 16 }}>
          <SidebarTrigger />
          <p style={{ margin: "16px 0 0", fontSize: 20, fontWeight: 600 }}>{pagina}</p>
        </div>
      </div>
    </SidebarProvider>
  );
}

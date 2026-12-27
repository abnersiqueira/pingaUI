// Só texto, em seções
import { Sidebar, SidebarContent, SidebarGroup, SidebarItem, SidebarProvider, SidebarTrigger } from "pingaui";

export default () => (
  <SidebarProvider shortcut={false}>
    <div style={{ display: "flex", width: "100%", height: 340, overflow: "hidden", border: "1px solid var(--g-border)", borderRadius: 16 }}>
      <Sidebar label="Ajuda">
        <SidebarContent>
          <SidebarGroup label="Começar">
            <SidebarItem href="#conectar" active>Conectar o WhatsApp</SidebarItem>
            <SidebarItem href="#equipe">Convidar a equipe</SidebarItem>
          </SidebarGroup>
          <SidebarGroup label="Robôs">
            <SidebarItem href="#primeiro">Criar o primeiro fluxo</SidebarItem>
            <SidebarItem href="#transferir">Transferir para uma pessoa quando o robô não souber responder</SidebarItem>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
      <div style={{ padding: 16 }}><SidebarTrigger /></div>
    </div>
  </SidebarProvider>
);

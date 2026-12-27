// Já recolhida, com a escolha guardada pelo sistema
import { Sidebar, SidebarContent, SidebarGroup, SidebarItem, SidebarProvider, SidebarTrigger } from "pingaui";
import { Home, Inbox, Users } from "lucide-react";
import { useState } from "react";

export default function Exemplo() {
  // No sistema, leia e grave em um cookie: o servidor já desenha a barra do jeito certo.
  const [aberta, setAberta] = useState(false);
  return (
    <SidebarProvider open={aberta} onOpenChange={setAberta} shortcut={false}>
      <div style={{ display: "flex", width: "100%", height: 260, overflow: "hidden", border: "1px solid var(--g-border)", borderRadius: 16 }}>
        <Sidebar label="Loja">
          <SidebarContent>
            <SidebarGroup>
              <SidebarItem icon={<Home size={18} />} href="#inicio" active>Início</SidebarItem>
              <SidebarItem icon={<Inbox size={18} />} href="#pedidos" badge={12}>Pedidos</SidebarItem>
              <SidebarItem icon={<Users size={18} />} href="#clientes">Clientes</SidebarItem>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>
        <div style={{ padding: 16 }}><SidebarTrigger /></div>
      </div>
    </SidebarProvider>
  );
}

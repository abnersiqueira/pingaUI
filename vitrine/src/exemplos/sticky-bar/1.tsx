// Título que passa para a barra, dentro de uma área que rola
import { Avatar, Badge, Button, DropdownMenu, Item, StickyBar } from "pingaui";
import { Archive, Download, Plus, Printer } from "lucide-react";

const nomes = ["Padaria Aurora", "Oficina do Beto", "Clínica Vida Nova", "Mercado São Jorge", "Studio Lume", "Escola Girassol", "Pet Shop Amigo Fiel", "Farmácia Central"];
const pedidos = Array.from({ length: 24 }, (_, i) => ({ id: 1048 - i, cliente: nomes[i % nomes.length]!, itens: 2 + (i * 5) % 9, pago: i % 3 !== 1 }));

export default () => (
  <div style={{ width: "100%", height: 460, overflow: "auto", border: "1px solid var(--g-border)", borderRadius: "var(--g-radius-panel)", background: "var(--g-surface)" }}>
    <StickyBar title="Pedidos" headingLevel={2} collapse end={<>
      <DropdownMenu label="Opções" items={[{ label: "Baixar planilha", icon: <Download size={16} /> }, { label: "Imprimir", icon: <Printer size={16} /> }, { label: "Arquivar entregues", icon: <Archive size={16} />, separatorBefore: true }]} />
      <Button size="sm"><Plus size={16} aria-hidden="true" />Novo</Button>
    </>} />
    <div style={{ padding: "0 8px 12px" }}>
      {pedidos.map(p => <Item key={p.id} media={<Avatar name={p.cliente} aria-hidden="true" />} title={p.cliente} description={`Pedido ${p.id}, ${p.itens} itens`} meta={<Badge tone={p.pago ? "success" : "warning"}>{p.pago ? "Pago" : "A receber"}</Badge>} onSelect={() => {}} />)}
    </div>
  </div>
);

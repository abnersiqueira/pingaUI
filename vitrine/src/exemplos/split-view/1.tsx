// Tabela com edição ao lado, e a pergunta sobre o que não foi salvo
import { Badge, Button, DataTable, Input, Select, SplitView, StickyBar, Textarea, type BadgeTone, type Column, type SplitViewControls } from "pingaui";
import { useMemo, useRef, useState, type CSSProperties } from "react";

interface Pedido { id: string; cliente: string; cidade: string; valor: number; prazo: string; situacao: string; obs: string }

const situacoes: Record<string, { label: string; tone: BadgeTone }> = {
  separar: { label: "A separar", tone: "warning" }, transito: { label: "Em trânsito", tone: "info" }, entregue: { label: "Entregue", tone: "success" }, atraso: { label: "Atrasado", tone: "danger" },
};
const clientes = ["Mercado Aroeira", "Padaria Três Irmãos", "Oficina Boa Vista", "Papelaria Central", "Ótica Lume", "Farmácia do Largo", "Café Serrano", "Livraria Atlântica"];
const cidades = ["Recife", "Curitiba", "Goiânia", "Belém", "Natal"];
const iniciais: Pedido[] = Array.from({ length: 240 }, (_, i) => ({
  id: String(1042 - i), cliente: clientes[(i * 5) % 8]!, cidade: cidades[(i * 3) % 5]!, valor: 180 + ((i * 7919) % 9400), prazo: `${String(28 - (i % 27)).padStart(2, "0")}/11`,
  situacao: Object.keys(situacoes)[(i * 7) % 4]!, obs: i % 3 ? "" : "Entregar pela rua de trás, das 8h às 11h.",
}));
const reais = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const chave = (p: Pedido) => p.id;

export default function Exemplo() {
  const [pedidos, setPedidos] = useState(iniciais), [rascunho, setRascunho] = useState<Pedido | null>(null);
  const controles = useRef<SplitViewControls>(null), atual = rascunho?.id;
  const mudou = rascunho !== null && !pedidos.includes(rascunho);
  const mudar = (campos: Partial<Pedido>) => setRascunho(r => r && { ...r, ...campos });
  const salvar = () => { if (rascunho) setPedidos(todos => todos.map(p => (p.id === rascunho.id ? rascunho : p))); };

  const colunas = useMemo<Column<Pedido>[]>(() => {
    const abrir = async (p: Pedido) => { if (p.id !== atual && await controles.current!.confirmLeave()) setRascunho(p); };
    return [
      { key: "id", header: "Pedido", width: 88, cell: p => <Button size="sm" variant={p.id === atual ? "soft" : "ghost"} aria-current={p.id === atual || undefined} onClick={() => void abrir(p)}>{p.id}</Button> },
      { key: "cliente", header: "Cliente", width: "minmax(156px, 1fr)" },
      { key: "situacao", header: "Situação", width: 128, cell: p => <Badge tone={situacoes[p.situacao]!.tone} dot>{situacoes[p.situacao]!.label}</Badge> },
      { key: "valor", header: "Valor", width: 120, align: "end", cell: p => reais(p.valor) },
      { key: "prazo", header: "Prazo", width: 88, align: "end" },
      { key: "cidade", header: "Cidade", width: 120 },
    ];
  }, [atual]);

  return (
    <SplitView
      style={{ height: 560 }} controls={controles} defaultWidth={320} breakpoints={{ column: 680, drawer: 480 }} labels={{ list: "Pedidos" }}
      open={rascunho !== null} onOpenChange={() => setRascunho(null)} unsaved={mudou}
      inspectorLabel={`Pedido ${atual ?? ""}`}
      inspector={rascunho && (
        <div key={rascunho.id} style={{ display: "grid", gap: 16 }}>
          <Input label="Cliente" value={rascunho.cliente} onChange={e => mudar({ cliente: e.target.value })} />
          <Select label="Situação" value={rascunho.situacao} onValueChange={situacao => mudar({ situacao })} options={Object.entries(situacoes).map(([value, { label }]) => ({ value, label }))} />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Input label="Cidade" value={rascunho.cidade} onChange={e => mudar({ cidade: e.target.value })} />
            <Input label="Prazo" value={rascunho.prazo} onChange={e => mudar({ prazo: e.target.value })} />
          </div>
          <Textarea label="Observações" rows={4} value={rascunho.obs} onChange={e => mudar({ obs: e.target.value })} />
        </div>
      )}
      footer={<Button size="sm" disabled={!mudou} onClick={() => { salvar(); controles.current?.focus("inspector"); }}>Salvar</Button>}
    >
      <StickyBar size="compact" title="Pedidos" end={<Badge>{pedidos.length}</Badge>} />
      <div style={{ "--g-radius": "0px" } as CSSProperties}>
        <DataTable label="Pedidos" columns={colunas} rows={pedidos} getRowId={chave} height={508} density="compact" />
      </div>
    </SplitView>
  );
}

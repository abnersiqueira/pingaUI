// Com a DataTable: conferir pedidos sem abrir nenhum
import { Badge, Button, DataTable, Dialog, Peek, useDrawerItem, type Column } from "pingaui";
import { Eye } from "lucide-react";
import { useCallback, useRef, useState } from "react";

interface Pedido { id: string; cliente: string; situacao: "Pago" | "Aguardando" | "Atrasado"; total: number; quando: string }
interface Detalhe { itens: [nome: string, quantos: number, preco: number][]; frete: number; entrega: string; prazo: string; pagamento: string; nota?: string }

const clientes = ["Mercado Aurora", "Padaria Três Irmãos", "Oficina do Nando", "Clínica Vida Leve", "Papelaria Central", "Restaurante Maré Alta", "Pet Shop Bicho Solto", "Construtora Horizonte"];
const produtos: [string, number][] = [["Bobina térmica 80 mm, caixa com 30", 189.9], ["Etiqueta adesiva 100 × 50", 64.5], ["Leitor de código de barras", 312], ["Gaveta de dinheiro", 268], ["Fita de transferência", 41.2], ["Suporte para impressora", 97]];
const enderecos = ["Rua das Laranjeiras, 214, Recife", "Av. Sete de Setembro, 1.020, Curitiba", "Rua do Porto, 77, sala 3, Santos", "Travessa Ipê, 45, Goiânia"];
const pedidos: Pedido[] = Array.from({ length: 24 }, (_, i) => ({
  id: String(1042 + i), cliente: clientes[(i * 3) % 8]!, situacao: (["Pago", "Aguardando", "Pago", "Atrasado", "Pago"] as const)[i % 5]!, total: detalheDe(i).itens.reduce((s, [, n, p]) => s + n * p, detalheDe(i).frete), quando: `${String(12 + (i % 14)).padStart(2, "0")}/12`,
}));
function detalheDe(i: number): Detalhe {
  return {
    itens: Array.from({ length: 2 + (i % 3) }, (_, k) => { const [nome, preco] = produtos[(i + k * 2) % 6]!; return [nome, 1 + ((i + k) % 4), preco]; }),
    frete: 18 + (i % 4) * 7.5, entrega: enderecos[i % 4]!, prazo: `Chega até ${18 + (i % 10)}/12`, pagamento: ["Pix", "Boleto, 14 dias", "Cartão final 4821, em 3×"][i % 3]!,
    nota: i % 4 === 1 ? "Entregar pela porta dos fundos, até as 11h." : undefined,
  };
}
const dinheiro = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }), reais = (n: number) => dinheiro.format(n);
const tom = { Pago: "success", Aguardando: "warning", Atrasado: "danger" } as const;
const id = (p: Pedido) => p.id;

const colunas: Column<Pedido>[] = [
  { key: "id", header: "Pedido", width: 92 },
  { key: "cliente", header: "Cliente", width: "minmax(170px, 1fr)" },
  { key: "situacao", header: "Situação", width: 130, cell: p => <Badge tone={tom[p.situacao]}>{p.situacao}</Badge> },
  { key: "quando", header: "Data", width: 84 },
  { key: "total", header: "Total", width: 116, align: "end", cell: p => reais(p.total) },
];

/** O sistema de verdade chamaria a API aqui, e passaria o `signal` ao fetch. */
const caiu = new Set(["1046"]);
const buscar = (qual: string, signal: AbortSignal) => new Promise<Detalhe>((certo, errado) => {
  const i = Number(qual) - 1042, espera = setTimeout(() => {
    if (qual === "1049") errado(Object.assign(new Error("Sem acesso"), { status: 403 }));
    else if (caiu.delete(qual)) errado(new Error("Sem resposta"));
    else certo(detalheDe(i));
  }, 250 + (i % 4) * 150);
  signal.addEventListener("abort", () => clearTimeout(espera));
});

function Resumo({ d }: { d: Detalhe }) {
  const linha = { display: "flex", justifyContent: "space-between", gap: 16 } as const, apagado = { color: "var(--g-muted)" }, numero = { flex: "none", fontVariantNumeric: "tabular-nums" } as const;
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div style={{ display: "grid", gap: 8 }}>
        {d.itens.map(([nome, n, preco]) => <div key={nome} style={linha}><span>{nome} <span style={apagado}>× {n}</span></span><span style={numero}>{reais(n * preco)}</span></div>)}
        <div style={{ ...linha, ...apagado }}><span>Frete</span><span style={numero}>{reais(d.frete)}</span></div>
      </div>
      <dl style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "6px 16px", margin: 0, paddingTop: 14, borderTop: "1px solid var(--g-border)" }}>
        {[["Entrega", d.entrega], ["Prazo", d.prazo], ["Pagamento", d.pagamento], ["Recado", d.nota]].map(([nome, valor]) => valor ? <div key={nome} style={{ display: "contents" }}><dt style={apagado}>{nome}</dt><dd style={{ margin: 0 }}>{valor}</dd></div> : null)}
      </dl>
    </div>
  );
}

export default function Exemplo() {
  const caixa = useRef<HTMLDivElement>(null);
  const [vista, setVista] = useState<string | null>(null), [aberto, setAberto] = useState<string | null>(null), mostrado = useDrawerItem(aberto);
  // Sempre a mesma função: trocar de pedido não redesenha as linhas da tabela.
  const acoes = useCallback((p: Pedido) => <Button iconOnly size="sm" variant="ghost" aria-label={`Espiar o pedido ${p.id}`} onClick={() => setVista(v => (v === p.id ? null : p.id))}><Eye size={16} aria-hidden="true" /></Button>, []);
  return (
    <div style={{ width: "100%" }}>
      <div ref={caixa}>
        <DataTable
          label="Pedidos" columns={colunas} rows={pedidos} getRowId={id} height={440} actionsWidth={60}
          rowActions={acoes}
        />
      </div>
      <p style={{ margin: "12px 0 0", color: "var(--g-muted)", fontSize: 13 }}>Clique numa linha e tecle Espaço. As setas trocam de pedido, e Enter abre. No toque, segure a linha.</p>
      <Peek container={caixa} title={i => `Pedido ${i}`} getItem={buscar} itemId={vista} onItemIdChange={setVista} onOpen={setAberto}>
        {d => <Resumo d={d} />}
      </Peek>
      <Dialog open={aberto !== null} onOpenChange={abre => { if (!abre) setAberto(null); }} title={`Pedido ${mostrado}`} description={pedidos.find(p => p.id === mostrado)?.cliente}>
        {mostrado ? <Resumo d={detalheDe(Number(mostrado) - 1042)} /> : null}
      </Dialog>
    </div>
  );
}

import { Badge, Button, DataTable, EmptyState, SearchField, SegmentedControl, SelectionBar, SplitView, UsageMeter, formatMoney, toast, type BadgeTone, type Column, type SelectionBarAction } from "pingaui";
import { Check, Undo2 } from "lucide-react";
import { useLayoutEffect, useMemo, useRef, useState } from "react";

// Empresas, pessoas e valores inventados.
type Situacao = "aguardando" | "aprovado" | "devolvido";
interface Pedido { id: string; fornecedor: string; area: string; vence: string; quem: string; motivo: string; itens: [nome: string, quantos: number, preco: number][]; situacao: Situacao }

const pedido = (id: string, fornecedor: string, area: string, vence: string, quem: string, motivo: string, itens: Pedido["itens"], situacao: Situacao = "aguardando"): Pedido => ({ id, fornecedor, area, vence, quem, motivo, itens, situacao });
const iniciais = [
  pedido("4127", "Ferragens Aroeira", "Manutenção", "2026-12-28", "Joana Prates", "A esteira 2 parou na segunda, e o estoque de rolamentos acabou.", [["Rolamento 6205", 24, 38.9], ["Correia dentada 8M", 4, 412], ["Graxa de lítio, 1 kg", 6, 57.5]]),
  pedido("4131", "Gráfica Três Pontes", "Marketing", "2026-12-29", "Caio Bastos", "Material da feira de janeiro. A gráfica fecha dia 30.", [["Catálogo 32 páginas", 1500, 6.8], ["Banner 2 × 1 m", 6, 189]]),
  pedido("4119", "Nuvem do Vale", "Tecnologia", "2026-12-30", "Rita Falcão", "Renovação anual. O contrato atual acaba em 31/12.", [["Servidor de aplicação, 12 meses", 2, 7140], ["Cópia de segurança, 1 TB", 12, 96]]),
  pedido("4133", "Café Serrano", "Escritório", "2027-01-04", "Davi Moura", "Reposição do mês para os dois andares.", [["Café torrado, 1 kg", 18, 52.4], ["Filtro 103, caixa", 10, 8.9]]),
  pedido("4128", "Transportes Boa Vista", "Logística", "2027-01-05", "Helena Cruz", "Frete extra para as entregas atrasadas pela chuva.", [["Frete Recife a Natal", 3, 2180], ["Ajudante, diária", 6, 160]]),
  pedido("4122", "Ótica Lume", "Segurança", "2027-01-06", "Joana Prates", "Troca anual dos óculos de proteção da oficina.", [["Óculos com grau", 14, 236], ["Óculos sem grau", 30, 41.5]]),
  pedido("4135", "Papelaria Central", "Escritório", "2027-01-07", "Davi Moura", "Volta às aulas dos cursos internos.", [["Caderno pautado", 80, 11.2], ["Caneta azul, caixa", 12, 34]]),
  pedido("4117", "Oficina Cobre & Cia", "Manutenção", "2027-01-08", "Bruno Sales", "Revisão das duas empilhadeiras antes do inventário.", [["Revisão de 500 horas", 2, 1890], ["Pneu maciço", 4, 720]]),
  pedido("4136", "Uniformes Sertão", "Pessoas", "2027-01-11", "Lívia Torres", "Contratações de janeiro.", [["Camisa polo", 45, 48.6], ["Calça de brim", 45, 72]]),
  pedido("4124", "Clínica Vida Plena", "Pessoas", "2027-01-12", "Lívia Torres", "Exames admissionais das contratações de janeiro.", [["Exame admissional", 22, 135]]),
  pedido("4110", "Livraria Atlântica", "Pessoas", "2026-12-22", "Lívia Torres", "Biblioteca do programa de formação.", [["Livro técnico", 26, 89.9]], "aprovado"),
  pedido("4108", "Elétrica Farol", "Manutenção", "2026-12-21", "Bruno Sales", "Troca do quadro do galpão B.", [["Disjuntor 63 A", 12, 118], ["Cabo 16 mm², metro", 90, 21.3]], "aprovado"),
  pedido("4105", "Móveis Pau-Ferro", "Escritório", "2026-12-20", "Caio Bastos", "Sala de reunião nova.", [["Mesa de 8 lugares", 1, 4650], ["Cadeira giratória", 8, 890]], "devolvido"),
];
/** Em milhares de reais: quanto a área já gastou no mês e quanto pode gastar. */
const orcamentos: Record<string, [gasto: number, limite: number]> = { Manutenção: [21.4, 30], Marketing: [18.2, 25], Tecnologia: [31.5, 60], Escritório: [6.1, 9], Logística: [14.8, 20], Segurança: [3.2, 12], Pessoas: [9.6, 16] };
const situacoes: Record<Situacao, { nome: string; tom: BadgeTone }> = { aguardando: { nome: "Aguardando", tom: "warning" }, aprovado: { nome: "Aprovado", tom: "success" }, devolvido: { nome: "Devolvido", tom: "danger" } };
const total = (p: Pedido) => p.itens.reduce((soma, [, quantos, preco]) => soma + quantos * preco, 0);
const milhar = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
const dia = (data: string) => data.split("-").reverse().slice(0, 2).join("/");
const chave = (p: Pedido) => p.id;
const semAcento = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

function Detalhe({ pedido: p, gasto }: { pedido: Pedido; gasto: number }) {
  const limite = orcamentos[p.area]![1];
  return (
    <div className="pedido">
      <div><strong className="pedido-valor">{formatMoney(total(p))}</strong><p>Pedido {p.id}, vence em {dia(p.vence)}</p></div>
      <p>{p.motivo} <span>{p.quem}, {p.area}.</span></p>
      <table>
        <thead><tr><th scope="col">Item</th><th scope="col">Qtd.</th><th scope="col">Total</th></tr></thead>
        <tbody>{p.itens.map(([nome, quantos, preco]) => <tr key={nome}><td>{nome}</td><td>{quantos}</td><td>{formatMoney(quantos * preco)}</td></tr>)}</tbody>
      </table>
      <UsageMeter label={`Orçamento de ${p.area}`} unit="mil" limit={limite} overLabel="Excede" segments={[{ id: "gasto", label: "Já gasto", value: gasto }, { id: "pedido", label: p.situacao === "aprovado" ? "Pedido aprovado" : "Pedido", value: total(p) / 1000 }]} />
    </div>
  );
}

/** Uma tela inteira, com estado de verdade: filtrar, abrir, decidir uma a uma ou em lote, desfazer. */
export default function TelaViva({ altura = 604 }: { altura?: number }) {
  const [pedidos, setPedidos] = useState(iniciais), [filtro, setFiltro] = useState<string>("aguardando"), [busca, setBusca] = useState("");
  const [ids, setIds] = useState<string[]>([]), [largura, setLargura] = useState(() => innerWidth - (innerWidth > 860 ? 328 : 32)), [aberto, setAberto] = useState<string | null>(largura < 960 ? null : "4127");
  const raiz = useRef<HTMLDivElement>(null), lista = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const medir = () => setLargura(raiz.current!.clientWidth);
    medir();
    // Sem espaço para a coluna, o pedido aberto cobriria a lista logo na chegada.
    if (raiz.current!.clientWidth < 960) setAberto(null);
    const vigia = new ResizeObserver(medir);
    vigia.observe(raiz.current!);
    return () => vigia.disconnect();
  }, []);
  // Sem lugar para todas, a Área sai (ela está no pedido aberto e na busca), e o Orçamento fica à vista.
  const estreita = largura < 600, semArea = largura - (largura >= 960 && aberto ? 344 : 0) < 760;

  const conta = (s: Situacao) => pedidos.filter(p => p.situacao === s).length;
  /** O gasto do mês cresce com o que se aprova aqui; os três últimos já estavam na conta. */
  const gastos = useMemo(() => Object.fromEntries(Object.entries(orcamentos).map(([area, [gasto]]) => [area, gasto + pedidos.slice(0, 10).filter(p => p.area === area && p.situacao === "aprovado").reduce((s, p) => s + total(p) / 1000, 0)])), [pedidos]);
  const visiveis = useMemo(() => pedidos.filter(p => (filtro === "todos" || p.situacao === filtro) && semAcento(`${p.id} ${p.fornecedor} ${p.area}`).includes(semAcento(busca.trim()))), [pedidos, filtro, busca]);
  const atual = pedidos.find(p => p.id === aberto) ?? null;
  const marcar = (quais: string[], situacao: Situacao) => setPedidos(l => l.map(p => (quais.includes(p.id) ? { ...p, situacao } : p)));
  const voltar = (antes: Pedido[]) => setPedidos(l => l.map(p => antes.find(a => a.id === p.id) ?? p));

  /** Decididos um a um, do mais antigo ao mais novo. Quem já foi reaberto por outro caminho sai da conta. */
  const [decididos, setDecididos] = useState<string[]>([]), [fala, setFala] = useState(""), foco = useRef<HTMLButtonElement>(null), trocou = useRef(-Infinity);
  const ultima = pedidos.find(p => p.id === decididos.findLast(id => pedidos.some(v => v.id === id && v.situacao !== "aguardando")));
  const desfazer = (p: Pedido) => { marcar([p.id], "aguardando"); setDecididos(l => l.filter(id => id !== p.id)); setAberto(p.id); setFala(`Pedido ${p.id} voltou a aguardar.`); };
  const decidir = (p: Pedido, situacao: Situacao) => {
    // O próximo abre com o botão no mesmo lugar: o segundo clique de um duplo decidiria um pedido que ninguém leu.
    if (performance.now() - trocou.current < 500) return;
    const i = visiveis.indexOf(p), proximo = visiveis.slice(i + 1).concat(visiveis.slice(0, Math.max(i, 0))).find(v => v.situacao === "aguardando" && v.id !== p.id);
    marcar([p.id], situacao);
    setIds(l => l.filter(v => v !== p.id));
    // Com espaço, o próximo abre, e o Desfazer fica no pé dele: um aviso no canto cobriria o Aprovar.
    if (!estreita && proximo) {
      trocou.current = performance.now();
      setDecididos(l => [...l.filter(id => id !== p.id), p.id]);
      setAberto(proximo.id);
      setFala(`Pedido ${p.id} ${situacoes[situacao].nome.toLowerCase()}. Aberto agora: ${proximo.fornecedor}.`);
      return;
    }
    setDecididos([]);
    setAberto(null);
    toast({ title: `Pedido ${p.id} ${situacoes[situacao].nome.toLowerCase()}`, description: p.fornecedor, tone: situacao === "aprovado" ? "success" : "info", durationMs: 8000, action: { label: "Desfazer", onAction: () => desfazer(p) } });
  };

  const colunas = useMemo<Column<Pedido>[]>(() => {
    const fornecedor: Column<Pedido> = { key: "fornecedor", header: "Fornecedor", width: estreita ? "minmax(112px, 1fr)" : "minmax(180px, 1fr)", cell: p => <button type="button" className="elo" aria-current={p.id === aberto || undefined} onClick={() => setAberto(p.id)}>{p.fornecedor}</button> };
    const valor: Column<Pedido> = { key: "valor", header: "Valor", width: estreita ? 120 : 128, align: "end", value: total, cell: p => formatMoney(total(p)) };
    if (estreita) return [fornecedor, valor];
    const sobra = (p: Pedido) => orcamentos[p.area]![1] - gastos[p.area]! - total(p) / 1000;
    return [
      { key: "id", header: "Pedido", width: 88 }, fornecedor, ...(semArea ? [] : [{ key: "area", header: "Área", width: 116 } as Column<Pedido>]),
      { key: "vence", header: "Vence", width: 84, cell: p => dia(p.vence) }, valor,
      filtro === "aguardando"
        ? { key: "orcamento", header: "Orçamento", width: 124, value: p => sobra(p), cell: p => (sobra(p) < 0 ? <Badge size="sm" tone="danger" dot>{`Passa ${milhar(-sobra(p))} mil`}</Badge> : <span className="cabe">Cabe</span>) }
        : { key: "situacao", header: "Situação", width: 124, cell: p => <Badge size="sm" tone={situacoes[p.situacao].tom} dot>{situacoes[p.situacao].nome}</Badge> },
    ];
  }, [estreita, semArea, aberto, filtro, gastos]);

  const escolhidos = pedidos.filter(p => ids.includes(p.id)), pendentes = escolhidos.filter(p => p.situacao === "aguardando").map(chave);
  const emLote = (situacao: Situacao) => ({ ids: quais = [] }: { ids?: string[] }) => {
    const antes = pedidos.filter(p => quais.includes(p.id));
    marcar(quais, situacao);
    setIds([]);
    return { undo: () => voltar(antes) };
  };
  const acoes: SelectionBarAction[] = [
    { id: "aprovar", label: "Aprovar", icon: <Check />, done: ["aprovado", "aprovados"], affects: pendentes, reason: n => (n === 1 ? "já foi decidido" : "já foram decididos"), onAction: emLote("aprovado") },
    { id: "devolver", label: "Devolver", icon: <Undo2 />, done: ["devolvido", "devolvidos"], affects: pendentes, reason: n => (n === 1 ? "já foi decidido" : "já foram decididos"), onAction: emLote("devolvido") },
  ];
  const cabeca = largura < 680 ? 113 : 65;

  return (
    <div ref={raiz} className="tela-viva" style={{ height: altura }}>
      <SplitView
        style={{ height: altura - 2 }} labels={{ list: "Pedidos de compra" }} defaultWidth={344}
        open={atual !== null} onOpenChange={() => setAberto(null)} inspectorLabel={atual?.fornecedor ?? ""}
        inspector={atual && <Detalhe key={atual.id} pedido={atual} gasto={gastos[atual.area]! - (atual.situacao === "aprovado" ? total(atual) / 1000 : 0)} />}
        placeholder={<EmptyState title="Nenhum pedido aberto" description="Escolha um fornecedor na lista." />}
        footer={atual && (atual.situacao === "aguardando"
          ? <>{ultima ? <Button className="desfazer" variant="ghost" aria-label={`Desfazer ${ultima.id}`} title={`${ultima.fornecedor}: ${situacoes[ultima.situacao].nome.toLowerCase()}`} onClick={() => { desfazer(ultima); foco.current?.focus(); }}>Desfazer</Button> : null}<Button ref={foco} onClick={() => decidir(atual, "aprovado")}>Aprovar</Button><Button variant="secondary" onClick={() => decidir(atual, "devolvido")}>Devolver</Button></>
          : <><Badge tone={situacoes[atual.situacao].tom} dot>{situacoes[atual.situacao].nome}</Badge><Button variant="secondary" onClick={() => marcar([atual.id], "aguardando")}>Reabrir</Button></>)}
      >
        <div ref={lista} className="tela-viva-lista">
          <div className="tela-viva-topo">
            <h2>Pedidos de compra</h2>
            <SegmentedControl label="Situação dos pedidos" value={filtro} onValueChange={setFiltro} options={[{ value: "aguardando", label: `Aguardando ${conta("aguardando")}` }, { value: "aprovado", label: "Aprovados" }, { value: "todos", label: "Todos" }]} />
            <SearchField label="Buscar pedido" value={busca} onValueChange={setBusca} placeholder="Buscar pedido" />
          </div>
          <DataTable label="Pedidos de compra" columns={colunas} rows={visiveis} getRowId={chave} height={altura - 2 - cabeca} selectable selectedIds={ids} onSelectedIdsChange={setIds}
            emptyMessage={busca ? <>Nada com “{busca}”. <Button size="sm" variant="secondary" onClick={() => setBusca("")}>Limpar busca</Button></> : "Tudo decidido por aqui"} />
          <SelectionBar container={lista} count={ids.length} noun={["pedido", "pedidos"]} items={escolhidos.map(p => ({ id: p.id, label: p.fornecedor, detail: formatMoney(total(p)) }))} onRemoveItem={id => setIds(l => l.filter(v => v !== id))} onClear={() => setIds([])} actions={acoes} />
        </div>
      </SplitView>
      <p role="status" className="so-leitor">{fala}</p>
    </div>
  );
}

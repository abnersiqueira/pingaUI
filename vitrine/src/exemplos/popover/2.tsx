// Filtro com vários campos
import { Button, Checkbox, DataTable, DropdownMenu, MoneyField, Popover, PopoverContent, PopoverTrigger, Select, type Column } from "pingaui";
import { SlidersHorizontal } from "lucide-react";
import { useState } from "react";

interface Conversa { id: string; cliente: string; setor: string; valor: number; respondida: boolean }
const conversas: Conversa[] = [
  { id: "1", cliente: "Ana Souza", setor: "suporte", valor: 1280, respondida: false }, { id: "2", cliente: "Bruno Lima", setor: "vendas", valor: 4900, respondida: true },
  { id: "3", cliente: "Carla Dias", setor: "vendas", valor: 760, respondida: false }, { id: "4", cliente: "Davi Rocha", setor: "suporte", valor: 320, respondida: true },
  { id: "5", cliente: "Érica Nunes", setor: "vendas", valor: 2150, respondida: false },
];
const setores = [{ value: "todos", label: "Todos" }, { value: "suporte", label: "Suporte" }, { value: "vendas", label: "Vendas" }];
const colunas: Column<Conversa>[] = [
  { key: "cliente", header: "Cliente", width: "8rem" },
  { key: "valor", header: "Valor", align: "end", width: "7rem", cell: c => c.valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) },
];
const id = (c: Conversa) => c.id, vazio = { setor: "todos", minimo: null as number | null, semResposta: false };

export default function Exemplo() {
  const [aberto, setAberto] = useState(false);
  const [filtro, setFiltro] = useState(vazio);
  // O rascunho só vale ao aplicar: fechar sem aplicar não muda a lista.
  const [rascunho, setRascunho] = useState(vazio);
  const mudar = (parte: Partial<typeof vazio>) => setRascunho(r => ({ ...r, ...parte }));
  const aplicar = (novo: typeof vazio) => { setRascunho(novo); setFiltro(novo); setAberto(false); };
  const ativos = [filtro.setor !== "todos", filtro.minimo, filtro.semResposta].filter(Boolean).length;
  const linhas = conversas.filter(c => (filtro.setor === "todos" || c.setor === filtro.setor) && c.valor >= (filtro.minimo ?? 0) && !(filtro.semResposta && c.respondida));
  return (
    <div style={{ display: "grid", gap: 12, width: "100%", maxWidth: 560 }}>
      <Popover open={aberto} onOpenChange={abre => { setAberto(abre); if (abre) setRascunho(filtro); }}>
        <PopoverTrigger asChild><Button variant="secondary" style={{ justifySelf: "start" }}><SlidersHorizontal size={16} strokeWidth={1.75} aria-hidden="true" /> Filtrar conversas{ativos ? ` (${ativos})` : ""}</Button></PopoverTrigger>
        <PopoverContent aria-label="Filtrar conversas">
          <form style={{ display: "grid", gap: 14, width: 280, maxWidth: "100%" }} onSubmit={e => { e.preventDefault(); aplicar(rascunho); }}>
            <Select label="Setor" options={setores} value={rascunho.setor} onValueChange={setor => mudar({ setor })} />
            <MoneyField label="Valor a partir de" value={rascunho.minimo} onValueChange={minimo => mudar({ minimo })} />
            <Checkbox label="Só sem resposta" checked={rascunho.semResposta} onCheckedChange={v => mudar({ semResposta: v === true })} />
            <DropdownMenu label="Mais filtros" items={[{ label: "Com anexo" }, { label: "Com etiqueta" }]} />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <Button type="button" size="sm" variant="ghost" onClick={() => aplicar(vazio)}>Limpar</Button>
              <Button type="submit" size="sm">Aplicar</Button>
            </div>
          </form>
        </PopoverContent>
      </Popover>
      <DataTable label="Conversas" columns={colunas} rows={linhas} getRowId={id} height={264} emptyMessage="Nenhuma conversa com esses filtros" />
    </div>
  );
}

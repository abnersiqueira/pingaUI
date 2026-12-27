// Lista com busca, cadastro e exclusão. Troque `Api` pela sua.
import { ActionButton, Button, DataTable, Dialog, DialogClose, EmptyState, Field, MoneyField, SearchField, formatMoney, toast, type Column } from "pingaui";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

interface Contrato { id: string; cliente: string; valor: number }
interface Api { listar(): Promise<Contrato[]>; criar(dados: Omit<Contrato, "id">): Promise<void>; excluir(id: string): Promise<void> }

const colunas: Column<Contrato>[] = [
  { key: "cliente", header: "Cliente" },
  { key: "valor", header: "Valor", align: "end", width: 160, cell: c => formatMoney(c.valor) },
];
const idDe = (c: Contrato) => c.id; // fora também

export function Contratos({ api }: { api: Api }) {
  const [contratos, setContratos] = useState<Contrato[]>();
  const [lendo, setLendo] = useState(true);
  const [erro, setErro] = useState<unknown>();
  const [busca, setBusca] = useState("");
  const [novo, setNovo] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const [alvo, setAlvo] = useState<Contrato>(); // não limpe ao fechar: o título ainda aparece
  const form = useRef<HTMLFormElement>(null);

  const carregar = useCallback(async () => {
    setLendo(true);
    setErro(undefined);
    try { setContratos(await api.listar()); } catch (e) { setErro(e); } finally { setLendo(false); }
  }, [api]);
  useEffect(() => { void carregar(); }, [carregar]);

  const linhas = useMemo(() => contratos?.filter(c => c.cliente.toLowerCase().includes(busca.toLowerCase())), [contratos, busca]);
  const acoes = useCallback((c: Contrato) => (
    <Button size="sm" variant="ghost" aria-label={`Excluir ${c.cliente}`} onClick={() => { setAlvo(c); setExcluindo(true); }}>Excluir</Button>
  ), []);

  // Se lançar, o botão oferece tentar de novo.
  const criar = async () => {
    const dados = new FormData(form.current!);
    await api.criar({ cliente: String(dados.get("cliente")), valor: Number(dados.get("valor")) });
    setNovo(false);
    toast({ title: "Contrato criado", tone: "success" });
    void carregar();
  };
  const excluir = async () => {
    await api.excluir(alvo!.id);
    setExcluindo(false);
    toast({ title: "Contrato excluído" });
    void carregar();
  };

  return (
    <main style={{ display: "grid", gap: "var(--g-space-4)" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h1 style={{ fontSize: "var(--g-fs-2xl)" }}>Contratos</h1>
        <Button onClick={() => setNovo(true)}>Novo contrato</Button>
      </header>
      <SearchField label="Buscar cliente" value={busca} onValueChange={setBusca} />
      <DataTable
        label="Contratos" columns={colunas} rows={linhas} getRowId={idDe} rowActions={acoes}
        loading={lendo} error={erro} onRetry={carregar}
        emptyMessage={busca
          ? <EmptyState title="Nada encontrado" description="Mude a busca." action={<Button variant="secondary" onClick={() => setBusca("")}>Limpar busca</Button>} />
          : <EmptyState title="Nenhum contrato" description="Crie o primeiro." />}
      />
      <Dialog open={novo} onOpenChange={setNovo} title="Novo contrato">
        <form ref={form} style={{ display: "grid", gap: "var(--g-space-4)" }}>
          <Field label="Cliente" name="cliente" required />
          <MoneyField label="Valor" name="valor" required />
          <ActionButton type="submit" reserveWidth pendingLabel="Criando…" onAction={criar}>Criar contrato</ActionButton>
          <DialogClose asChild><Button variant="ghost">Cancelar</Button></DialogClose>
        </form>
      </Dialog>
      <Dialog open={excluindo} onOpenChange={setExcluindo} title={`Excluir o contrato de ${alvo?.cliente}?`} description="Não dá para desfazer.">
        <ActionButton variant="danger" icon={null} reserveWidth pendingLabel="Excluindo…" onAction={excluir}>Excluir</ActionButton>
        <DialogClose asChild><Button variant="ghost" autoFocus>Cancelar</Button></DialogClose>
      </Dialog>
    </main>
  );
}

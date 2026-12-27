// Página só de teste: SplitView do tamanho da janela, com 1.000 linhas cujo texto quebra, ou uma DataTable.
import { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Button, DataTable, Dialog, SplitView, type SplitViewControls } from "../../dist/index.js";

const q = new URLSearchParams(location.search), lab = window as unknown as { montagens: number; avisos: number[] };
lab.montagens = 0;
lab.avisos = [];
const nomes = ["Mercado Aroeira", "Padaria Três Irmãos", "Oficina Boa Vista", "Papelaria Central"];
const linhas = Array.from({ length: Number(q.get("linhas") ?? 1000) }, (_, i) => ({ id: String(i), cliente: nomes[i % 4]!, texto: "Entregar pela rua de trás, das 8h às 11h, e avisar a portaria antes de subir com as caixas. ".repeat(1 + (i % 3)), valor: 180 + ((i * 7919) % 9400) }));
type Linha = (typeof linhas)[number];
const chave = (l: Linha) => l.id;

function Ficha({ id, mudou }: { id: string; mudou: () => void }) {
  const [janela, setJanela] = useState(false);
  useEffect(() => { lab.montagens++; }, []);
  return (
    <div style={{ display: "grid", gap: 16 }}>
      {Array.from({ length: 14 }, (_, i) => <label key={i} style={{ display: "grid", gap: 4 }}>Campo {i + 1}<input name={`c${i + 1}`} defaultValue={`${id}-${i}`} onInput={mudou} style={{ height: 36, minWidth: 0 }} /></label>)}
      <button onClick={() => setJanela(true)}>Abrir janela</button>
      <Dialog open={janela} onOpenChange={setJanela} title="Nota">Texto da nota.</Dialog>
    </div>
  );
}

function Tela() {
  const [id, setId] = useState<string | null>(q.get("aberto")), [sujo, setSujo] = useState(false), controles = useRef<SplitViewControls>(null);
  const abrir = useMemo(() => async (novo: string) => { if (await controles.current!.confirmLeave()) { setId(novo); setSujo(false); } }, []);
  const colunas = useMemo(() => [{ key: "id", header: "Pedido", width: 120, cell: (l: Linha) => <button onClick={() => void abrir(l.id)}>Abrir {l.id}</button> }, { key: "cliente", header: "Cliente" }, { key: "texto", header: "Observação" }, { key: "valor", header: "Valor", width: 120 }], [abrir]);
  const tabela = useMemo(() => q.has("virtual") ? <DataTable label="Pedidos" columns={colunas} rows={linhas} getRowId={chave} height={innerHeight} /> : (
    <table style={{ width: "100%", borderCollapse: "collapse", font: "14px/20px var(--g-font)" }}><tbody>
      {linhas.map(l => <tr key={l.id} style={{ borderTop: "1px solid var(--g-border)" }}><td style={{ padding: 8 }}><button onClick={() => void abrir(l.id)}>Abrir {l.id}</button></td><td>{l.cliente}</td><td>{l.texto}</td><td style={{ textAlign: "right", padding: 8 }}>{l.valor}</td></tr>)}
    </tbody></table>
  ), [abrir, colunas]);
  return (
    <SplitView style={{ height: "100vh" }} appearance="none" controls={controles} open={id !== null} onOpenChange={() => { setId(null); setSujo(false); }} unsaved={sujo} onWidthChange={w => lab.avisos.push(w)}
      inspectorLabel={`Pedido ${id}`} inspector={id && <Ficha key={id} id={id} mudou={() => setSujo(q.has("pergunta"))} />} footer={<Button size="sm">Salvar</Button>}>
      {tabela}
    </SplitView>
  );
}
createRoot(document.getElementById("palco")!).render(<><Tela /><button style={{ position: "fixed", left: 0, bottom: 0 }}>depois</button></>);

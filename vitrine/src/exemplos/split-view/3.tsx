// Nada escolhido, carregando, erro e não salvo
import { Alert, Button, EmptyState, Input, Item, ItemGroup, Skeleton, SplitView, Textarea } from "pingaui";
import { useState, type ReactNode } from "react";

const chamados = [["#318", "Impressora do caixa 2"], ["#317", "Sem acesso ao relatório"], ["#315", "Trocar o ramal da recepção"], ["#312", "Etiqueta sai cortada"]] as const;

function Caso({ aberto, unsaved, children }: { aberto: string | null; unsaved?: boolean; children: ReactNode }) {
  const [id, setId] = useState(aberto);
  return (
    <SplitView
      style={{ height: 296 }} breakpoints={{ column: 420, drawer: 340 }} defaultWidth={232} minWidth={200} maxWidth={280} unsaved={unsaved}
      labels={{ list: "Chamados" }} open={id !== null} onOpenChange={() => setId(null)} inspectorLabel={`Chamado ${id}`} inspector={children}
      placeholder={<div style={{ display: "grid", height: "100%", alignItems: "center" }}><EmptyState title="Nenhum chamado aberto" description="Escolha um na lista para ver e responder aqui." /></div>}
    >
      <ItemGroup label="Chamados" style={{ padding: 6 }}>
        {chamados.map(([n, texto]) => <Item key={n} size="sm" title={n} description={texto} selected={n === id} onSelect={() => setId(n)} />)}
      </ItemGroup>
    </SplitView>
  );
}

export default function Exemplo() {
  const [texto, setTexto] = useState("Trocar por um ramal com gravação, a partir de segunda.");
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 420px), 1fr))", gap: 16, width: "100%" }}>
      <Caso aberto={null}>Escolhido.</Caso>
      <Caso aberto="#318"><Skeleton lines={5} label="Carregando o chamado…" /></Caso>
      <Caso aberto="#317">
        <div style={{ display: "grid", gap: 12, justifyItems: "start" }}>
          <Alert tone="danger" title="Não foi possível abrir o chamado">Verifique a conexão.</Alert>
          <Button size="sm" variant="secondary">Tentar de novo</Button>
        </div>
      </Caso>
      <Caso aberto="#315" unsaved>
        <div style={{ display: "grid", gap: 12 }}>
          <Input label="Setor" defaultValue="Recepção" />
          <Textarea label="Resposta" rows={3} value={texto} onChange={e => setTexto(e.target.value)} />
        </div>
      </Caso>
    </div>
  );
}

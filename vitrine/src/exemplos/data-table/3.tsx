// Carregando, vazia e com erro
import { Button, DataTable, type Column } from "pingaui";
import { useState } from "react";

interface Conversa { id: string; contato: string; canal: string }

const conversas: Conversa[] = [
  { id: "1", contato: "Ana", canal: "WhatsApp" },
  { id: "2", contato: "Bruno", canal: "Instagram" },
  { id: "3", contato: "Érica", canal: "E-mail" },
];
const colunas: Column<Conversa>[] = [
  { key: "contato", header: "Contato" },
  { key: "canal", header: "Canal" },
];
const id = (c: Conversa) => c.id;

const estados = {
  Pronta: { rows: conversas },
  Carregando: { rows: undefined, loading: true },
  Vazia: { rows: [] },
  Erro: { rows: undefined, error: true },
  "Falha ao atualizar": { rows: conversas, error: true },
};

export default function Exemplo() {
  const [estado, setEstado] = useState<keyof typeof estados>("Pronta");
  return (
    <>
      {(Object.keys(estados) as (keyof typeof estados)[]).map(nome => (
        <Button key={nome} size="sm" variant={nome === estado ? "secondary" : "ghost"} aria-pressed={nome === estado} onClick={() => setEstado(nome)}>
          {nome}
        </Button>
      ))}
      <DataTable
        label="Conversas" columns={colunas} getRowId={id} height={220}
        emptyMessage="Nenhuma conversa na fila"
        onRetry={() => setEstado("Pronta")}
        {...estados[estado]}
      />
    </>
  );
}

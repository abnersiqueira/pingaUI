// Calculadora de desconto: fixe e continue olhando a tabela
import { Button, DataTable, MoneyField, NumberField, Popover, PopoverContent, PopoverTrigger, type Column } from "pingaui";
import { Calculator } from "lucide-react";
import { useCallback, useRef, useState } from "react";

interface Pedido { id: string; cliente: string; valor: number; margem: number }
const nomes = ["Ana Souza", "Bruno Lima", "Carla Dias", "Davi Rocha", "Érica Nunes", "Fábio Reis", "Gisele Prado", "Heitor Melo"];
const pedidos: Pedido[] = Array.from({ length: 40 }, (_, i) => ({ id: String(1042 + i), cliente: nomes[i % 8]!, valor: 480 + ((i * 737) % 4200), margem: 12 + ((i * 7) % 28) }));
const reais = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const colunas: Column<Pedido>[] = [
  { key: "cliente", header: "Cliente", width: "7.5rem" },
  { key: "valor", header: "Valor", align: "end", width: "7.5rem", cell: p => reais(p.valor) },
  { key: "margem", header: "Margem", align: "end", width: "6rem", cell: p => `${p.margem}%` },
];
const id = (p: Pedido) => p.id;

export default function Exemplo() {
  const area = useRef<HTMLDivElement>(null);
  const [valor, setValor] = useState<number | null>(1280);
  const [desconto, setDesconto] = useState(10);
  const usar = useCallback((p: Pedido) => <Button size="sm" variant="ghost" aria-label={`Usar o valor de ${p.cliente}, pedido ${p.id}`} onClick={() => setValor(p.valor)}>Usar</Button>, []);
  const total = (valor ?? 0) * (1 - desconto / 100);
  return (
    <div ref={area} style={{ display: "grid", gap: 12, width: "100%", minHeight: 460, alignContent: "start" }}>
      <Popover>
        <PopoverTrigger asChild><Button variant="secondary" style={{ justifySelf: "start" }}><Calculator size={16} strokeWidth={1.75} aria-hidden="true" /> Calcular desconto</Button></PopoverTrigger>
        <PopoverContent pinnable pinContainer={area} heading="Desconto">
          <div style={{ display: "grid", gap: 14 }}>
            <MoneyField label="Valor do pedido" value={valor} onValueChange={setValor} />
            <NumberField label="Desconto" value={desconto} onValueChange={setDesconto} min={0} max={60} suffix="%" />
            <p role="status" style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", justifyContent: "space-between", gap: "0 12px", margin: 0, fontVariantNumeric: "tabular-nums" }}>
              <strong style={{ fontSize: 20, fontWeight: 600, letterSpacing: "-0.015em" }}>{reais(total)}</strong>
              <span style={{ color: "var(--g-muted)" }}>{reais((valor ?? 0) - total)} a menos</span>
            </p>
          </div>
        </PopoverContent>
      </Popover>
      <DataTable label="Pedidos" columns={colunas} rows={pedidos} getRowId={id} rowActions={usar} actionsWidth={80} height={400} />
    </div>
  );
}

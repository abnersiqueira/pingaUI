// Lista própria, com gráfico: a prévia abre ao lado
import { LineChart, Peek } from "pingaui";
import { useRef, useState } from "react";

const dias = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
const lojas = ["Boa Viagem", "Casa Forte", "Centro histórico", "Derby", "Espinheiro", "Graças", "Madalena", "Pina", "Torre", "Várzea"].map((nome, i) => {
  const vendas = dias.map((_, d) => 38 + ((i * 17 + d * d * 5 + d * 11) % 41) + (d > 3 ? 14 : 0));
  return { id: `loja-${i + 1}`, nome, gerente: ["Ana Souza", "Bruno Lima", "Carla Dias"][i % 3]!, vendas, total: vendas.reduce((a, b) => a + b), ticket: 62 + ((i * 13) % 37), estoque: (i * 7) % 5 };
});
const porId = new Map(lojas.map(l => [l.id, l]));

export default function Exemplo() {
  const lista = useRef<HTMLUListElement>(null), [ativa, setAtiva] = useState(0);
  return (
    <div style={{ width: "100%" }}>
      <ul ref={lista} role="listbox" aria-label="Lojas" style={{ boxSizing: "border-box", width: 320, maxWidth: "100%", margin: 0, padding: 0, listStyle: "none", border: "1px solid var(--g-border)", borderRadius: "var(--g-radius)", background: "var(--g-surface)", overflow: "hidden" }}>
        {lojas.map((l, i) => (
          <li
            key={l.id} data-row-id={l.id} role="option" aria-selected={i === ativa} tabIndex={i === ativa ? 0 : -1} onFocus={() => setAtiva(i)}
            style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, minHeight: 44, padding: "0 14px", borderTop: i ? "1px solid var(--g-border)" : undefined, outlineColor: "var(--g-focus)", outlineOffset: -2, cursor: "default" }}
          >
            <span>{l.nome}</span><span style={{ color: "var(--g-muted)", fontVariantNumeric: "tabular-nums" }}>{l.total}</span>
          </li>
        ))}
      </ul>
      <Peek container={lista} title={id => porId.get(id)?.nome} defaultItemId="loja-3">
        {id => {
          const l = porId.get(id)!;
          return (
            <div style={{ display: "grid", gap: 14 }}>
              <LineChart key={id} label={`Vendas de ${l.nome}`} height={150} series={[{ key: "vendas", label: "Vendas na semana" }]} data={dias.map((d, i) => ({ key: d, label: d, axisLabel: d, values: { vendas: l.vendas[i] } }))} />
              <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 20px" }}>
                <span><strong>{l.total}</strong> vendas</span><span><strong>R$ {l.ticket}</strong> por venda</span><span><strong>{l.estoque}</strong> em falta</span>
              </div>
              <span style={{ color: "var(--g-muted)" }}>Gerente: {l.gerente}</span>
            </div>
          );
        }}
      </Peek>
    </div>
  );
}

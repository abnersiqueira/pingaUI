// Todos os estados
import { StickyBar, type StickyBarProps } from "pingaui";
import { useEffect, useRef } from "react";

const estados: [string, Partial<StickyBarProps>][] = [
  ["Nada por baixo", {}],
  ["Conteúdo por baixo", {}],
  ["Em andamento", { status: { tone: "busy" } }],
  ["Falta salvar", { status: { tone: "warning" } }],
  ["Com problema", { status: { tone: "danger" } }],
  ["Pronto", { status: { tone: "success" } }],
  ["Compacta", { size: "compact" }],
  ["Embaixo", { side: "bottom", status: { tone: "warning", label: "2 linhas com erro" } }],
];

function Caixa({ nome, ...barra }: Partial<StickyBarProps> & { nome: string }) {
  const caixa = useRef<HTMLDivElement>(null);
  useEffect(() => { caixa.current!.scrollTop = nome === "Nada por baixo" ? 0 : 60; }, [nome]);
  return (
    <div ref={caixa} tabIndex={0} role="region" aria-label={nome} style={{ height: 168, overflow: "auto", border: "1px solid var(--g-border)", borderRadius: "var(--g-radius)", background: "var(--g-surface)" }}>
      {barra.side === "bottom" ? null : <StickyBar title={nome} {...barra} />}
      <p style={{ margin: 0, padding: "8px 16px 24px", color: "var(--g-muted)", fontSize: 14, lineHeight: 1.6 }}>A entrega sai da loja às 9h e passa primeiro pelos bairros do centro. Quem mora mais longe recebe à tarde, até as 18h. Se ninguém atender, o entregador liga e combina outro horário no mesmo dia. Pedido com item de geladeira volta para a loja e sai de novo na manhã seguinte, sem custo.</p>
      {barra.side === "bottom" ? <StickyBar title={nome} {...barra} /> : null}
    </div>
  );
}

export default () => <div style={{ width: "100%", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))", gap: 16 }}>{estados.map(([nome, barra]) => <Caixa key={nome} nome={nome} {...barra} />)}</div>;

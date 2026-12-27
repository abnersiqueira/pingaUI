// Outra marca, já fixado, e um por vez no mesmo contêiner
import { Button, PingaTheme, Popover, PopoverClose, PopoverContent, PopoverTrigger, Textarea } from "pingaui";
import { useRef, useState } from "react";

const passos = ["Confirme o nome e o número do pedido.", "Pergunte se a caixa chegou fechada.", "Ofereça troca ou devolução do valor.", "Diga o prazo: até 3 dias úteis."];

export default function Exemplo() {
  const area = useRef<HTMLDivElement>(null);
  const [nota, setNota] = useState("");
  return (
    <PingaTheme accent="#0f8254" shape="square">
      <div ref={area} style={{ display: "grid", gap: 16, alignContent: "start", width: "100%", minHeight: 420, boxSizing: "border-box", padding: 16, border: "1px solid var(--g-border)", borderRadius: "var(--g-radius)", background: "var(--g-surface)", color: "var(--g-text)", font: "400 14px/1.5 var(--g-font)" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          <Popover>
            <PopoverTrigger asChild><Button variant="secondary">Roteiro da ligação</Button></PopoverTrigger>
            <PopoverContent pinnable pinContainer={area} heading="Troca de produto" labels={{ pin: "Manter aberto", pinHint: "Manter aberto na página" }}>
              <ol style={{ display: "grid", gap: 8, margin: 0, paddingLeft: 18, listStyle: "decimal" }}>{passos.map(p => <li key={p}>{p}</li>)}</ol>
            </PopoverContent>
          </Popover>
          <Popover>
            <PopoverTrigger asChild><Button variant="secondary">{nota ? "Ver nota" : "Escrever nota"}</Button></PopoverTrigger>
            <PopoverContent pinnable pinContainer={area} heading="Nota do atendimento" style={{ "--g-popover-pinned-width": "280px" } as React.CSSProperties}>
              <div style={{ display: "grid", gap: 12 }}>
                <Textarea label="O que ficou combinado" value={nota} onChange={e => setNota(e.target.value)} />
                <PopoverClose asChild><Button size="sm" style={{ justifySelf: "end" }}>Guardar</Button></PopoverClose>
              </div>
            </PopoverContent>
          </Popover>
        </div>
        <div style={{ maxWidth: "34ch" }}>
          <strong style={{ fontWeight: 600 }}>Pedido 1042, Ana Souza</strong>
          <p style={{ margin: "4px 0 0", color: "var(--g-muted)" }}>“A caixa chegou aberta e faltou o cabo. Consigo trocar sem voltar à loja? Preciso dele até sexta.”</p>
        </div>
      </div>
    </PingaTheme>
  );
}

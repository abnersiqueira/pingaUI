// Todos os estados
import { Peek } from "pingaui";
import { useRef, type CSSProperties, type ReactNode } from "react";

const nunca = () => new Promise<string>(() => {});
const falha = (status?: number) => () => { throw Object.assign(new Error("Falhou"), { status }); };

function Caso({ nome, item, abre, getItem, children = null }: { nome: string; item: string; abre?: boolean; getItem?: () => string | null | Promise<string>; children?: ReactNode }) {
  const caixa = useRef<HTMLDivElement>(null);
  return (
    // Espaço para duas: perto do pé da janela, a prévia vira para cima e não cobre a do caso anterior.
    <div ref={caixa} style={{ minHeight: 440 }}>
      <div data-row-id="1" tabIndex={0} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "11px 14px", border: "1px solid var(--g-border)", borderRadius: "var(--g-radius-sm)", background: "var(--g-surface)" }}>
        <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{item}</span><span style={{ flex: "none", color: "var(--g-muted)" }}>{nome}</span>
      </div>
      {/* itemId fixo: aqui a prévia não fecha. */}
      <Peek container={caixa} title={() => item} itemId="1" side="bottom" getItem={getItem} onOpen={abre ? () => {} : undefined} style={{ "--g-peek-width": "min(320px, calc(100vw - 48px))" } as CSSProperties}>{() => children}</Peek>
    </div>
  );
}

export default () => (
  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(280px, 100%), 1fr))", gap: "16px 24px", width: "100%" }}>
    <Caso nome="pronto" item="Contrato 88" abre><p style={{ margin: 0 }}>Manutenção mensal de 12 elevadores, com visita às terças. Vence em 14 de março e renova sozinho por mais um ano.</p></Caso>
    <Caso nome="vazio" item="Contrato 89" getItem={() => null} />
    <Caso nome="carregando" item="Contrato 90" abre getItem={nunca} />
    <Caso nome="sem acesso" item="Contrato 91" getItem={falha(403)} />
    <Caso nome="falhou" item="Contrato 92" abre getItem={falha()} />
    <Caso nome="nome longo" item="financeiro.contratos.renovacao-2027@construtorahorizonte.exemplo.com.br" abre><p style={{ margin: 0 }}>O nome quebra, e os botões ficam no lugar.</p></Caso>
  </div>
);

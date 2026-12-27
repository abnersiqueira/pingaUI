// Resposta chegando, com muitas fontes e registros do sistema
import { Button, Citation, Sources, type Source } from "pingaui";
import { useEffect, useState } from "react";

// Dados fictícios.
const fontes: Source[] = [
  { id: "pedido", title: "Pedido 1042", origin: "Pedidos", excerpt: "Saiu do centro de distribuição em 21/12, às 9:40." },
  { id: "rastreio", title: "Rastreio da transportadora", url: "https://rastreio.exemplo.com/1042", excerpt: "Em rota de entrega. Previsão: 26/12." },
  { id: "trocas", title: "Política de trocas", origin: "Base de ajuda", url: "https://ajuda.exemplo.com/trocas", excerpt: "A troca é gratuita em até 30 dias depois da entrega." },
  { id: "conversa", title: "Conversa de 18/12", origin: "WhatsApp", excerpt: "“Se não servir, eu troco, tudo bem?”" },
  { id: "nota", title: "Nota fiscal 8831", origin: "Financeiro", excerpt: "Impressa junto com a etiqueta." },
  { id: "cadastro", title: "Cadastro da cliente", origin: "CRM", excerpt: "Cliente desde 2023." },
  { id: "prazos", title: "Prazos por região", origin: "Logística", excerpt: "Interior: até 5 dias úteis." },
];
const texto = "O pedido saiu do centro de distribuição na segunda-feira[pedido][rastreio] e está em rota de entrega.[rastreio] A troca é gratuita em até 30 dias,[trocas] como já foi combinado com a cliente.[conversa][pedido][cadastro][prazos] A nota vai no mesmo pacote.[nota]".match(/\[\w+\]| ?[^\s[]+/g)!;

export default function Exemplo() {
  const [n, setN] = useState(texto.length), [aberta, setAberta] = useState("");
  useEffect(() => {
    if (n >= texto.length) return;
    const espera = setTimeout(() => setN(n + 1), 90);
    return () => clearTimeout(espera);
  }, [n]);
  return (
    <div style={{ width: "100%", maxWidth: 560, display: "grid", gap: 14, justifyItems: "start" }}>
      <Button size="sm" variant="secondary" disabled={n < texto.length} onClick={() => setN(0)}>Ver chegar</Button>
      <Sources sources={fontes} max={3} list={n >= texto.length} onOpen={fonte => setAberta(fonte.title)} style={{ width: "100%" }}>
        <p style={{ margin: 0, minHeight: "5lh", fontSize: 15, lineHeight: 1.62 }}>
          {texto.slice(0, n).map((parte, i) => { const id = parte.match(/^\[(\w+)\]$/)?.[1]; return id ? <Citation key={i} sourceId={id} /> : <span key={i}>{parte}</span>; })}
        </p>
      </Sources>
      <p role="status" style={{ margin: 0, color: "var(--g-muted)" }}>{aberta ? `O sistema abriu: ${aberta}` : "Abra uma fonte da lista."}</p>
    </div>
  );
}

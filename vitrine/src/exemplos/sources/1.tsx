// Uma resposta com as fontes
import { Citation, Sources, type Source } from "pingaui";

// Dados fictícios.
const fontes: Source[] = [
  { id: "cobrancas", title: "Cobranças de dezembro", origin: "Financeiro", url: "https://financeiro.exemplo.com/cobrancas/2026-12", status: "ready", excerpt: "Padaria Aurora: R$ 2.480, venceu em 14/12\nClínica Vértice: R$ 1.950, venceu em 17/12\nAutopeças Norte: R$ 890, venceu em 22/12" },
  { id: "manual", title: "Manual de cobrança", origin: "Base de ajuda", url: "https://ajuda.exemplo.com/manual-de-cobranca", status: "outdated", note: "O texto mudou em 20/12, depois desta resposta.", excerpt: "Depois de 10 dias de atraso, ligue antes de mandar outra mensagem." },
  { id: "conversa", title: "Conversa com a Padaria Aurora", origin: "WhatsApp", status: "forbidden", note: "Peça acesso a quem atende este cliente." },
];

export default () => (
  <Sources sources={fontes} style={{ width: "100%", maxWidth: 600 }}>
    <p style={{ margin: 0, fontSize: 15, lineHeight: 1.62 }}>
      Três clientes estão em atraso, e falta receber <b>R$ 5.320</b> no total.<Citation sourceId="cobrancas" /> A mais antiga é a Padaria Aurora, que venceu há 12 dias.
      Como passou de 10 dias, o próximo passo é ligar,<Citation sourceId="manual" /><Citation sourceId="conversa" /> e não mandar outra mensagem.
    </p>
  </Sources>
);

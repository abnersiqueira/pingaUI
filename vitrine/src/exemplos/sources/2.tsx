// Cada situação da fonte
import { Citation, Sources, type Source } from "pingaui";

const fontes: Source[] = [
  { id: "a", title: "Tabela de preços de 2026", origin: "Comercial", url: "https://comercial.exemplo.com/precos", status: "ready", excerpt: "Plano Essencial: R$ 189 por mês, até 5 pessoas." },
  { id: "b", title: "Contrato da Clínica Vértice", origin: "Jurídico", status: "forbidden", note: "Só o time jurídico vê este documento." },
  { id: "c", title: "Notas da versão 4.2", url: "https://notas.exemplo.com/4-2", status: "unavailable", note: "A página não respondeu. Tentamos às 14:10.", excerpt: "O desconto anual passa a valer para todos os planos." },
  { id: "d", title: "Política de reajuste", origin: "Base de ajuda", url: "https://ajuda.exemplo.com/reajuste", status: "outdated", note: "Mudou em 20/12, depois desta resposta.", excerpt: "O reajuste segue o IPCA e vale a partir de janeiro." },
  { id: "e", title: "Histórico de negociação", origin: "CRM", status: "loading" },
  { id: "f", title: "Anotação sem endereço nem situação, de alguem.com.um.email.bem.comprido.mesmo@empresa-ficticia.exemplo.com" },
];

export default () => (
  <Sources sources={fontes} max={fontes.length} style={{ width: "100%", maxWidth: 560 }}>
    <p style={{ margin: 0, fontSize: 15, lineHeight: 1.62 }}>
      O plano custa R$ 189,<Citation sourceId="a" /> o contrato é anual,<Citation sourceId="b" /> o desconto vale para todos<Citation sourceId="c" /> e
      o reajuste vem em janeiro.<Citation sourceId="d" /> O último desconto foi de 10%.<Citation sourceId="e" /> Falta confirmar com o cliente.<Citation sourceId="f" />
    </p>
  </Sources>
);

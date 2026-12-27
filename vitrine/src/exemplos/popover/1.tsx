// Resumo do cliente, com a próxima ação
import { Avatar, Button, CopyButton, Popover, PopoverContent, PopoverTrigger } from "pingaui";
import { ChevronDown, Phone } from "lucide-react";

const dados = [["Plano", "Equipe, 12 atendentes"], ["Cliente desde", "março de 2024"], ["Último contato", "ontem, por WhatsApp"], ["Em aberto", "R$ 1.280,00, vence dia 30"]];

export default () => (
  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "4px 8px", width: "100%", maxWidth: 560, padding: "12px 16px", border: "1px solid var(--g-border)", borderRadius: "var(--g-radius)", background: "var(--g-surface)", color: "var(--g-text)", font: "400 14px/1.45 var(--g-font)" }}>
    <strong style={{ fontWeight: 600 }}>Pedido 1042</strong>
    <Popover>
      <PopoverTrigger asChild><Button size="sm" variant="secondary">Ana Souza <ChevronDown size={14} strokeWidth={1.75} aria-hidden="true" /></Button></PopoverTrigger>
      <PopoverContent aria-label="Resumo de Ana Souza">
        <div style={{ display: "grid", gap: 14, width: 280, maxWidth: "100%" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Avatar name="Ana Souza" aria-hidden />
            <div style={{ flex: 1, minWidth: 0 }}>
              <strong style={{ display: "block", fontSize: 14, fontWeight: 600 }}>Ana Souza</strong>
              <span style={{ color: "var(--g-muted)" }}>ana@exemplo.com.br</span>
            </div>
            <CopyButton text="ana@exemplo.com.br" aria-label="Copiar e-mail" />
          </div>
          <dl style={{ display: "grid", gridTemplateColumns: "auto minmax(0, 1fr)", gap: "6px 16px", margin: 0 }}>
            {dados.map(([nome, valor]) => <div key={nome} style={{ display: "contents" }}><dt style={{ color: "var(--g-muted)" }}>{nome}</dt><dd style={{ margin: 0, textAlign: "end", fontVariantNumeric: "tabular-nums" }}>{valor}</dd></div>)}
          </dl>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <Button size="sm" variant="secondary">Abrir cadastro</Button>
            <Button size="sm"><Phone size={14} strokeWidth={1.75} aria-hidden="true" /> Ligar</Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
    <span style={{ marginLeft: "auto", color: "var(--g-muted)" }}>aguardando pagamento</span>
  </div>
);

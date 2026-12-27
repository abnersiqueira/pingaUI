// Cartão que cresce para mostrar o resto
import { Card } from "pingaui";

const linhas = [["Atendentes", "14 de 20"], ["Números de WhatsApp", "3 de 5"], ["Próxima cobrança", "14 de janeiro, R$ 890,00"]];

export default () => (
  <div style={{ width: "100%", maxWidth: 320 }}>
    <Card title="Plano Equipe" description="Para times de até 20 atendentes, com robô e relatórios." meta="R$ 890,00 por mês" status="Renova em 14 de janeiro"
      details={<dl style={{ display: "grid", gap: 10, margin: 0 }}>{linhas.map(([nome, valor]) => (
        <div key={nome} style={{ display: "flex", justifyContent: "space-between", gap: 16 }}><dt>{nome}</dt><dd style={{ margin: 0, color: "var(--g-text)", fontWeight: 500, textAlign: "end" }}>{valor}</dd></div>
      ))}</dl>} />
  </div>
);

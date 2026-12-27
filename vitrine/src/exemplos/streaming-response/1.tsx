// Uma resposta chegando
import { Button, StreamingResponse, type ResponseStatus } from "pingaui";
import { useEffect, useState } from "react";

const texto = `Três clientes estão com a mensalidade atrasada, e falta receber **R$ 5.320** no total. Nenhum deles pagou hoje.

| Cliente | Valor | Venceu há | Último contato |
|---|---:|---:|---|
| Padaria Aurora | R$ 2.480 | 12 dias | Ontem, por WhatsApp |
| Clínica Vértice | R$ 1.950 | 9 dias | Sem contato |
| Autopeças Norte | R$ 890 | 4 dias | Prometeu pagar *sexta-feira* |

### O que fazer agora
1. Falar primeiro com a **Padaria Aurora**, que é a mais antiga.
2. Mandar o boleto atualizado para a Clínica Vértice:
   - confirme o e-mail antes;
   - o vencimento novo é \`2027-01-05\`.
3. Esperar a Autopeças Norte até sexta-feira.

Se preferir a consulta que usei:

\`\`\`sql
-- mensalidades vencidas, da mais antiga para a mais nova
SELECT cliente, valor, vencimento
FROM mensalidades
WHERE pago_em IS NULL AND vencimento < CURRENT_DATE
ORDER BY vencimento;
\`\`\`

A regra de multa está no [manual de cobrança](https://exemplo.com/manual/cobranca).`;

export default function Exemplo() {
  const [status, setStatus] = useState<ResponseStatus>("success");
  const [letras, setLetras] = useState(texto.length);
  // No produto, o texto vem do seu servidor. Aqui, cerca de 100 pedaços por segundo.
  useEffect(() => {
    if (status !== "running") return;
    if (letras >= texto.length) { setStatus("success"); return; }
    const espera = setTimeout(() => setLetras(letras + 4), 10);
    return () => clearTimeout(espera);
  }, [status, letras]);
  const recomecar = () => { setLetras(0); setStatus("running"); };
  return (
    <div style={{ width: "100%", maxWidth: 640, display: "grid", gap: 12, justifyItems: "start" }}>
      <div style={{ display: "flex", gap: 8 }}>
        <Button size="sm" variant="secondary" disabled={status === "running"} onClick={recomecar}>Ver chegar</Button>
        <Button size="sm" variant="ghost" disabled={status !== "running"} onClick={() => setStatus("cancelled")}>Parar</Button>
      </div>
      <StreamingResponse appearance="panel" style={{ width: "100%" }} content={texto.slice(0, letras)} status={status} onResume={() => setStatus("running")} onRetry={recomecar} />
    </div>
  );
}

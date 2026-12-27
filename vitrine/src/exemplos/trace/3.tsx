// Com os dados que cada passo devolveu
import { CodeBlock, Trace } from "pingaui";

export default () => (
  <Trace label="Chamadas" style={{ width: "100%", maxWidth: 440 }} steps={[
    { id: "cliente", title: "buscar_cliente", status: "success", duration: 212, detail: <CodeBlock language="json" code={'{\n  "nome": "Bruno Lima",\n  "plano": "Pro"\n}'} /> },
    { id: "fatura", title: "segunda_via_da_fatura", status: "success", duration: 1840, detail: "Fatura de dezembro, R$ 189,90, com vencimento em 05/01." },
  ]} />
);

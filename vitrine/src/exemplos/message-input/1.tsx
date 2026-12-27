// Conversa com IA: digite @ ou /, anexe e pare a resposta
import { MessageInput, type MessageDraft, type MessageTrigger } from "pingaui";
import { Database } from "lucide-react";
import { useEffect, useState } from "react";

const texto = "Três clientes estão com a mensalidade atrasada e falta receber R$ 5.320 no total. A Padaria Aurora é a mais antiga: venceu há 12 dias. A Clínica Vértice venceu há 9 e a Autopeças Norte, há 4. ".repeat(6);
const gatilhos: MessageTrigger[] = [
  { char: "@", label: "Pessoas", items: [{ id: "1", label: "João Lima", description: "Financeiro" }, { id: "2", label: "Joana Reis", description: "Suporte" }, { id: "3", label: "Bruno Melo", description: "Vendas" }] },
  { char: "/", label: "Comandos", items: [{ id: "resumo", label: "resumo", description: "Resume a conversa" }, { id: "boleto", label: "boleto", description: "Gera a segunda via" }] },
];

/** No sistema, o progresso vem do seu servidor. */
const subir = (_arquivo: File, { onProgress, signal }: { onProgress: (n: number) => void; signal: AbortSignal }) => new Promise<string>(pronto => {
  let n = 0;
  const passo = setInterval(() => { onProgress(n += 0.1); if (n > 0.95) { clearInterval(passo); pronto("anexo-1"); } }, 140);
  signal.addEventListener("abort", () => clearInterval(passo));
});

/** O texto que chega fica no próprio componente: a entrada não redesenha a cada pedaço. */
function Resposta({ escrevendo, aoTerminar }: { escrevendo: boolean; aoTerminar: () => void }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!escrevendo) return;
    const relogio = setInterval(() => setN(v => v + 3), 10);
    return () => clearInterval(relogio);
  }, [escrevendo]);
  const fim = n >= texto.length;
  useEffect(() => { if (fim) aoTerminar(); }, [fim, aoTerminar]);
  return <p data-resposta="" style={{ height: 176, overflow: "hidden", margin: 0, lineHeight: 1.6 }}>{texto.slice(0, n)}</p>;
}

export default function Exemplo() {
  const [enviadas, setEnviadas] = useState<MessageDraft<string>[]>([]), [respondendo, setRespondendo] = useState(false);
  const [parar] = useState(() => () => setRespondendo(false));
  const ultima = enviadas.at(-1);
  return (
    <div style={{ width: "100%", maxWidth: 640, display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 16 }}>
      <div style={{ minHeight: 236, display: "grid", alignContent: "end", gap: 14 }}>
        {ultima ? (
          <>
            <p style={{ justifySelf: "end", maxWidth: "84%", margin: 0, padding: "10px 15px", borderRadius: "var(--g-radius-lg)", background: "var(--g-action)", color: "var(--g-on-action)", overflowWrap: "anywhere" }}>{ultima.text || ultima.attachments.map(a => a.name).join(", ")}</p>
            <Resposta key={enviadas.length} escrevendo={respondendo} aoTerminar={parar} />
          </>
        ) : null}
      </div>
      <MessageInput
        placeholder="Pergunte ou peça uma ação"
        onSend={m => { setEnviadas(e => [...e, m]); setRespondendo(true); }}
        responding={respondendo} onStop={parar}
        triggers={gatilhos} onUpload={subir} accept="image/*,.pdf,.csv" maxSize={10 * 1024 * 1024} maxFiles={5} maxLength={2000}
        actions={<span style={{ display: "inline-flex", alignItems: "center", gap: 7, height: 30, padding: "0 11px", border: "1px solid var(--g-border)", borderRadius: "var(--g-radius-pill)", color: "var(--g-muted)", fontSize: 13 }}><Database size={14} strokeWidth={1.75} aria-hidden="true" />Cobranças</span>}
      />
    </div>
  );
}

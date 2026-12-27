// Falha, ao lado de outra ação
import { ActionSwap, Button, toast } from "pingaui";

export default function Exemplo() {
  return (
    <>
      <ActionSwap
        reserveWidth
        variant="secondary"
        states={[
          { id: "aberta", label: "Arquivar conversa", pendingLabel: "Desarquivando…" },
          { id: "arquivada", label: "Desarquivar conversa", pendingLabel: "Arquivando…" },
        ]}
        onAction={async () => {
          await new Promise(r => setTimeout(r, 900));
          throw new Error("Sem conexão. Tente de novo.");
        }}
        onError={() => toast({ title: "A conversa não foi arquivada", tone: "danger" })}
      />
      <Button variant="ghost">Transferir</Button>
    </>
  );
}

// Tons
import { Button, toast } from "pingaui";

export default function Exemplo() {
  return (
    <>
      <Button variant="secondary" onClick={() => toast({ title: "Nova conversa na fila" })}>Informação</Button>
      <Button variant="secondary" onClick={() => toast({ title: "Contato salvo", tone: "success" })}>Sucesso</Button>
      <Button variant="secondary" onClick={() => toast({ title: "Seu plano vence amanhã", tone: "warning" })}>Alerta</Button>
      <Button variant="secondary" onClick={() => toast({ title: "Mensagem não enviada", tone: "danger" })}>Erro</Button>
    </>
  );
}

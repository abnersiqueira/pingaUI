// Avisos empilhados, com desfazer e atualização
import { Button, ToastStack, ToastStackProvider, useToastStack } from "pingaui";

function Botao() {
  const { toast } = useToastStack();
  return <Button variant="secondary" onClick={() => toast({ type: "success", title: "Conversa arquivada", action: { label: "Desfazer", onClick: () => {} } })}>Arquivar</Button>;
}
export default () => <ToastStackProvider><div><Botao /></div><ToastStack /></ToastStackProvider>;

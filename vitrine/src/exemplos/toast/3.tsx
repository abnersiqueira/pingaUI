// Espera que vira resultado
import { Button, toast } from "pingaui";

const esperar = () => new Promise(r => setTimeout(r, 1800));

async function enviar(funciona: boolean, id = toast({ title: "Enviando contrato…", tone: "loading" })) {
  await esperar();
  if (funciona) return toast.update(id, { title: "Contrato enviado", description: "O cliente recebeu por e-mail e pelo WhatsApp, com 7 dias de prazo para assinar.", tone: "success" });
  toast.update(id, {
    title: "Contrato não enviado",
    description: "Confira a conexão.",
    tone: "danger",
    action: { label: "Tentar de novo", onAction: () => { toast.update(id, { title: "Enviando contrato…", tone: "loading" }); void enviar(true, id); } },
  });
}

export default function Exemplo() {
  return (
    <>
      <Button variant="secondary" onClick={() => enviar(true)}>Enviar contrato</Button>
      <Button variant="secondary" onClick={() => enviar(false)}>Enviar sem conexão</Button>
    </>
  );
}

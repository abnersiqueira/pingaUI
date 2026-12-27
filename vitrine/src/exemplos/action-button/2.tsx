// Cancelar o envio
import { ActionButton, Button, type ActionButtonHandle } from "pingaui";
import { useRef } from "react";

export default function Exemplo() {
  const acao = useRef<ActionButtonHandle>(null);
  return (
    <>
      <ActionButton reserveWidth actionRef={acao} onAction={() => new Promise(r => setTimeout(r, 5000))}>
        Importar contatos
      </ActionButton>
      <Button variant="ghost" onClick={() => acao.current?.cancel()}>Cancelar</Button>
    </>
  );
}

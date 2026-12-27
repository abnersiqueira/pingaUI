// Andamento no texto
import { ActionButton } from "pingaui";
import { useState } from "react";

export default function Exemplo() {
  const [enviados, setEnviados] = useState(0);
  const enviar = async () => {
    for (let n = 0; n <= 1000; n += 125) {
      setEnviados(n);
      await new Promise(r => setTimeout(r, 250));
    }
  };
  return (
    <ActionButton pendingLabel={`Enviando ${enviados} de 1000…`} successLabel="Convites enviados" onAction={enviar}>
      Enviar convites
    </ActionButton>
  );
}

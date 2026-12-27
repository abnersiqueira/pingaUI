// Sucesso e erro
import { ActionButton } from "pingaui";

const esperar = () => new Promise<void>(r => setTimeout(r, 1200));

export default function Exemplo() {
  return (
    <div style={{ display: "grid", justifyItems: "center", gap: 12 }}>
      <ActionButton onAction={esperar}>Salvar</ActionButton>
      <ActionButton
        variant="secondary"
        onAction={async () => { await esperar(); throw new Error("Sem conexão"); }}
      >
        Enviar com erro
      </ActionButton>
    </div>
  );
}

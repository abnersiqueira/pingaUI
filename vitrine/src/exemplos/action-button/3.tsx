// Textos próprios
import { ActionButton } from "pingaui";

export default function Exemplo() {
  return (
    <ActionButton
      pendingLabel="Publicando…"
      successLabel="Publicado"
      errorLabel="Publicar de novo"
      onAction={() => new Promise(r => setTimeout(r, 1200))}
    >
      Publicar fluxo
    </ActionButton>
  );
}

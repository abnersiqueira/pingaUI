// Com texto e só com ícone
import { CopyButton } from "pingaui";

export default function Exemplo() {
  return (
    <>
      <CopyButton reserveWidth variant="secondary" text="https://exemplo.com.br/convite/TK-2041">Copiar link</CopyButton>
      <CopyButton text="TK-2041" aria-label="Copiar código do convite" />
    </>
  );
}

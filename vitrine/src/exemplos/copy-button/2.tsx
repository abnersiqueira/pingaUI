// Ao lado de um campo, em uma janela
import { Button, CopyButton, Dialog, Field } from "pingaui";

const chave = "exemplo-de-chave-2041";

export default function Exemplo() {
  return (
    <Dialog trigger={<Button variant="secondary">Ver chave de acesso</Button>} title="Chave de acesso" description="Quem tem a chave envia mensagens em seu nome.">
      <div style={{ display: "flex", alignItems: "end", gap: 8 }}>
        <Field label="Chave" value={chave} readOnly />
        <CopyButton text={chave} aria-label="Copiar chave" />
      </div>
    </Dialog>
  );
}

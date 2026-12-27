// Enter salva e fecha
import { Button, Dialog, Field } from "pingaui";
import { useState } from "react";

export default function Exemplo() {
  const [aberta, setAberta] = useState(false);
  const [nome, setNome] = useState("Fila de vendas");
  return (
    <Dialog open={aberta} onOpenChange={setAberta} trigger={<Button variant="secondary">Renomear “{nome}”</Button>} title="Renomear fila">
      <Field
        label="Nome da fila" defaultValue={nome} help="Enter salva; Esc desiste"
        onKeyDown={event => {
          if (event.key !== "Enter") return;
          setNome(event.currentTarget.value);
          setAberta(false);
        }}
      />
    </Dialog>
  );
}

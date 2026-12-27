// Mensagem ao conferir
import { Button, Field } from "pingaui";
import { useState, type FormEvent } from "react";

export default function Exemplo() {
  const [erros, setErros] = useState<{ conta?: string; responsavel?: string }>({});
  const conferir = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const dados = new FormData(event.currentTarget);
    setErros({
      conta: dados.get("conta") ? undefined : "Escreva o nome da conta, como aparece no contrato assinado com o cliente e nas notas fiscais emitidas pelo financeiro",
      responsavel: dados.get("responsavel") ? undefined : "Escolha quem cuida da conta",
    });
  };
  return (
    <form noValidate onSubmit={conferir} style={{ display: "grid", gap: 16, width: 320 }}>
      <Field label="Nome da conta" name="conta" help="Toda a equipe vê" error={erros.conta} onChange={() => setErros(e => ({ ...e, conta: undefined }))} />
      <Field label="Responsável" name="responsavel" error={erros.responsavel} onChange={() => setErros(e => ({ ...e, responsavel: undefined }))} />
      <Button type="submit" variant="secondary">Conferir</Button>
    </form>
  );
}

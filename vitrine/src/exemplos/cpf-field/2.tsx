// Com react-hook-form
import { Button, CpfField, isValidCpf, toast } from "pingaui";
import { Controller, useForm } from "react-hook-form";

export default function Exemplo() {
  const { control, handleSubmit } = useForm({ defaultValues: { cpf: "" } });
  return (
    <form style={{ display: "grid", gap: 16, width: 320 }} onSubmit={handleSubmit(({ cpf }) => toast({ title: "Cadastro salvo", description: `Enviado: ${cpf}`, tone: "success" }))}>
      <Controller
        name="cpf"
        control={control}
        rules={{ required: "Escreva o CPF", validate: cpf => isValidCpf(cpf) || "CPF inválido. Confira os números." }}
        render={({ field: { onChange, ...field }, fieldState }) => (
          <CpfField label="CPF" required {...field} onValueChange={onChange} error={fieldState.error?.message} />
        )}
      />
      <Button type="submit">Salvar</Button>
    </form>
  );
}

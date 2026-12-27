# SearchField

Campo de busca com limpar.

<!-- busca: buscar, pesquisa -->
<!-- grupo: Campos -->

## Uso
```tsx
import { SearchField } from "pingaui";
import { useState } from "react";

export default function Exemplo() {
  const [busca, setBusca] = useState("");
  return <SearchField label="Buscar clientes" value={busca} onValueChange={setBusca} placeholder="Nome ou telefone" />;
}
```

## Propriedades
### SearchFieldProps
Aceita também as de `Omit<InputHTMLAttributes<HTMLInputElement>, "type">`.

| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | obrigatória |
| `value` | `string` | obrigatória |
| `onValueChange` | `(value: string) => void` | obrigatória |

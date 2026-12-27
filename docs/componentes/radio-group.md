# RadioGroup

Uma escolha entre poucas opções.

<!-- busca: opção, rádio -->
<!-- grupo: Escolhas -->

## Uso
```tsx
import { RadioGroup } from "pingaui";
import { useState } from "react";

export default function Exemplo() {
  const [valor, setValor] = useState("todos");
  return <RadioGroup label="Quem pode ver" value={valor} onValueChange={setValor} options={[{ value: "todos", label: "Todos" }, { value: "equipe", label: "Só a equipe", description: "Oculto para clientes" }]} />;
}
```

## Propriedades
### RadioGroupProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | obrigatória |
| `options` | `{ value: string; label: string; description?: string }[]` | obrigatória |
| `value` | `string` | obrigatória |
| `onValueChange` | `(value: string) => void` | obrigatória |
| `name` | `string` | – |

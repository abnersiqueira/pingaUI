# InlineEdit

Edita um texto no próprio lugar.

<!-- busca: editar, título, renomear -->
<!-- grupo: Campos -->

## Uso
```tsx
import { InlineEdit } from "pingaui";
import { useState } from "react";

export default function Exemplo() {
  const [nome, setNome] = useState("Funil de vendas");
  return <InlineEdit label="Nome do funil" value={nome} onSave={setNome} validate={v => v.trim() ? null : "Informe um nome"} />;
}
```

## Propriedades
### InlineEditProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `value` | `string` | obrigatória |
| `onSave` | `(next: string) => void \| Promise<unknown>` | obrigatória |
| `label` | `string` | obrigatória |
| `validate` | `(next: string) => string \| null \| undefined` | – |
| `placeholder` | `string` | `""` |
| `multiline` | `boolean` | `false` |
| `variant` | `"title" \| "body"` | `"title"` |
| `as` | `"span" \| "p" \| "h1" \| "h2" \| "h3"` | `"span"` |
| `className` | `string` | – |

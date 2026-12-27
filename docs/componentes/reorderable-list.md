# ReorderableList

Lista que se reordena arrastando ou pelo teclado.

<!-- busca: arrastar, ordem, lista -->
<!-- grupo: Dados -->

## Uso
```tsx
import { ReorderableList } from "pingaui";
import { useState } from "react";

export default function Exemplo() {
  const [itens, setItens] = useState([{ id: "1", title: "Saudação" }, { id: "2", title: "Escolha do setor" }, { id: "3", title: "Transferência" }]);
  return <ReorderableList items={itens} onReorder={setItens} />;
}
```

## Propriedades
### ReorderableItem
| Propriedade | Tipo | Padrão |
|---|---|---|
| `id` | `string` | obrigatória |
| `title` | `string` | obrigatória |
| `detail` | `string` | – |

# Pagination

Páginas de uma lista.

<!-- busca: páginas, navegação -->
<!-- grupo: Dados -->

## Uso
```tsx
import { Pagination } from "pingaui";
import { useState } from "react";

export default function Exemplo() {
  const [pagina, setPagina] = useState(1);
  return <Pagination page={pagina} pageCount={12} onPageChange={setPagina} />;
}
```

## Propriedades
### PaginationProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `page` | `number` | obrigatória |
| `pageCount` | `number` | obrigatória |
| `onPageChange` | `(page: number) => void` | obrigatória |
| `label` | `string` | `"Paginação"` |

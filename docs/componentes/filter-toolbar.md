# FilterToolbar

Filtros ativos em pastilhas, com menu para adicionar.

<!-- busca: filtro, barra -->
<!-- grupo: Dados -->

## Uso
```tsx
import { FilterToolbar } from "pingaui";
import { useState } from "react";

export default function Exemplo() {
  const [filtros, setFiltros] = useState([{ id: "setor", label: "Setor", value: "Suporte" }]);
  return <FilterToolbar filters={filtros} onRemove={id => setFiltros(f => f.filter(x => x.id !== id))} onClearAll={() => setFiltros([])} addFilter={{ fields: [{ id: "situacao", label: "Situação", options: ["Aberta", "Resolvida"] }], onAdd: f => setFiltros(a => [...a.filter(x => x.id !== f.id), { id: f.id, label: f.label, value: f.value ?? "" }]) }} />;
}
```

## Propriedades
### FilterChip
| Propriedade | Tipo | Padrão |
|---|---|---|
| `id` | `string` | obrigatória |
| `label` | `string` | obrigatória |
| `value` | `string` | – |

### FilterOption
| Propriedade | Tipo | Padrão |
|---|---|---|
| `value` | `string` | obrigatória |
| `label` | `string` | – |
| `hint` | `string \| number` | – |
| `icon` | `ReactNode` | – |

### FilterField
| Propriedade | Tipo | Padrão |
|---|---|---|
| `id` | `string` | obrigatória |
| `label` | `string` | obrigatória |
| `icon` | `ReactNode` | – |
| `options` | `(string \| FilterOption)[]` | obrigatória |

### FilterMenuProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `fields` | `FilterField[]` | obrigatória |
| `onSelect` | `(filter: FilterChip, field: FilterField) => void` | obrigatória |
| `active` | `FilterChip[]` | `[]` |
| `label` | `string` | `"Adicionar filtro"` |
| `align` | `"start" \| "end"` | `"end"` |

### FilterToolbarProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `filters` | `FilterChip[]` | obrigatória |
| `onRemove` | `(id: string) => void` | obrigatória |
| `onClearAll` | `() => void` | – |
| `children` | `ReactNode` | – |
| `label` | `string` | `"Filtros ativos"` |
| `addFilter` | `{ fields: FilterField[]; onAdd: (filter: FilterChip, field: FilterField) => void; label?: string; align?: "start" \| "end" }` | – |

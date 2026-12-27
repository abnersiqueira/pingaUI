# SwipeActions

Linhas que revelam ações ao arrastar para o lado.

<!-- busca: arrastar, deslizar, lista, celular -->
<!-- grupo: Ações -->

## Uso
```tsx
import { SwipeActions, SwipeActionsRow } from "pingaui";
import { Check, Trash2 } from "lucide-react";

export default () => (
  <SwipeActions label="Conversas">
    {["Ana Souza", "Bruno Lima"].map(nome => (
      <SwipeActionsRow key={nome} label={nome} leading={[{ label: "Marcar como lida", icon: <Check size={18} />, tone: "accent", keepRow: true, onSelect: () => {} }]} trailing={[{ label: "Excluir", icon: <Trash2 size={18} />, tone: "danger", onSelect: () => {} }]}>
        <div style={{ padding: 16 }}>{nome}</div>
      </SwipeActionsRow>
    ))}
  </SwipeActions>
);
```

## Propriedades
### SwipeAction
| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | obrigatória |
| `icon` | `ReactNode` | obrigatória |
| `tone` | `"neutral" \| "accent" \| "danger"` | – |
| `onSelect` | `() => void` | obrigatória |
| `keepRow` | `boolean` | – |

### SwipeActionsProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | obrigatória |
| `children` | `ReactNode` | obrigatória |
| `className` | `string` | – |

### SwipeActionsRowProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | obrigatória |
| `leading` | `SwipeAction[]` | `[]` |
| `trailing` | `SwipeAction[]` | `[]` |
| `fullSwipe` | `boolean` | `true` |
| `children` | `ReactNode` | obrigatória |
| `className` | `string` | – |

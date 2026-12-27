# ContextMenu

Menu aberto com o botão direito ou toque longo.

<!-- busca: botão direito, menu -->
<!-- grupo: Ações -->

## Uso
```tsx
import { ContextMenu } from "pingaui";

export default () => (
  <ContextMenu items={[{ id: "abrir", label: "Abrir" }, { id: "renomear", label: "Renomear" }, { id: "excluir", label: "Excluir", destructive: true }]}>
    <div style={{ padding: 32, border: "1px dashed var(--pinga-border-strong)", borderRadius: 14 }}>Clique com o botão direito aqui</div>
  </ContextMenu>
);
```

## Propriedades
### ContextMenuItem
| Propriedade | Tipo | Padrão |
|---|---|---|
| `id` | `string` | obrigatória |
| `label` | `string` | obrigatória |
| `icon` | `ReactNode` | – |
| `onSelect` | `() => void` | – |
| `disabled` | `boolean` | – |
| `destructive` | `boolean` | – |
| `checked` | `boolean` | – |

### ContextMenuProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `children` | `ReactNode` | obrigatória |
| `items` | `ContextMenuItem[]` | obrigatória |
| `label` | `string` | `"Menu de contexto"` |

## Cuidados
- Abre com o botão direito, com o dedo parado por meio segundo e, com o foco na área, com Enter, espaço ou a tecla de menu. O clique comum e as teclas dentro de um campo ou botão são deles.

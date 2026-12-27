# ButtonGroup

Ações relacionadas em um só bloco, com menu opcional.

<!-- busca: botões, grupo, barra -->
<!-- grupo: Ações -->

## Uso
```tsx
import { ButtonGroup } from "pingaui";
import { Copy, FolderInput } from "lucide-react";

export default () => <ButtonGroup label="Edição" items={[{ id: "copiar", label: "Copiar", icon: <Copy size={16} /> }, { id: "mover", label: "Mover", icon: <FolderInput size={16} /> }]} menu={{ label: "Mais ações", items: [{ id: "arquivar", label: "Arquivar" }, { id: "excluir", label: "Excluir", destructive: true }] }} />;
```

## Propriedades
### ButtonGroupItem
| Propriedade | Tipo | Padrão |
|---|---|---|
| `id` | `string` | obrigatória |
| `label` | `string` | obrigatória |
| `reserve` | `string[]` | – |
| `icon` | `ReactNode` | – |
| `iconOnly` | `boolean` | – |
| `content` | `ReactNode` | – |
| `onSelect` | `() => void` | – |
| `href` | `string` | – |
| `disabled` | `boolean` | – |

### ButtonGroupMenuItem
| Propriedade | Tipo | Padrão |
|---|---|---|
| `id` | `string` | obrigatória |
| `label` | `string` | obrigatória |
| `icon` | `ReactNode` | – |
| `onSelect` | `() => void` | – |
| `href` | `string` | – |
| `disabled` | `boolean` | – |
| `destructive` | `boolean` | – |

### ButtonGroupMenu
| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | obrigatória |
| `items` | `ButtonGroupMenuItem[]` | obrigatória |

### ButtonGroupProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `items` | `ButtonGroupItem[]` | obrigatória |
| `menu` | `ButtonGroupMenu` | – |
| `label` | `string` | obrigatória |
| `variant` | `ButtonGroupVariant` | `"outline"` |
| `size` | `ButtonGroupSize` | `"md"` |
| `orientation` | `ButtonGroupOrientation` | `"horizontal"` |
| `collapseLabels` | `boolean` | `true` |
| `disabled` | `boolean` | `false` |
| `className` | `string` | – |
| `style` | `CSSProperties` | – |

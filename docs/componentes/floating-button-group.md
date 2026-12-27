# FloatingButtonGroup

Barra flutuante de ações, com dicas e atalhos.

<!-- busca: barra, ferramentas, flutuante -->
<!-- grupo: Ações -->

## Uso
```tsx
import { FloatingButtonGroup } from "pingaui";
import { Bold, Italic, Link } from "lucide-react";

export default () => <FloatingButtonGroup label="Formatação" variant="floating" iconOnly items={[{ id: "negrito", label: "Negrito", icon: <Bold size={16} />, shortcut: "⌘B" }, { id: "italico", label: "Itálico", icon: <Italic size={16} />, shortcut: "⌘I" }, { type: "separator" }, { id: "link", label: "Link", icon: <Link size={16} /> }]} />;
```

## Propriedades
### FloatingButtonGroupAction
| Propriedade | Tipo | Padrão |
|---|---|---|
| `type` | `"action"` | – |
| `id` | `string` | obrigatória |
| `label` | `string` | obrigatória |
| `icon` | `ReactNode` | – |
| `iconOnly` | `boolean` | – |
| `onSelect` | `() => void` | – |
| `disabled` | `boolean` | – |
| `pressed` | `boolean` | – |
| `shortcut` | `string` | – |
| `reserveLabels` | `readonly string[]` | – |

### FloatingButtonGroupSeparator
| Propriedade | Tipo | Padrão |
|---|---|---|
| `type` | `"separator"` | obrigatória |
| `id` | `string` | – |

### FloatingButtonGroupProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `items` | `readonly FloatingButtonGroupItem[]` | obrigatória |
| `label` | `string` | obrigatória |
| `variant` | `FloatingButtonGroupVariant` | `"muted"` |
| `size` | `FloatingButtonGroupSize` | `"md"` |
| `orientation` | `FloatingButtonGroupOrientation` | `"horizontal"` |
| `iconOnly` | `boolean` | `false` |
| `tooltipSide` | `"top" \| "bottom" \| "left" \| "right"` | – |
| `onAction` | `(id: string) => void` | – |
| `className` | `string` | – |
| `style` | `CSSProperties` | – |

## Cuidados
- `variant="floating"` é a barra de vidro, para ficar por cima do conteúdo. As outras são sólidas e ficam na página.

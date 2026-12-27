# HoverCard

Prévia que abre com o ponteiro parado.

<!-- busca: prévia, perfil -->
<!-- grupo: Camadas -->

## Uso
```tsx
import { HoverCard, HoverCardProfile } from "pingaui";

export default () => <HoverCard content={<HoverCardProfile name="Ana Souza" role="Suporte" bio="Atende de segunda a sexta." stats={[{ label: "Conversas", value: 128 }]} />}><a href="#">Ana Souza</a></HoverCard>;
```

## Propriedades
### HoverCardProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `children` | `ReactElement` | obrigatória |
| `content` | `ReactNode` | obrigatória |
| `side` | `"top" \| "bottom" \| "left" \| "right"` | `"bottom"` |
| `align` | `"start" \| "center" \| "end"` | `"start"` |
| `openDelay` | `number` | `350` |
| `closeDelay` | `number` | `180` |
| `className` | `string` | – |

### HoverCardStat
| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | obrigatória |
| `value` | `string \| number` | obrigatória |

### HoverCardProfileProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `name` | `string` | obrigatória |
| `role` | `string` | – |
| `avatar` | `string \| ReactNode` | – |
| `bio` | `string` | – |
| `stats` | `HoverCardStat[]` | `[]` |
| `meta` | `ReactNode` | – |

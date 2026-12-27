# StatsBand

Números de destaque que contam ao aparecer.

<!-- busca: números, métricas -->
<!-- grupo: Blocos -->

## Uso
```tsx
import { StatsBand } from "pingaui";

export default () => <StatsBand />;
```

## Propriedades
### Stat
| Propriedade | Tipo | Padrão |
|---|---|---|
| `value` | `number` | obrigatória |
| `prefix` | `string` | – |
| `suffix` | `string` | – |
| `decimals` | `number` | – |
| `notation` | `"standard" \| "compact"` | – |
| `label` | `string` | obrigatória |
| `detail` | `string` | – |
| `context` | `string` | – |
| `visual` | `StatVisual` | – |

### StatsBandProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `stats` | `Stat[]` | – |
| `layout` | `StatsBandLayout` | `"plain"` |
| `title` | `string` | – |
| `description` | `string` | – |
| `duration` | `number` | – |
| `locale` | `string` | `"pt-BR"` |
| `className` | `string` | – |

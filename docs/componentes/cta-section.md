# CtaSection

Chamada para ação em três formatos.

<!-- busca: chamada, conversão -->
<!-- grupo: Blocos -->

## Uso
```tsx
import { CtaSection } from "pingaui";

export default () => <CtaSection variant="centered" />;
```

## Propriedades
### CtaAction
| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | obrigatória |
| `href` | `string` | – |
| `onClick` | `() => void` | – |
| `confirmedLabel` | `string` | – |

### CtaSectionProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `variant` | `CtaVariant` | `"centered"` |
| `title` | `string` | – |
| `description` | `string` | – |
| `primaryAction` | `CtaAction` | – |
| `secondaryAction` | `CtaAction \| null` | – |
| `note` | `string` | – |
| `faces` | `string[]` | `[]` |
| `points` | `string[]` | – |
| `visual` | `ReactNode` | – |
| `onDismiss` | `() => void` | – |
| `className` | `string` | – |

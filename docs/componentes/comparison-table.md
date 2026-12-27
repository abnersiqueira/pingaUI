# ComparisonTable

Comparação de produtos por recurso e preço.

<!-- busca: tabela, planos, concorrentes -->
<!-- grupo: Blocos -->

## Uso
```tsx
import { ComparisonTableBlock } from "pingaui";

export default () => <ComparisonTableBlock />;
```

## Propriedades
### ComparisonColumn
| Propriedade | Tipo | Padrão |
|---|---|---|
| `id` | `string` | obrigatória |
| `name` | `string` | obrigatória |
| `caption` | `string` | – |
| `highlight` | `boolean` | – |

### ComparisonRow
| Propriedade | Tipo | Padrão |
|---|---|---|
| `id` | `string` | obrigatória |
| `feature` | `string` | obrigatória |
| `hint` | `string` | – |
| `values` | `Record<string, ComparisonValue>` | obrigatória |

### ComparisonSection
| Propriedade | Tipo | Padrão |
|---|---|---|
| `id` | `string` | obrigatória |
| `title` | `string` | obrigatória |
| `rows` | `ComparisonRow[]` | obrigatória |

### ComparisonTableProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `title` | `string` | `"Como o pingaUI se compara"` |
| `description` | `string` | `"Recursos e preço por mês, lado a lado."` |
| `columns` | `ComparisonColumn[]` | – |
| `sections` | `ComparisonSection[]` | – |
| `differencesOnly` | `boolean` | – |
| `defaultDifferencesOnly` | `boolean` | `false` |
| `onDifferencesOnlyChange` | `(value: boolean) => void` | – |
| `compareWith` | `string` | – |
| `onCompareWithChange` | `(id: string) => void` | – |
| `cta` | `{ label: string; href?: string; onClick?: () => void; doneLabel?: string }` | – |
| `stickyTop` | `number` | `0` |
| `maxHeight` | `number \| string` | – |
| `stackBelow` | `number` | `640` |
| `className` | `string` | – |

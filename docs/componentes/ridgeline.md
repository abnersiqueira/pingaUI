# Ridgeline

Distribuições comparadas, uma por linha.

<!-- busca: gráfico, distribuição -->
<!-- grupo: Gráficos -->

## Uso
```tsx
import { Ridgeline } from "pingaui";

export default () => <Ridgeline label="Tempo de resposta" unit="min" series={[{ id: "s", label: "Suporte", values: [2, 3, 3, 4, 5, 5, 6, 8] }, { id: "v", label: "Vendas", values: [5, 6, 8, 9, 9, 11, 12, 15] }]} />;
```

## Propriedades
### RidgelineSeries
| Propriedade | Tipo | Padrão |
|---|---|---|
| `id` | `string` | obrigatória |
| `label` | `string` | obrigatória |
| `values` | `number[]` | obrigatória |

### RidgelineProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `series` | `RidgelineSeries[]` | obrigatória |
| `label` | `string` | obrigatória |
| `unit` | `string` | `""` |
| `formatValue` | `(value: number) => string` | – |
| `domain` | `[number, number]` | – |
| `overlap` | `number` | `2.4` |
| `rowHeight` | `number` | `30` |
| `bandwidth` | `number` | – |
| `tint` | `boolean` | `true` |
| `active` | `string \| null` | – |
| `defaultActive` | `string \| null` | `null` |
| `onActiveChange` | `(id: string \| null) => void` | – |
| `emptyLabel` | `string` | `"Ainda sem dados"` |
| `ref` | `Ref<HTMLElement>` | – |
| `className` | `string` | – |

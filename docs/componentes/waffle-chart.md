# WaffleChart

Partes de um total em quadradinhos.

<!-- busca: gráfico, proporção -->
<!-- grupo: Gráficos -->

## Uso
```tsx
import { WaffleChart } from "pingaui";

export default () => <WaffleChart label="Situação" data={[{ key: "r", label: "Resolvidas", value: 72 }, { key: "a", label: "Abertas", value: 20 }, { key: "p", label: "Pausadas", value: 8 }]} />;
```

## Propriedades
### WaffleCategory
| Propriedade | Tipo | Padrão |
|---|---|---|
| `key` | `string` | obrigatória |
| `label` | `string` | obrigatória |
| `value` | `number` | obrigatória |
| `color` | `string` | – |

### WaffleChartProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `data` | `WaffleCategory[]` | obrigatória |
| `label` | `string` | obrigatória |
| `unit` | `string` | `""` |
| `formatValue` | `(value: number, category: WaffleCategory) => string` | – |
| `rows` | `number` | `10` |
| `columns` | `number` | `10` |
| `accentKey` | `string \| null` | – |
| `activeKey` | `string \| null` | – |
| `defaultActiveKey` | `string \| null` | `null` |
| `onActiveChange` | `(key: string \| null) => void` | – |
| `legend` | `boolean` | `true` |
| `decimals` | `number` | `0` |
| `emptyLabel` | `string` | `"Sem dados"` |
| `ref` | `Ref<HTMLElement>` | – |
| `className` | `string` | – |

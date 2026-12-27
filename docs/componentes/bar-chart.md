# BarChart

Barras com média e leitura por categoria.

<!-- busca: gráfico, barra -->
<!-- grupo: Gráficos -->

## Uso
```tsx
import { BarChart } from "pingaui";

export default () => <BarChart label="Atendimentos" period="Esta semana" data={["Seg", "Ter", "Qua", "Qui", "Sex"].map((d, i) => ({ key: d, label: d, axisLabel: d, value: [32, 41, 38, 52, 47][i]! }))} />;
```

## Propriedades
### BarChartDatum
| Propriedade | Tipo | Padrão |
|---|---|---|
| `key` | `string` | obrigatória |
| `label` | `string` | obrigatória |
| `axisLabel` | `string` | – |
| `value` | `number` | obrigatória |

### BarChartProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `data` | `BarChartDatum[]` | obrigatória |
| `label` | `string` | obrigatória |
| `period` | `string` | obrigatória |
| `unit` | `string` | `""` |
| `averageLabel` | `string` | `"Média diária"` |
| `valueLabel` | `string` | `"Total"` |
| `categoryLabel` | `string` | `"Dia"` |
| `showAverage` | `boolean` | `true` |
| `height` | `number` | `176` |
| `formatValue` | `(value: number) => string` | – |

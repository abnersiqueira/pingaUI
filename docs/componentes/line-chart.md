# LineChart

Linhas ao longo do tempo, com leitura pelo teclado.

<!-- busca: gráfico, linha -->
<!-- grupo: Gráficos -->

## Quando não usar
Para mostrar previsão, faixa de incerteza ou meta, ou quando faltam valores no meio da série, use [ForecastChart](forecast-chart.md).

## Uso
```tsx
import { LineChart } from "pingaui";

export default () => <LineChart label="Conversas" series={[{ key: "novas", label: "Novas", area: true }, { key: "resolvidas", label: "Resolvidas" }]} data={["Seg", "Ter", "Qua", "Qui", "Sex"].map((d, i) => ({ key: d, label: d, axisLabel: d, values: { novas: [32, 41, 38, 52, 47][i], resolvidas: [28, 36, 40, 45, 49][i] } }))} />;
```

## Propriedades
### LineChartSeries
| Propriedade | Tipo | Padrão |
|---|---|---|
| `key` | `string` | obrigatória |
| `label` | `string` | obrigatória |
| `color` | `string` | – |
| `dashed` | `boolean` | – |
| `area` | `boolean` | – |

### LineChartDatum
| Propriedade | Tipo | Padrão |
|---|---|---|
| `key` | `string` | obrigatória |
| `label` | `string` | obrigatória |
| `axisLabel` | `string` | – |
| `values` | `Record<string, number \| undefined>` | obrigatória |

### LineChartProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `data` | `LineChartDatum[]` | obrigatória |
| `series` | `LineChartSeries[]` | obrigatória |
| `label` | `string` | obrigatória |
| `unit` | `string` | `""` |
| `height` | `number` | `220` |
| `formatValue` | `(value: number, series: LineChartSeries) => string` | – |
| `formatTick` | `(value: number) => string` | – |
| `hiddenSeries` | `string[]` | – |
| `defaultHiddenSeries` | `string[]` | `[]` |
| `onHiddenSeriesChange` | `(hidden: string[]) => void` | – |
| `onActiveChange` | `(index: number \| null, datum: LineChartDatum \| null) => void` | – |
| `loading` | `boolean` | `false` |
| `emptyLabel` | `string` | `"Sem dados neste período"` |
| `legend` | `boolean` | `series.length > 1` |
| `categoryLabel` | `string` | `"Data"` |
| `curve` | `"smooth" \| "linear"` | `"smooth"` |
| `ref` | `Ref<HTMLElement>` | – |
| `className` | `string` | – |

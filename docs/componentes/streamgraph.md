# Streamgraph

Camadas que mudam ao longo do tempo.

<!-- busca: gráfico, fluxo, camadas -->
<!-- grupo: Gráficos -->

## Uso
```tsx
import { Streamgraph } from "pingaui";

export default () => <Streamgraph label="Canais" series={[{ key: "w", label: "WhatsApp" }, { key: "e", label: "E-mail" }]} data={["Jan", "Fev", "Mar", "Abr", "Mai", "Jun"].map((d, i) => ({ key: d, label: d, axisLabel: d, values: { w: [30, 42, 51, 47, 60, 72][i], e: [22, 20, 25, 18, 16, 14][i] } }))} />;
```

## Propriedades
### StreamgraphSeries
| Propriedade | Tipo | Padrão |
|---|---|---|
| `key` | `string` | obrigatória |
| `label` | `string` | obrigatória |
| `color` | `string` | – |

### StreamgraphDatum
| Propriedade | Tipo | Padrão |
|---|---|---|
| `key` | `string` | obrigatória |
| `label` | `string` | obrigatória |
| `axisLabel` | `string` | – |
| `values` | `Record<string, number \| undefined>` | obrigatória |

### StreamgraphProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `data` | `StreamgraphDatum[]` | obrigatória |
| `series` | `StreamgraphSeries[]` | obrigatória |
| `label` | `string` | obrigatória |
| `unit` | `string` | `""` |
| `height` | `number` | `260` |
| `offset` | `"wiggle" \| "silhouette" \| "zero"` | `"wiggle"` |
| `formatValue` | `(value: number, series: StreamgraphSeries) => string` | – |
| `hiddenSeries` | `string[]` | – |
| `defaultHiddenSeries` | `string[]` | `[]` |
| `onHiddenSeriesChange` | `(hidden: string[]) => void` | – |
| `onActiveChange` | `(index: number \| null, seriesKey: string \| null) => void` | – |
| `legend` | `boolean` | `true` |
| `directLabels` | `boolean` | `true` |
| `categoryLabel` | `string` | `"Data"` |
| `emptyLabel` | `string` | `"Sem dados neste período"` |
| `ref` | `Ref<HTMLElement>` | – |
| `className` | `string` | – |

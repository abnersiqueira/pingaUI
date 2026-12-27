# BrushChart

Série longa com janela de zoom.

<!-- busca: gráfico, zoom, período -->
<!-- grupo: Gráficos -->

## Uso
```tsx
import { BrushChart } from "pingaui";

const inicio = Date.UTC(2026, 0, 1);
const dados = Array.from({ length: 120 }, (_, i) => ({ date: inicio + i * 86_400_000, value: 60 + Math.round(20 * Math.sin(i / 9) + i / 4) }));
export default () => <BrushChart label="Conversas por dia" data={dados} annotations={[{ date: inicio + 70 * 86_400_000, label: "Campanha" }]} />;
```

## Propriedades
### BrushChartDatum
| Propriedade | Tipo | Padrão |
|---|---|---|
| `date` | `Date \| number` | obrigatória |
| `value` | `number` | obrigatória |

### BrushChartAnnotation
| Propriedade | Tipo | Padrão |
|---|---|---|
| `date` | `Date \| number` | obrigatória |
| `label` | `string` | obrigatória |
| `description` | `string` | – |

### BrushChartProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `data` | `BrushChartDatum[]` | obrigatória |
| `label` | `string` | obrigatória |
| `unit` | `string` | `""` |
| `formatValue` | `(value: number) => string` | – |
| `formatTick` | `(value: number) => string` | – |
| `formatDate` | `(date: Date) => string` | – |
| `annotations` | `BrushChartAnnotation[]` | `[]` |
| `range` | `[number, number]` | – |
| `defaultRange` | `[number, number]` | – |
| `onRangeChange` | `(range: [number, number]) => void` | – |
| `minSpan` | `number` | `7 * DIA` |
| `height` | `number` | `240` |
| `overviewHeight` | `number` | `52` |
| `emptyLabel` | `string` | `"Ainda sem dados"` |
| `ref` | `Ref<HTMLElement>` | – |
| `className` | `string` | – |

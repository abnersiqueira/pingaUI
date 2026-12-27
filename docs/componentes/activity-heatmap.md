# ActivityHeatmap

Atividade por dia, em um ano.

<!-- busca: gráfico, calendário, mapa de calor -->
<!-- grupo: Gráficos -->

## Uso
```tsx
import { ActivityHeatmap } from "pingaui";

const dias = Array.from({ length: 364 }, (_, i) => ({ date: new Date(Date.UTC(2026, 0, 4 + i)).toISOString().slice(0, 10), count: (i * 7) % 11 }));
export default () => <ActivityHeatmap label="Conversas" period="2026" unit={{ one: "conversa", other: "conversas" }} days={dias} />;
```

## Propriedades
### ActivityDay
| Propriedade | Tipo | Padrão |
|---|---|---|
| `date` | `string` | obrigatória |
| `count` | `number` | obrigatória |

### ActivityHeatmapProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `days` | `ActivityDay[]` | obrigatória |
| `label` | `string` | obrigatória |
| `period` | `string` | obrigatória |
| `unit` | `{ one: string; other: string }` | – |
| `thresholds` | `[number, number, number]` | – |
| `weekStartsOn` | `0 \| 1` | `0` |
| `selectedDate` | `string \| null` | `null` |
| `onSelectDate` | `(date: string) => void` | – |
| `actions` | `ReactNode` | – |
| `locale` | `string` | `"pt-BR"` |
| `className` | `string` | – |

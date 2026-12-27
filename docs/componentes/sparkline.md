# Sparkline

Tendência em miniatura.

<!-- busca: gráfico, tendência -->
<!-- grupo: Gráficos -->

## Uso
```tsx
import { Sparkline } from "pingaui";

export default () => <Sparkline label="Conversas" value="1.284" change="+12%" data={[12, 18, 14, 22, 27, 24, 31]} />;
```

## Propriedades
### SparklineProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `data` | `number[]` | obrigatória |
| `label` | `string` | obrigatória |
| `value` | `string` | – |
| `change` | `string` | – |
| `tone` | `"accent" \| "success" \| "warning" \| "danger"` | `"accent"` |
| `width` | `number` | `160` |
| `height` | `number` | `52` |
| `labels` | `string[]` | – |
| `formatValue` | `(value: number, index: number) => string` | – |
| `area` | `boolean` | `true` |
| `interactive` | `boolean` | `true` |
| `caption` | `boolean` | `true` |

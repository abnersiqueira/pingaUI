# Gauge

Valor em um arco, com faixas.

<!-- busca: gráfico, medidor -->
<!-- grupo: Gráficos -->

## Uso
```tsx
import { Gauge } from "pingaui";

export default () => <Gauge label="Satisfação" value={82} thresholds={[{ from: 0, tone: "danger", label: "Baixa" }, { from: 70, tone: "success", label: "Boa" }]} />;
```

## Propriedades
### GaugeThreshold
| Propriedade | Tipo | Padrão |
|---|---|---|
| `from` | `number` | obrigatória |
| `tone` | `GaugeTone` | obrigatória |
| `label` | `string` | obrigatória |

### GaugeProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `value` | `number` | obrigatória |
| `min` | `number` | `0` |
| `max` | `number` | `100` |
| `label` | `string` | obrigatória |
| `detail` | `string` | – |
| `tone` | `GaugeTone` | `"accent"` |
| `thresholds` | `GaugeThreshold[]` | `[]` |

# DonutChart

Partes de um total em anel.

<!-- busca: gráfico, pizza, rosca -->
<!-- grupo: Gráficos -->

## Uso
```tsx
import { DonutChart } from "pingaui";

export default () => <DonutChart label="Canais" data={[{ key: "w", label: "WhatsApp", value: 620 }, { key: "e", label: "E-mail", value: 210 }, { key: "t", label: "Telefone", value: 90 }]} />;
```

## Propriedades
### DonutChartDatum
| Propriedade | Tipo | Padrão |
|---|---|---|
| `key` | `string` | obrigatória |
| `label` | `string` | obrigatória |
| `value` | `number` | obrigatória |
| `color` | `string` | – |

### DonutChartProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `data` | `DonutChartDatum[]` | obrigatória |
| `label` | `string` | obrigatória |
| `unit` | `string` | `""` |
| `formatValue` | `(value: number) => string` | – |
| `totalLabel` | `string` | `"Total"` |
| `size` | `number` | `208` |
| `thickness` | `number` | `24` |
| `groupBelow` | `number` | `0.04` |
| `maxSegments` | `number` | `6` |
| `otherLabel` | `string` | `"Outros"` |
| `activeKey` | `string \| null` | – |
| `defaultActiveKey` | `string \| null` | `null` |
| `onActiveChange` | `(key: string \| null) => void` | – |
| `hiddenKeys` | `string[]` | – |
| `defaultHiddenKeys` | `string[]` | `[]` |
| `onHiddenKeysChange` | `(keys: string[]) => void` | – |
| `legendAction` | `"toggle" \| "select"` | `"toggle"` |
| `legend` | `boolean` | `true` |
| `emptyLabel` | `string` | `"Ainda sem dados"` |
| `ref` | `Ref<HTMLElement>` | – |
| `className` | `string` | – |

# ScrubInput

Número que muda ao arrastar o rótulo.

<!-- busca: número, arrastar -->
<!-- grupo: Campos -->

## Uso
```tsx
import { ScrubInput } from "pingaui";

export default () => <ScrubInput label="Largura" defaultValue={320} min={0} max={1200} unit="px" />;
```

## Propriedades
### ScrubInputChangeDetails
| Propriedade | Tipo | Padrão |
|---|---|---|
| `source` | `ScrubInputSource` | obrigatória |
| `unit` | `string` | obrigatória |

### ScrubInputProps
Aceita também as de `Omit<InputHTMLAttributes<HTMLInputElement>, "value" \| "defaultValue" \| "onChange" \| "type" \| "size" \| "min" \| "max" \| "step" \| "prefix">`.

| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `ReactNode` | obrigatória |
| `value` | `number` | – |
| `defaultValue` | `number` | `0` |
| `onValueChange` | `(value: number, details: ScrubInputChangeDetails) => void` | – |
| `onValueCommit` | `(value: number, details: ScrubInputChangeDetails) => void` | – |
| `min` | `number` | `-Infinity` |
| `max` | `number` | – |
| `step` | `number` | `1` |
| `fineStep` | `number` | `step / 10` |
| `coarseStep` | `number` | `step * 10` |
| `precision` | `number` | – |
| `pixelsPerStep` | `number` | `2` |
| `wrap` | `boolean` | `false` |
| `unit` | `string` | – |
| `defaultUnit` | `string` | – |
| `units` | `readonly string[]` | – |
| `onUnitChange` | `(unit: string) => void` | – |
| `resetValue` | `number` | – |
| `track` | `boolean` | – |
| `size` | `"sm" \| "md"` | `"md"` |
| `pointerLock` | `boolean` | `true` |
| `className` | `string` | – |

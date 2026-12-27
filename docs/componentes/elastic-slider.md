# ElasticSlider

Controle deslizante que estica no limite.

<!-- busca: deslizar, brilho, volume -->
<!-- grupo: Escolhas -->

## Uso
```tsx
import { ElasticSlider } from "pingaui";

export default () => <ElasticSlider label="Brilho" defaultValue={40} />;
```

## Propriedades
### ElasticSliderMark
| Propriedade | Tipo | Padrão |
|---|---|---|
| `value` | `number` | obrigatória |
| `label` | `string` | – |

### ElasticSliderProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | obrigatória |
| `value` | `number` | – |
| `defaultValue` | `number` | – |
| `onValueChange` | `(value: number) => void` | – |
| `onValueCommit` | `(value: number) => void` | – |
| `min` | `number` | `0` |
| `max` | `number` | `100` |
| `step` | `number` | `1` |
| `largeStep` | `number` | – |
| `marks` | `(number \| ElasticSliderMark)[]` | `[]` |
| `format` | `(value: number) => string` | `escritor(step)` |
| `showValue` | `boolean` | `true` |
| `startIcon` | `ReactNode` | – |
| `endIcon` | `ReactNode` | – |
| `name` | `string` | – |
| `disabled` | `boolean` | – |
| `className` | `string` | – |

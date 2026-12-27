# RangeHistogramSlider

Faixa de valores sobre a distribuição dos dados.

<!-- busca: faixa, preço, filtro, histograma -->
<!-- grupo: Escolhas -->

## Uso
```tsx
import { RangeHistogramSlider } from "pingaui";

export default () => <RangeHistogramSlider label="Preço" data={[12, 18, 22, 25, 25, 31, 33, 38, 40, 41, 47, 52, 60, 66, 80]} defaultValue={[20, 50]} format={n => `R$ ${n}`} />;
```

## Propriedades
### RangeHistogramSliderProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | obrigatória |
| `data` | `number[]` | obrigatória |
| `value` | `[number, number]` | – |
| `defaultValue` | `[number, number]` | – |
| `onValueChange` | `(value: [number, number]) => void` | – |
| `onValueCommit` | `(value: [number, number]) => void` | – |
| `min` | `number` | – |
| `max` | `number` | – |
| `step` | `number` | `1` |
| `bins` | `number` | `32` |
| `snapToBins` | `boolean` | `true` |
| `minStepsBetweenThumbs` | `number` | `1` |
| `format` | `(value: number) => string` | `escritor(step)` |
| `thumbLabels` | `[string, string]` | `[`${label}, mínimo`, `${label}, máximo`]` |
| `name` | `string` | – |
| `disabled` | `boolean` | – |
| `className` | `string` | – |

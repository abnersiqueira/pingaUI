# RulerSlider

Valor escolhido em uma régua que corre.

<!-- busca: régua, deslizar, medida -->
<!-- grupo: Escolhas -->

## Uso
```tsx
import { RulerSlider } from "pingaui";

export default () => <RulerSlider label="Peso" defaultValue={70} min={40} max={120} unit="kg" />;
```

## Propriedades
### RulerSliderProps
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
| `majorEvery` | `number` | `10` |
| `spacing` | `number` | `10` |
| `format` | `(value: number) => string` | `escritor(step)` |
| `unit` | `string` | – |
| `name` | `string` | – |
| `disabled` | `boolean` | – |
| `className` | `string` | – |

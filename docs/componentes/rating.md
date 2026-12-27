# Rating

Nota em estrelas, com meia estrela opcional.

<!-- busca: nota, estrela, avaliação -->
<!-- grupo: Escolhas -->

## Uso
```tsx
import { Rating } from "pingaui";

export default () => <Rating label="Atendimento" defaultValue={4} />;
```

## Propriedades
### RatingProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | obrigatória |
| `value` | `number` | – |
| `defaultValue` | `number` | `0` |
| `onChange` | `(value: number) => void` | – |
| `max` | `number` | `5` |
| `readOnly` | `boolean` | `false` |
| `disabled` | `boolean` | `false` |
| `description` | `string` | – |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` |
| `className` | `string` | – |
| `allowHalf` | `boolean` | `false` |
| `allowClear` | `boolean` | `true` |
| `showValue` | `boolean` | `true` |
| `valueLabels` | `readonly string[]` | – |
| `emptyLabel` | `string` | `"Sem nota"` |
| `name` | `string` | – |

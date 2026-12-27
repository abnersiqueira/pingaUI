# NumberField

Número com botões, teclado e arraste.

<!-- busca: número, quantidade -->
<!-- grupo: Campos -->

## Uso
```tsx
import { NumberField } from "pingaui";

export default () => <NumberField label="Atendentes" defaultValue={12} min={1} max={50} suffix={n => n === 1 ? " pessoa" : " pessoas"} />;
```

Ponto e vírgula abrem as casas decimais: com `step={0.5}`, `1.5` é 1,5, e `1.250` é 1.250. Sem casas no `step`, o número é arredondado ao sair: `12,5` vira 13, e nunca 125.

## Propriedades
### NumberFieldProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | obrigatória |
| `value` | `number` | – |
| `defaultValue` | `number` | `0` |
| `onValueChange` | `(value: number) => void` | – |
| `min` | `number` | `0` |
| `max` | `number` | `Number.MAX_SAFE_INTEGER` |
| `step` | `number` | `1` |
| `largeStep` | `number` | `step * 10` |
| `description` | `string` | – |
| `disabled` | `boolean` | – |
| `id` | `string` | – |
| `prefix` | `NumberFieldAffix` | – |
| `suffix` | `NumberFieldAffix` | – |
| `scrub` | `boolean` | `false` |
| `locale` | `string` | `"pt-BR"` |
| `formatOptions` | `{ minimumFractionDigits?: number; maximumFractionDigits?: number; useGrouping?: boolean }` | – |
| `size` | `NumberFieldSize` | `"md"` |
| `limitHint` | `boolean \| ((edge: "min" \| "max", limit: number) => string)` | `true` |

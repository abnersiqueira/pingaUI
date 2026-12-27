# TimePicker

Campo de horário.

<!-- busca: hora, horário -->
<!-- grupo: Datas -->

## Uso
```tsx
import { TimePicker } from "pingaui";

export default () => <TimePicker label="Início" defaultValue="09:00" format="24h" minuteStep={15} />;
```

## Propriedades
### TimePickerProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | obrigatória |
| `value` | `string` | – |
| `defaultValue` | `string` | `"09:00"` |
| `onChange` | `(value: string) => void` | – |
| `description` | `string` | – |
| `placeholder` | `string` | `"Selecione um horário"` |
| `minuteStep` | `1 \| 5 \| 10 \| 15 \| 30` | `15` |
| `format` | `"12h" \| "24h"` | `"12h"` |
| `disabled` | `boolean` | `false` |
| `className` | `string` | – |

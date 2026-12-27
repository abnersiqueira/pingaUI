# DateRangePicker

Período com atalhos prontos.

<!-- busca: data, período, intervalo -->
<!-- grupo: Datas -->

## Uso
```tsx
import { DateRangePicker } from "pingaui";

export default () => <DateRangePicker label="Período do relatório" />;
```

## Propriedades
### DateRange
| Propriedade | Tipo | Padrão |
|---|---|---|
| `start` | `Date` | obrigatória |
| `end` | `Date` | obrigatória |

### DateRangePreset
| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | obrigatória |
| `range` | `(today: Date) => DateRange` | obrigatória |

### DateRangePickerProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `value` | `DateRange \| null` | – |
| `defaultValue` | `DateRange \| null` | `null` |
| `onChange` | `(range: DateRange) => void` | – |
| `label` | `string` | `"Período"` |
| `placeholder` | `string` | `"Selecione as datas"` |
| `presets` | `DateRangePreset[]` | `defaultDateRangePresets` |
| `minDate` | `Date` | – |
| `maxDate` | `Date` | – |
| `weekStartsOn` | `0 \| 1` | `0` |
| `locale` | `string` | `"pt-BR"` |
| `months` | `"auto" \| 1 \| 2` | `"auto"` |
| `boundary` | `() => HTMLElement \| null` | – |
| `className` | `string` | – |

## Cuidados
- Com `minDate` ou `maxDate`, o atalho que passa do limite é cortado nele, e o atalho que fica todo fora aparece desabilitado.

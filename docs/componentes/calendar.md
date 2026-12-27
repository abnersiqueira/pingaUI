# Calendar

Calendário de um mês.

<!-- busca: data, mês, dia -->
<!-- grupo: Datas -->

## Uso
```tsx
import { Calendar } from "pingaui";
import { useState } from "react";

export default function Exemplo() {
  const [dia, setDia] = useState<Date>();
  return <Calendar value={dia} onChange={setDia} showToday />;
}
```

## Propriedades
### CalendarProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `value` | `Date` | – |
| `onChange` | `(date: Date) => void` | – |
| `month` | `Date` | – |
| `onMonthChange` | `(month: Date) => void` | – |
| `minDate` | `Date` | – |
| `maxDate` | `Date` | – |
| `disabledDates` | `CalendarDateMatcher` | – |
| `locale` | `string` | `"pt-BR"` |
| `className` | `string` | – |
| `showToday` | `boolean` | `false` |

# DatePicker

Campo de data com calendário.

<!-- busca: data, calendário -->
<!-- grupo: Datas -->

## Uso
```tsx
import { DatePicker } from "pingaui";
import { useState } from "react";

export default function Exemplo() {
  const [dia, setDia] = useState<Date>();
  return <DatePicker label="Vencimento" value={dia} onChange={setDia} />;
}
```

## Propriedades
### DatePickerProps
Aceita também as de `Omit<ButtonHTMLAttributes<HTMLButtonElement>, "value" \| "onChange">`.

| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | obrigatória |
| `value` | `Date` | – |
| `onChange` | `(date: Date \| undefined) => void` | – |
| `description` | `string` | – |
| `placeholder` | `string` | `"Selecione uma data"` |
| `minDate` | `Date` | – |
| `maxDate` | `Date` | – |
| `disabledDates` | `CalendarDateMatcher` | – |
| `locale` | `string` | `"pt-BR"` |
| `format` | `Intl.DateTimeFormatOptions` | `{ month: "short", day: "numeric", year: "numeric" }` |
| `showToday` | `boolean` | – |

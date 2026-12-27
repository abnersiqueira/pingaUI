# OtpInput

Código de uso único, um dígito por casa.

<!-- busca: código, verificação, token -->
<!-- grupo: Campos -->

## Uso
```tsx
import { OtpInput } from "pingaui";
import { useState } from "react";

export default function Exemplo() {
  const [codigo, setCodigo] = useState("");
  return <OtpInput label="Código de verificação" value={codigo} onChange={setCodigo} />;
}
```

## Propriedades
### OtpInputProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `length` | `number` | `6` |
| `value` | `string` | `""` |
| `onChange` | `(value: string) => void` | – |
| `label` | `string` | obrigatória |
| `description` | `string` | – |
| `error` | `string` | – |
| `autoFocus` | `boolean` | `false` |
| `disabled` | `boolean` | `false` |
| `inputMode` | `"numeric" \| "text"` | `"numeric"` |
| `className` | `string` | – |

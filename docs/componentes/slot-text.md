# SlotText

Texto que gira como um caça-níqueis.

<!-- busca: animação, número -->
<!-- grupo: Texto -->

## Uso
```tsx
import { Button, SlotText } from "pingaui";
import { useState } from "react";

export default function Exemplo() {
  const [n, setN] = useState(12480);
  return <div style={{ display: "grid", gap: 16, justifyItems: "center", fontSize: 32 }}><SlotText value={n} announce /><Button variant="secondary" onClick={() => setN(n + 1375)}>Girar</Button></div>;
}
```

## Propriedades
### SlotTextProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `value` | `string \| number` | obrigatória |
| `format` | `(value: number) => string` | – |
| `duration` | `number` | `0.9` |
| `stagger` | `number` | `0.07` |
| `spins` | `number` | `1` |
| `align` | `"start" \| "end"` | `typeof value === "number" ? "end" : "start"` |
| `announce` | `boolean` | `false` |
| `className` | `string` | – |
| `style` | `CSSProperties` | – |

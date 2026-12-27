# AnimatedCounter

Número que rola até o valor novo.

<!-- busca: contador, número -->
<!-- grupo: Dados -->

## Uso
```tsx
import { AnimatedCounter, Button } from "pingaui";
import { useState } from "react";

export default function Exemplo() {
  const [n, setN] = useState(1280);
  return <div style={{ display: "flex", alignItems: "center", gap: 24 }}><AnimatedCounter value={n} label="Conversas" /><Button variant="secondary" onClick={() => setN(n + 137)}>Somar</Button></div>;
}
```

## Propriedades
### AnimatedCounterProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `value` | `number` | obrigatória |
| `label` | `string` | – |
| `prefix` | `string` | `""` |
| `suffix` | `string` | `""` |
| `decimals` | `number` | `0` |
| `animateOnView` | `boolean` | `false` |
| `locale` | `string` | `"pt-BR"` |
| `transition` | `{ duration?: number; [opcao: string]: unknown }` | – |

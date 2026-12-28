# BillingToggle

Alterna mensal e anual, com o total cobrado e a economia junto do preço.

<!-- busca: cobrança, preço, anual -->
<!-- grupo: Escolhas -->

## Uso
```tsx
import { BillingPrice, BillingToggle } from "pingaui";
import { useState } from "react";

export default function Exemplo() {
  const [periodo, setPeriodo] = useState("monthly"), anual = periodo === "yearly";
  return (
    <div style={{ display: "grid", gap: 16, justifyItems: "start" }}>
      <BillingToggle value={periodo} onValueChange={setPeriodo} />
      <BillingPrice amount={anual ? 239 : 299} was={anual ? 299 : undefined} period="por mês" note={anual ? "R$ 2.868 cobrados uma vez por ano, R$ 720 a menos" : "Cobrado todo mês. No anual, R$ 720 a menos por ano"} />
    </div>
  );
}
```

O `BillingToggle` só diz o período, e um só pode comandar vários planos. Em cada `BillingPrice`, `was` mostra o preço de antes e `note` diz quanto será cobrado de uma vez. Para pôr a economia no controle, use `badge` na opção.

## Propriedades
### BillingToggleOption
| Propriedade | Tipo | Padrão |
|---|---|---|
| `value` | `string` | obrigatória |
| `label` | `string` | obrigatória |
| `badge` | `string` | – |
| `activeBadge` | `string` | – |

### BillingToggleProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `value` | `string` | obrigatória |
| `onValueChange` | `(value: string) => void` | obrigatória |
| `options` | `BillingToggleOption[]` | – |
| `label` | `string` | `"Período de cobrança"` |
| `size` | `"md" \| "lg"` | `"md"` |
| `className` | `string` | – |

### BillingPriceProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `amount` | `number` | obrigatória |
| `currency` | `string` | `"R$"` |
| `period` | `string` | – |
| `was` | `number` | – |
| `decimals` | `number` | `0` |
| `note` | `string` | – |
| `className` | `string` | – |

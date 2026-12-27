# BillingToggle

Alterna mensal e anual, com preço que rola.

<!-- busca: cobrança, preço, anual -->
<!-- grupo: Escolhas -->

## Uso
```tsx
import { BillingPrice, BillingToggle } from "pingaui";
import { useState } from "react";

export default function Exemplo() {
  const [periodo, setPeriodo] = useState("monthly");
  return (
    <div style={{ display: "grid", gap: 16, justifyItems: "center" }}>
      <BillingToggle value={periodo} onValueChange={setPeriodo} />
      <BillingPrice amount={periodo === "monthly" ? 299 : 239} period="por mês" />
    </div>
  );
}
```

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
| `className` | `string` | – |

# ChipGroup

Opções em pastilhas, uma ou várias.

<!-- busca: pastilha, filtro -->
<!-- grupo: Escolhas -->

## Uso
```tsx
import { ChipGroup } from "pingaui";
import { useState } from "react";

export default function Exemplo() {
  const [canais, setCanais] = useState(["whatsapp"]);
  return <ChipGroup label="Canais" multiple value={canais} onValueChange={setCanais} options={[{ value: "whatsapp", label: "WhatsApp" }, { value: "email", label: "E-mail" }, { value: "telefone", label: "Telefone" }]} />;
}
```

## Propriedades
### ChipOption
| Propriedade | Tipo | Padrão |
|---|---|---|
| `value` | `string` | obrigatória |
| `label` | `string` | obrigatória |

### ChipGroupProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `options` | `ChipOption[]` | obrigatória |
| `value` | `string[]` | obrigatória |
| `onValueChange` | `(value: string[]) => void` | obrigatória |
| `label` | `string` | obrigatória |
| `multiple` | `boolean` | `true` |
| `maxVisible` | `number` | – |
| `className` | `string` | – |

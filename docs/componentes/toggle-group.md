# ToggleGroup

Botões que ficam pressionados, um ou vários.

<!-- busca: alternar, barra -->
<!-- grupo: Escolhas -->

## Uso
```tsx
import { ToggleGroup, ToggleGroupItem } from "pingaui";
import { Bold, Italic } from "lucide-react";

export default () => (
  <div>
  <ToggleGroup type="multiple" label="Estilo" defaultValue={["negrito"]}>
    <ToggleGroupItem value="negrito" label="Negrito"><Bold size={16} /></ToggleGroupItem>
    <ToggleGroupItem value="italico" label="Itálico"><Italic size={16} /></ToggleGroupItem>
  </ToggleGroup>
  </div>
);
```

## Propriedades
### ToggleGroupSingleProps
Aceita também as de `ToggleGroupBase`.

| Propriedade | Tipo | Padrão |
|---|---|---|
| `type` | `"single"` | – |
| `value` | `string \| null` | – |
| `defaultValue` | `string \| null` | – |
| `onValueChange` | `(value: string) => void` | – |

### ToggleGroupMultipleProps
Aceita também as de `ToggleGroupBase`.

| Propriedade | Tipo | Padrão |
|---|---|---|
| `type` | `"multiple"` | obrigatória |
| `value` | `readonly string[]` | – |
| `defaultValue` | `readonly string[]` | – |
| `onValueChange` | `(value: string[]) => void` | – |

### ToggleGroupItemProps
Aceita também as de `Omit<ButtonHTMLAttributes<HTMLButtonElement>, "value" \| "type">`.

| Propriedade | Tipo | Padrão |
|---|---|---|
| `value` | `string` | obrigatória |
| `label` | `string` | – |
| `children` | `ReactNode` | obrigatória |

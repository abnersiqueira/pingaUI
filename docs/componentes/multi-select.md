# MultiSelect

Lista de opções com vários valores.

<!-- busca: seletor, vários -->
<!-- grupo: Escolhas -->

## Uso
```tsx
import { MultiSelect } from "pingaui";

export default () => <MultiSelect label="Setores" options={["Suporte", "Vendas", "Financeiro"].map(s => ({ value: s, label: s }))} defaultValue={["Suporte"]} />;
```

## Propriedades
### MultiSelectOption
| Propriedade | Tipo | Padrão |
|---|---|---|
| `value` | `string` | obrigatória |
| `label` | `string` | obrigatória |
| `disabled` | `boolean` | – |

### MultiSelectProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | obrigatória |
| `options` | `MultiSelectOption[]` | obrigatória |
| `value` | `string[]` | – |
| `defaultValue` | `string[]` | – |
| `onValueChange` | `(value: string[]) => void` | – |
| `placeholder` | `string` | `"Selecione opções"` |
| `description` | `string` | – |
| `maxVisible` | `number` | `2` |
| `disabled` | `boolean` | `false` |
| `className` | `string` | – |

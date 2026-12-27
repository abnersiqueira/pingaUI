# RadioCards

Uma escolha entre cartões.

<!-- busca: opção, plano, cartão -->
<!-- grupo: Escolhas -->

## Uso
```tsx
import { RadioCards } from "pingaui";

export default () => <RadioCards aria-label="Plano" defaultValue="equipe" options={[{ value: "inicial", label: "Inicial", description: "Até 3 atendentes", meta: "R$ 99" }, { value: "equipe", label: "Equipe", description: "Até 20 atendentes", meta: "R$ 299" }]} />;
```

## Propriedades
### RadioCardOption
| Propriedade | Tipo | Padrão |
|---|---|---|
| `value` | `string` | obrigatória |
| `label` | `ReactNode` | obrigatória |
| `description` | `ReactNode` | – |
| `meta` | `ReactNode` | – |
| `icon` | `ReactNode` | – |
| `disabled` | `boolean` | – |
| `disabledReason` | `ReactNode` | – |

### RadioCardsProps
Aceita também as de `Omit<HTMLAttributes<HTMLDivElement>, "onChange" \| "defaultValue">`.

| Propriedade | Tipo | Padrão |
|---|---|---|
| `options` | `RadioCardOption[]` | obrigatória |
| `value` | `string \| null` | – |
| `defaultValue` | `string \| null` | `null` |
| `onValueChange` | `(value: string) => void` | – |
| `layout` | `"grid" \| "list"` | `"grid"` |
| `minColumnWidth` | `number` | `180` |
| `name` | `string` | – |
| `required` | `boolean` | – |
| `disabled` | `boolean` | `false` |

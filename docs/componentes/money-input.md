# MoneyInput

Valor em dinheiro com troca de moeda. O valor é um inteiro em centavos: 150000 é R$ 1.500,00.

<!-- busca: dinheiro, preço, valor, real -->
<!-- grupo: Campos -->

## Uso
```tsx
import { MoneyInput } from "pingaui";

export default () => <MoneyInput label="Valor da proposta" defaultValue={150000} />;
```

Ponto também abre os centavos: `12.50` é R$ 12,50, e `1.250` é R$ 1.250,00, porque o terceiro número diz que o ponto era de milhar. O mesmo vale para o que é colado. Um valor negativo que vem do sistema aparece, pode ser editado e é enviado com o sinal; digitar ou colar um negativo não muda o campo.

## Propriedades
### MoneyInputDetails
| Propriedade | Tipo | Padrão |
|---|---|---|
| `currency` | `string` | obrigatória |
| `major` | `number \| null` | obrigatória |
| `formatted` | `string` | obrigatória |

### MoneyInputProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | obrigatória |
| `hideLabel` | `boolean` | `false` |
| `value` | `number \| null` | – |
| `defaultValue` | `number \| null` | `null` |
| `onValueChange` | `(value: number \| null, details: MoneyInputDetails) => void` | – |
| `currency` | `string` | – |
| `defaultCurrency` | `string` | `"BRL"` |
| `onCurrencyChange` | `(currency: string) => void` | – |
| `currencies` | `string[]` | – |
| `min` | `number` | – |
| `max` | `number` | – |
| `quickAdd` | `number[]` | `[10, 50, 100]` |
| `step` | `number` | – |
| `locale` | `string` | `"pt-BR"` |
| `description` | `string` | – |
| `error` | `string` | – |
| `disabled` | `boolean` | `false` |
| `name` | `string` | – |
| `id` | `string` | – |
| `className` | `string` | – |
| `onBlur` | `(event: FocusEvent<HTMLInputElement>) => void` | – |

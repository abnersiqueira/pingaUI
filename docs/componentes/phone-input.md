# PhoneInput

Telefone com escolha de país e formato automático.

<!-- busca: telefone, celular, país -->
<!-- grupo: Campos -->

## Uso
```tsx
import { PhoneInput } from "pingaui";

export default () => <PhoneInput label="Telefone" preferredCountries={["BR", "PT"]} />;
```

## Propriedades
### PhoneCountry
| Propriedade | Tipo | Padrão |
|---|---|---|
| `iso` | `string` | obrigatória |
| `name` | `string` | obrigatória |
| `dial` | `string` | obrigatória |
| `patterns` | `string[]` | obrigatória |
| `trunk` | `string` | obrigatória |
| `example` | `string` | obrigatória |
| `areaCodes` | `string[]` | – |

### PhoneInputDetails
| Propriedade | Tipo | Padrão |
|---|---|---|
| `country` | `PhoneCountry` | obrigatória |
| `formatted` | `string` | obrigatória |
| `status` | `PhoneStatus` | obrigatória |
| `valid` | `boolean` | obrigatória |

### PhoneInputProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | obrigatória |
| `hideLabel` | `boolean` | `false` |
| `value` | `string` | – |
| `defaultValue` | `string` | `""` |
| `onValueChange` | `(value: string, details: PhoneInputDetails) => void` | – |
| `country` | `string` | – |
| `defaultCountry` | `string` | `"BR"` |
| `onCountryChange` | `(iso: string) => void` | – |
| `countries` | `string[]` | – |
| `preferredCountries` | `string[]` | `["US", "CA", "GB"]` |
| `description` | `string` | – |
| `error` | `string` | – |
| `validate` | `boolean` | `true` |
| `disabled` | `boolean` | `false` |
| `required` | `boolean` | – |
| `name` | `string` | – |
| `id` | `string` | – |
| `className` | `string` | – |
| `onBlur` | `(event: FocusEvent<HTMLInputElement>) => void` | – |

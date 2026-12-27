# PasswordStrength

Senha com força e requisitos ao vivo.

<!-- busca: senha, segurança -->
<!-- grupo: Campos -->

## Uso
```tsx
import { PasswordStrength } from "pingaui";

export default () => <PasswordStrength label="Nova senha" defaultValue="Pinga2026" />;
```

## Propriedades
### PasswordRule
| Propriedade | Tipo | Padrão |
|---|---|---|
| `id` | `string` | obrigatória |
| `label` | `string` | obrigatória |
| `test` | `(password: string) => boolean` | obrigatória |
| `remaining` | `(password: string) => number` | – |

### PasswordStrengthResult
| Propriedade | Tipo | Padrão |
|---|---|---|
| `level` | `0 \| 1 \| 2 \| 3 \| 4` | obrigatória |
| `label` | `string` | obrigatória |
| `met` | `string[]` | obrigatória |
| `short` | `boolean` | – |

### PasswordStrengthLevels
| Propriedade | Tipo | Padrão |
|---|---|---|
| `tooShort` | `string` | obrigatória |
| `weak` | `string` | obrigatória |
| `fair` | `string` | obrigatória |
| `good` | `string` | obrigatória |
| `strong` | `string` | obrigatória |

### PasswordStrengthMessages
| Propriedade | Tipo | Padrão |
|---|---|---|
| `levels` | `PasswordStrengthLevels` | obrigatória |
| `showPassword` | `string` | obrigatória |
| `hidePassword` | `string` | – |
| `meterLabel` | `string` | obrigatória |
| `noPassword` | `string` | obrigatória |
| `rulesLabel` | `string` | obrigatória |
| `ruleMet` | `string` | obrigatória |
| `ruleNotMet` | `string` | obrigatória |
| `remainingPrefix` | `string` | obrigatória |
| `remainingSuffix` | `string` | obrigatória |
| `summary` | `(result: { label: string; met: number; total: number }) => string` | obrigatória |

### PasswordStrengthProps
Aceita também as de `Omit<InputHTMLAttributes<HTMLInputElement>, "type" \| "value" \| "defaultValue" \| "children">`.

| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | obrigatória |
| `value` | `string` | – |
| `defaultValue` | `string` | `""` |
| `onValueChange` | `(value: string, strength: PasswordStrengthResult) => void` | – |
| `rules` | `PasswordRule[]` | `defaultPasswordRules` |
| `error` | `string` | – |
| `revealed` | `boolean` | – |
| `onRevealedChange` | `(revealed: boolean) => void` | – |
| `messages` | `PasswordStrengthMessagesInput` | – |
| `shortLength` | `number` | – |
| `countCharacters` | `(password: string) => number` | – |

### PasswordRuleLabels
| Propriedade | Tipo | Padrão |
|---|---|---|
| `length` | `(minLength: number) => string` | obrigatória |
| `case` | `string` | obrigatória |
| `number` | `string` | obrigatória |
| `symbol` | `string` | obrigatória |

### PasswordRuleOptions
| Propriedade | Tipo | Padrão |
|---|---|---|
| `minLength` | `number` | `12` |
| `labels` | `Partial<PasswordRuleLabels>` | – |
| `countCharacters` | `(password: string) => number` | `countCodePoints` |

### EstimateStrengthOptions
| Propriedade | Tipo | Padrão |
|---|---|---|
| `shortLength` | `number` | – |
| `levels` | `Partial<PasswordStrengthLevels>` | – |
| `countCharacters` | `(password: string) => number` | – |

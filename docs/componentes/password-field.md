# PasswordField

Senha com botão de mostrar.

<!-- busca: senha, campo -->
<!-- grupo: Campos -->

## Uso
```tsx
import { PasswordField } from "pingaui";

export default () => <PasswordField label="Senha" />;
```

## Propriedades
### PasswordFieldMessages
| Propriedade | Tipo | Padrão |
|---|---|---|
| `showPassword` | `string` | obrigatória |
| `hidePassword` | `string` | obrigatória |

### PasswordFieldProps
Aceita também as de `Omit<InputHTMLAttributes<HTMLInputElement>, "type">`.

| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | obrigatória |
| `description` | `string` | – |
| `messages` | `Partial<PasswordFieldMessages>` | – |

# SignupForm

Cadastro com força de senha.

<!-- busca: cadastro, criar conta -->
<!-- grupo: Blocos -->

## Uso
```tsx
import { SignupForm } from "pingaui";

export default () => <SignupForm />;
```

## Propriedades
### SignupDetails
| Propriedade | Tipo | Padrão |
|---|---|---|
| `name` | `string` | obrigatória |
| `email` | `string` | obrigatória |
| `password` | `string` | obrigatória |
| `productUpdates` | `boolean` | obrigatória |

### SignupFormProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `onSubmit` | `(details: SignupDetails) => void \| Promise<void>` | – |
| `serverError` | `string \| null` | – |
| `onProvider` | `(provider: Provider) => void \| Promise<void>` | – |
| `termsHref` | `string` | – |
| `privacyHref` | `string` | – |
| `signInHref` | `string` | – |

## Cuidados
- `onProvider` só leva ao provedor. O botão espera a promessa e o cadastro continua na tela: quem confirma a conta é o seu sistema, na volta. Se a promessa falhar, o erro aparece.
- Sem `onSubmit` e sem `onProvider`, o formulário só demonstra, com dados de exemplo.
- Passe `termsHref`, `privacyHref` e `signInHref` no sistema de verdade. Sem o endereço, os termos e a privacidade ficam em texto comum e “Já tem conta?” não aparece.

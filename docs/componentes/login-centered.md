# LoginCentered

Entrada com chave de acesso, código ou provedor. O código é simulado.

<!-- busca: login, entrar, senha -->
<!-- grupo: Blocos -->

## Uso
```tsx
import { LoginCentered } from "pingaui";

export default () => <LoginCentered />;
```

## Propriedades
### LoginCenteredProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `demoCode` | `string` | `"482913"` |
| `fullScreen` | `boolean` | `false` |
| `demoEmail` | `string` | `"ana@exemplo.com.br"` |
| `termsHref` | `string` | `"#terms"` |
| `privacyHref` | `string` | `"#privacy"` |
| `onSignIn` | `(email: string, method: LoginMethod, mode: Mode) => void` | – |
| `className` | `string` | – |

## Cuidados
- Só demonstração: ele não autentica ninguém. A chave, o provedor e o código (`demoCode`) são conferidos no próprio navegador. Não use como tela de entrada de um sistema.

# PhoneField

Telefone com DDD, do Brasil ou de fora. O sistema recebe o número com o código do país.

<!-- busca: telefone, celular, whatsapp, ddd, contato, máscara -->
<!-- grupo: Campos -->

## Quando usar
- Telefone ou WhatsApp de um contato, quase sempre do Brasil.

## Quando não usar
- Lista de países para escolher: use [PhoneInput](phone-input.md).
- 0800, 4004 e números sem DDD: use [Field](field.md).
- Mostrar um telefone em texto ou tabela: use `formatPhone`.

## Uso
```tsx
import { PhoneField } from "pingaui";

<PhoneField label="WhatsApp" name="telefone" />
```

Sem `+`, o número é do Brasil. Com `+` ou `00` na frente, vale o código do país: `+351 912345678`. O `+55` pode ser digitado e sai ao deixar o campo.

## Conferência
No Brasil, é válido com DDD existente e 9 números começando em 9, ou 8 começando de 2 a 9. De fora, com código de país existente e 8 a 15 números. Celular de 8 números, que o WhatsApp ainda usa, vale quando é colado ou vem do sistema; digitado, o campo avisa, porque quase sempre faltou um. Fora do campo, use `isValidPhone`.

- A mensagem só abre ao sair do campo, e some quando o valor fica certo, vazio ou muda por fora.
- Vazio não é erro. Em campo opcional, teste o vazio antes: `details.valid` é `false` nele.
- `error` do sistema vence a mensagem própria.
- A conferência não bloqueia o envio. O sistema decide, e o servidor também confere.

## Propriedades
Aceita também o que o [Field](field.md) aceita (`help`, `error`, `requiredLabel`, atributos de `<input>`), menos `type`, `min`, `max`, `minLength`, `maxLength`, `pattern` e `onChange`. O `ref` aponta para o `<input>` visível.

| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `label` | `ReactNode` | obrigatória | rótulo do campo |
| `value` | `string \| null` | – | valor controlado |
| `defaultValue` | `string \| null` | – | valor inicial, sem controle |
| `onValueChange` | `(value: string, details: FormattedDetails) => void` | – | a cada mudança feita pela pessoa. `details` traz `formatted`, como na tela, e `valid` |
| `invalidMessage` | `string \| false` | `"Telefone inválido. Confira o DDD e o número."` | mensagem da conferência própria. `false` tira o texto, a borda e o `aria-invalid`; `details.valid` continua |
| `loading` | `boolean` | `false` | mostra o indicador no fim do campo |
| `loadingLabel` | `string` | `"Consultando…"` | o que o leitor de tela ouve na espera |

## Estados
| Estado | O que acontece |
|---|---|
| campo cheio | a tecla é recusada, e o campo dá um tranco curto |
| `error` | borda e mensagem em vermelho, como no Field |
| `loading` | indicador no fim do campo, depois de 150 ms |
| `disabled` | esmaecido, não recebe foco nem vai no formulário |
| `readOnly` | dá para focar e copiar; a mensagem própria não abre |

## Formulários
- Com `name`, o `FormData` leva o valor limpo (`"5511987654321"`).
- No react-hook-form, use `Controller`, com `value` e `onValueChange`. O `register` leria o texto formatado, e por isso não compila.
- Um envio feito antes de o JavaScript carregar leva o texto como foi escrito. O servidor deve conferir.

## Limites
- Em `value`, um texto só com algarismos já traz o código do país: `"11987654321"` seria dos Estados Unidos. Passe uma base antiga, sem o 55, por `parsePhone` antes.
- 0800, 0300 e 4004 ficam como foram digitados e são inválidos.
- 55 + DDD de 91 a 99 + telefone fixo, digitado sem `+`, fica inválido, porque se confunde com um celular do DDD 55. Com `+55` ou colado, entra.

## Teclado
| Tecla | O que faz |
|---|---|
| Tab | entra e sai do campo; ao sair, abre a mensagem na hora |
| Backspace e Delete | sobre um separador, apagam o número ao lado |

## Acessibilidade
- O celular mostra o teclado de telefone, e o navegador oferece o número da pessoa (`autoComplete="tel"`).
- A mensagem própria e o `loadingLabel` são escritos em uma região `role="status"`, sem tirar o foco.
- Com "reduzir movimento", em vez do tranco, a borda muda de cor por um instante.
- Em tela de toque, o texto tem 16 px, para o celular não ampliar a página.

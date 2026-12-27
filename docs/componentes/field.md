# Field

Campo de texto com rótulo, ajuda e erro.

<!-- busca: campo, input, texto, formulário -->
<!-- grupo: Campos -->

## Quando usar
- Entrada de texto curta em um formulário.

## Quando não usar
- Texto com formato próprio: use [CpfField](cpf-field.md), [CnpjField](cnpj-field.md), [CepField](cep-field.md), [PhoneField](phone-field.md) ou [MoneyField](money-field.md).
- Escolha entre opções: use [Select](select.md) ou [Combobox](combobox.md).

## Uso
```tsx
import { Field } from "pingaui";

<Field label="Nome" name="nome" help="Como aparece no contrato" />
```

Funciona com `FormData` e com `register` do react-hook-form. A validação é do sistema: passe a mensagem em `error`.

## Propriedades
Aceita também os atributos de `<input>`. O `ref` aponta para o `<input>`; o `className` vai no contêiner, que inclui rótulo, ajuda e erro.

| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `label` | `ReactNode` | obrigatória | rótulo do campo |
| `help` | `ReactNode` | – | texto de apoio |
| `error` | `ReactNode` | – | mensagem de erro; marca o campo como inválido |
| `requiredLabel` | `string` | `"(obrigatório)"` | marca visível ao lado do rótulo quando há `required`; vazia, não aparece |

## Estados
| Estado | O que acontece |
|---|---|
| `error` | borda e mensagem em vermelho. A mensagem entra no lugar da ajuda; se a ajuda não é só texto, como um link, ela fica e a mensagem abre abaixo. Sem ajuda, a mensagem abre espaço embaixo do campo |
| `disabled` | esmaecido, não recebe foco nem vai no formulário |
| `readOnly` | fundo diferente; dá para focar e copiar |

## Teclado
| Tecla | O que faz |
|---|---|
| Tab | entra e sai do campo |

## Acessibilidade
- A marca de obrigatório não entra no nome do campo. Em testes, procure por `getByRole("textbox", { name })`.
- O rótulo é ligado ao campo: clicar nele leva o foco.
- `error` marca `aria-invalid` e é lido junto da ajuda, mesmo quando ocupa o lugar dela.
- Com "reduzir movimento", a mensagem só esmaece.
- Em tela de toque, o texto tem 16 px, para o celular não ampliar a página.

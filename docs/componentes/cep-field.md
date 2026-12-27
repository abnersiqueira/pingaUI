# CepField

CEP com traço, pronto para buscar o endereço.

<!-- busca: cep, endereço, cadastro, máscara -->
<!-- grupo: Campos -->

## Quando usar
- CEP em cadastro de endereço, com ou sem busca.

## Quando não usar
- Mostrar um CEP em texto ou tabela: use `formatCep`.

## Uso
```tsx
import { CepField } from "pingaui";

<CepField label="CEP" name="cep" />
```

A consulta é do sistema: comece quando `details.valid` for `true`, ligue `loading` e anuncie o fim em uma região `role="status"`, como no exemplo da busca.

## Conferência
É válido com 8 números, não só zeros. Só o tamanho é conferido, e por isso não há visto. Fora do campo, use `isValidCep`.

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
| `invalidMessage` | `string \| false` | `"CEP inválido. São 8 números."` | mensagem da conferência própria. `false` tira o texto, a borda e o `aria-invalid`; `details.valid` continua |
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
- Com `name`, o `FormData` leva o valor limpo (`"01310100"`).
- No react-hook-form, use `Controller`, com `value` e `onValueChange`. O `register` leria o texto formatado, e por isso não compila.
- Um envio feito antes de o JavaScript carregar leva o texto como foi escrito. O servidor deve conferir.

## Teclado
| Tecla | O que faz |
|---|---|
| Tab | entra e sai do campo; ao sair, abre a mensagem na hora |
| Backspace e Delete | sobre um separador, apagam o número ao lado |

## Acessibilidade
- A mensagem própria e o `loadingLabel` são escritos em uma região `role="status"`, sem tirar o foco.
- Com "reduzir movimento", em vez do tranco, a borda muda de cor por um instante.
- Em tela de toque, o texto tem 16 px, para o celular não ampliar a página.

# CnpjField

CNPJ com letras e números, no formato novo da Receita e no antigo.

<!-- busca: cnpj, empresa, documento, cadastro, máscara -->
<!-- grupo: Campos -->

## Quando usar
- CNPJ em cadastro ou cobrança.
- Consulta da empresa pelo CNPJ, com `loading` enquanto o sistema busca.

## Quando não usar
- CPF ou CNPJ no mesmo lugar: pergunte o tipo antes e mostre o campo dele.
- Mostrar um CNPJ em texto ou tabela: use `formatCnpj`.

## Uso
```tsx
import { CnpjField } from "pingaui";

<CnpjField label="CNPJ" name="cnpj" />
```

Minúscula vira maiúscula. Pode colar com ou sem pontuação, e também com texto em volta: de "CNPJ nº 11.222.333/0001-81" entra só o CNPJ.

## Conferência
É válido com 12 letras ou números e 2 números, não só zeros, e os dígitos verificadores certos. Não diz se o CNPJ existe na Receita. Fora do campo, use `isValidCnpj`.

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
| `invalidMessage` | `string \| false` | `"CNPJ inválido. Confira letras e números."` | mensagem da conferência própria. `false` tira o texto, a borda e o `aria-invalid`; `details.valid` continua |
| `loading` | `boolean` | `false` | mostra o indicador no fim do campo |
| `loadingLabel` | `string` | `"Consultando…"` | o que o leitor de tela ouve na espera |

## Estados
| Estado | O que acontece |
|---|---|
| campo cheio | a tecla é recusada, e o campo dá um tranco curto |
| dígitos certos | um visto se desenha no fim do campo |
| `error` | borda e mensagem em vermelho, como no Field |
| `loading` | indicador no fim do campo, depois de 150 ms |
| `disabled` | esmaecido, não recebe foco nem vai no formulário |
| `readOnly` | dá para focar e copiar; a mensagem própria não abre |

## Formulários
- Com `name`, o `FormData` leva o valor limpo (`"12ABC34501DE35"`).
- No react-hook-form, use `Controller`, com `value` e `onValueChange`. O `register` leria o texto formatado, e por isso não compila.
- Um envio feito antes de o JavaScript carregar leva o texto como foi escrito. O servidor deve conferir.

## Teclado
| Tecla | O que faz |
|---|---|
| Tab | entra e sai do campo; ao sair, abre a mensagem na hora |
| Backspace e Delete | sobre um separador, apagam o número ao lado |

## Acessibilidade
- O celular mostra o teclado de texto, em maiúsculas e sem correção.
- A mensagem própria e o `loadingLabel` são escritos em uma região `role="status"`, sem tirar o foco.
- Com "reduzir movimento", em vez do tranco, a borda muda de cor por um instante.
- Em tela de toque, o texto tem 16 px, para o celular não ampliar a página.

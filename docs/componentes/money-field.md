# MoneyField

Valor em reais, digitado como se escreve: 1500 é R$ 1.500.

<!-- busca: dinheiro, real, reais, preço, valor, cobrança, máscara -->
<!-- grupo: Campos -->

## Quando usar
- Preço, cobrança, meta ou limite em R$.

## Quando não usar
- Outra moeda, mínimo e máximo ou botões de soma: use [MoneyInput](money-input.md). Atenção: nele o valor é em centavos; aqui, em reais.
- Mostrar um valor em texto ou tabela: use `formatMoney`.

## Uso
```tsx
import { MoneyField } from "pingaui";

<MoneyField label="Valor da mensalidade" name="valor" />
```

Os pontos de milhar entram sozinhos, e os centavos se completam ao sair. Ponto também abre os centavos: `1.50` é R$ 1,50, e `1.500` é R$ 1.500. O valor vazio é `null`, que não é zero.

## Propriedades
Aceita também o que o [Field](field.md) aceita (`help`, `error`, `requiredLabel`, atributos de `<input>`), menos `type`, `min`, `max`, `minLength`, `maxLength`, `pattern` e `onChange`. O `ref` aponta para o `<input>` visível.

| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `label` | `ReactNode` | obrigatória | rótulo do campo |
| `value` | `number \| null` | – | valor controlado |
| `defaultValue` | `number \| null` | – | valor inicial, sem controle |
| `onValueChange` | `(value: number \| null, details: MoneyDetails) => void` | – | a cada mudança feita pela pessoa. `details` traz `formatted`, com `R$`, e `cents`, inteiro, para quem soma |
| `loading` | `boolean` | `false` | mostra o indicador no fim do campo |
| `loadingLabel` | `string` | `"Consultando…"` | o que o leitor de tela ouve na espera |

## Estados
| Estado | O que acontece |
|---|---|
| campo cheio | a tecla é recusada, e o campo dá um tranco curto |
| colar o que não é um valor só | negativo, `5 mil`, `10%`, dois valores ou acima do limite não mudam o campo, que dá o tranco |
| `error` | borda e mensagem em vermelho, como no Field |
| `loading` | indicador no fim do campo, depois de 150 ms |
| `disabled` | esmaecido, não recebe foco nem vai no formulário |
| `readOnly` | dá para focar e copiar; a mensagem própria não abre |

## Formulários
- Com `name`, o `FormData` leva o valor limpo (`"1500.00"`).
- No react-hook-form, use `Controller`, com `value` e `onValueChange`. O `register` leria o texto formatado, e por isso não compila.
- Um envio feito antes de o JavaScript carregar leva o texto como foi escrito. O servidor deve conferir.

## Limites
- Até 12 números antes da vírgula. Não há como digitar valor negativo; um que venha do sistema aparece e é enviado inteiro.
- Mais de duas casas arredondam, com o meio centavo para longe do zero.
- Para somar, use `details.cents`: somar reais com vírgula acumula erro.

## Teclado
| Tecla | O que faz |
|---|---|
| Tab | entra e sai do campo; ao sair, abre a mensagem na hora |
| Backspace e Delete | sobre um separador, apagam o número ao lado |

## Acessibilidade
- `R$` fica fixo antes do número e é lido na descrição do campo.
- A mensagem própria e o `loadingLabel` são escritos em uma região `role="status"`, sem tirar o foco.
- Com "reduzir movimento", em vez do tranco, a borda muda de cor por um instante.
- Em tela de toque, o texto tem 16 px, para o celular não ampliar a página.

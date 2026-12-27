# WaterfallChart

Como um valor inicial vira o final, somando e subtraindo partes.

<!-- busca: gráfico, cascata, ponte, waterfall, receita recorrente, mrr, variação, dre -->
<!-- peso: WaterfallChart 6 -->
<!-- grupo: Gráficos -->

## Quando usar
- Explicar uma diferença: a receita de um mês para o outro, do faturamento ao lucro, o saldo do caixa.
- De 2 a 24 partes que se somam.

## Quando não usar
- Comparar valores que não se somam: use [BarChart](bar-chart.md).
- Mostrar a evolução no tempo: use [LineChart](line-chart.md).
- Só a divisão de um total: use [DonutChart](donut-chart.md).

## Uso
```tsx
import { WaterfallChart } from "pingaui";

<WaterfallChart
  label="Receita recorrente"
  steps={[
    { id: "nov", label: "Novembro", value: 48, total: true },
    { id: "novas", label: "Novas", value: 21.4 },
    { id: "saidas", label: "Saídas", value: -7.6 },
    { id: "dez", label: "Dezembro", total: true },
  ]}
  formatValue={v => `R$ ${v.toLocaleString("pt-BR")} mil`}
/>
```

Uma parte com `total` é uma barra que parte do eixo: o começo, um subtotal ou o fim. Sem `value`, ela vale a soma até ali. Com `value`, vale o informado, e as próximas partem dele. Se os dois não baterem, o gráfico mostra o informado e avisa no console, em desenvolvimento.

## Propriedades
### WaterfallStep
| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `id` | `string` | obrigatória | identificador |
| `label` | `string` | obrigatória | nome da parte |
| `value` | `number \| null` | – | quanto soma ou subtrai. Vazio em uma parte comum é "sem valor", e não zero |
| `total` | `boolean` | `false` | começo, subtotal ou fim |
| `detail` | `string` | "de X para Y" | frase da leitura |
| `color` | `string` | – | cor só desta parte |

### WaterfallChartProps
| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `steps` | `WaterfallStep[]` | obrigatória | na ordem da soma |
| `label` | `string` | obrigatória | título e nome do gráfico |
| `orientation` | `"auto" \| "vertical" \| "horizontal"` | `"auto"` | `auto` deita quando os nomes ou valores não cabem; `vertical` rola de lado |
| `baseline` | `"zero" \| "auto" \| number` | `"zero"` | onde o eixo começa. `auto` corta quando toda a mudança é menor que um quinto do valor. Um número é ajustado se fosse esconder uma barra |
| `connectors` | `boolean` | `true` | fios entre as partes |
| `formatValue` | `(value: number) => string` | número em português, até 2 casas | recebe o valor sem sinal; "+" e "−" são do gráfico |
| `formatLabel` | `(value: number) => string` | `formatValue` | valor junto da barra, se precisar ser mais curto |
| `summary` | `{ value: string; detail: string }` | diferença do começo ao fim | leitura com nenhuma parte ativa |
| `selectedId` | `string \| null` | – | parte escolhida, controlada |
| `defaultSelectedId` | `string \| null` | `null` | parte escolhida ao abrir |
| `onSelectedChange` | `(id: string \| null) => void` | – | clique, Enter ou Espaço; `null` ao soltar |
| `colors` | `string[]` | cores do tema | aumento, queda e total, nesta ordem |
| `height` | `number` | `220` | altura do desenho; deitado, é a altura mínima |
| `appearance` | `"panel" \| "flat" \| "none"` | `"panel"` | superfície |
| `status` | `DataStatus` | `"ready"` | `loading`, `refreshing`, `empty` ou `error` |
| `onRetry` | `() => void` | – | botão "Tentar de novo" no erro |
| `actions` | `ReactNode` | – | no cabeçalho, à direita |
| `tableToggle` | `boolean` | `true` | botão que troca o desenho pela tabela |
| `labels` | `Partial<WaterfallChartLabels>` | português | textos |
| `classNames` | `Partial<Record<WaterfallChartPart, string>>` | – | uma classe por parte |

## Estados
| Estado | O que acontece |
|---|---|
| parado | o cabeçalho mostra a diferença do começo ao fim |
| lendo | o cabeçalho mostra a parte sob o ponteiro ou o teclado, e as outras esmaecem |
| escolhida | contorno, nome em destaque, e a leitura fica depois que o ponteiro sai |
| eixo cortado | uma falha em cada total, a linha do eixo tracejada e uma frase embaixo |
| valor minúsculo | a barra tem no mínimo 3 px; o número continua o real |
| sem valor | "–", sem barra, e a soma não muda |
| sem partes | o mesmo que `status="empty"` |

Aumento e queda não dependem da cor: mudam o sinal, o lado do valor e o lado do canto arredondado. Em alto contraste, a queda é vazada.

## Teclado
O desenho inteiro é uma parada do Tab.

| Tecla | O que faz |
|---|---|
| ← → | parte anterior e próxima; deitado, também ↑ ↓ |
| Home e End | primeira e última |
| Enter ou Espaço | escolhe a parte, ou solta |
| Esc | sai da leitura; de novo, solta a escolha |

## Acessibilidade
- Cada passo do teclado é escrito em uma região `role="status"`.
- A tabela traz os mesmos valores, com o acumulado.
- Em toque, um toque escolhe a parte. Deitado, cada linha tem 44 px.

## Personalizar
Partes de `classNames`: `header`, `title`, `value`, `detail`, `actions`, `plot`, `table`, `step` (a parte inteira), `bar`, `name`, `amount` (o valor junto da barra), `connector` e `note` (o aviso de eixo cortado).

| Variável | Padrão | O que muda |
|---|---|---|
| `--g-waterfall-chart-bar` | `24px` | grossura da barra, até 56% do espaço da parte |
| `--g-waterfall-chart-radius` | `4px`, com a forma do tema | canto da barra |
| `--g-waterfall-chart-row` | `36px`; mínimo de 44 px em toque | altura da linha, deitado |
| `--g-chart-value-size` | `27px` | letra da leitura |

Sem `colors`, o aumento sai de `--pinga-series-1`, a queda de `--pinga-series-3` e o total do destaque do tema, com um pouco da cor do texto para manter 3:1 de contraste com o fundo. Cantos, fundo e texto seguem `applyTheme` e `PingaTheme`.

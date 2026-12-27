# MetricCard

Um número importante, com variação, espera e falha.

<!-- busca: indicador, kpi, número, métrica, painel -->
<!-- grupo: Dados -->

## Quando usar
- Número principal de um painel: conversas, vendas, tempo de espera.

## Quando não usar
- Muitos números para comparar: use [DataTable](data-table.md).
- Evolução no tempo: use [LineChart](line-chart.md).

## Uso
```tsx
import { MetricCard, formatMoney } from "pingaui";

<MetricCard
  label="Faturamento"
  value={resumo?.faturamento}
  format={formatMoney}
  context="este mês"
  change="+12%"
  changeTone="success"
  loading={carregando}
  error={erro}
  onRetry={buscar}
/>
```

`chart` põe um gráfico pequeno ao lado do número, como `<Sparkline caption={false} interactive={false} … />`. Em cartão com menos de 190 px, ele dá lugar ao número.

`change` é texto pronto. A cor vem de `changeTone`, e não do sinal, porque cancelamento subir é ruim. Use `null` quando não há valor: `0` é um número.

## Estados
| Estado | O que acontece |
|---|---|
| `loading` sem valor | um bloco no lugar do número, na mesma altura |
| `loading` com valor | o número antigo fica, com uma linha fina em cima |
| `error` sem valor | "Não foi possível carregar." e "Tentar de novo", se houver `onRetry` |
| `error` com valor | o número antigo fica, e o aviso ocupa o lugar de `context` |
| sem valor | `–`, lido como "Sem dados" |
| o valor muda | só os dígitos diferentes giram. Ao abrir, o número já aparece certo |

O número diminui com a largura do cartão, de 32 a 16 px, e quebra se ainda não couber.

## Teclado
| Tecla | O que faz |
|---|---|
| Tab | vai para "Tentar de novo", quando há |

## Acessibilidade
- É um grupo com o nome de `label`, e o botão se chama "Tentar de novo: Faturamento".
- A falha é escrita em uma região `role="status"`. Se o botão em foco some, o foco vai para o cartão.
- O sinal no começo de `change` põe a seta para cima ou para baixo. `changeTone` diz se isso é bom ou ruim: na cor, na dica do ponteiro e no texto oculto "melhora" ou "piora".
- Com "reduzir movimento", o número novo só esmaece. Os textos podem ser trocados em `labels`.

## Propriedades
### MetricCardLabels
| Propriedade | Tipo | Padrão |
|---|---|---|
| `empty` | `string` | obrigatória |
| `loading` | `string` | obrigatória |
| `loadError` | `string` | obrigatória |
| `loadErrorNoRetry` | `string` | obrigatória |
| `refreshError` | `string` | obrigatória |
| `retry` | `string` | obrigatória |
| `better` | `string` | obrigatória |
| `worse` | `string` | obrigatória |

### MetricCardProps
Aceita também as de `HTMLAttributes<HTMLDivElement>`.

| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | obrigatória |
| `value` | `number \| null \| undefined` | obrigatória |
| `format` | `(value: number) => string` | – |
| `suffix` | `string` | `""` |
| `context` | `string` | – |
| `change` | `string` | – |
| `changeTone` | `"neutral" \| "success" \| "danger"` | `"neutral"` |
| `icon` | `ReactNode` | – |
| `chart` | `ReactNode` | – |
| `loading` | `boolean` | `false` |
| `error` | `unknown` | – |
| `onRetry` | `() => void` | – |
| `labels` | `Partial<MetricCardLabels>` | – |

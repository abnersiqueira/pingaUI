# ForecastChart

O que aconteceu, o que se espera e quanto isso pode variar, com meta e período anterior.

<!-- busca: previsão, projeção, tendência, meta, faixa de incerteza, intervalo de confiança, forecast -->
<!-- peso: ForecastChart 8 -->
<!-- grupo: Gráficos -->

## Quando usar
- Receita, vendas ou atendimentos com previsão: o realizado é linha cheia, a previsão é pontilhada, e a faixa mostra a incerteza.
- Comparar uma medida com a meta e com o mesmo período de antes.
- Séries longas: com 2.000 pontos, o ponteiro continua leve.

## Quando não usar
- Várias medidas do mesmo peso, que a pessoa liga e desliga na legenda: use [LineChart](line-chart.md).
- Só a tendência, dentro de um cartão ou de uma linha de tabela: use [Sparkline](sparkline.md).

| | ForecastChart | [LineChart](line-chart.md) |
|---|---|---|
| Séries | uma medida, com previsão, faixas, meta e período anterior | quantas quiser, com legenda que liga e desliga |
| Leitura | no cabeçalho; nada cobre o dado | balão junto do ponteiro |
| Valor que falta | a linha para e recomeça | conta como zero |
| Eixo | acompanha os dados; `includeZero` leva ao zero | sempre inclui o zero |
| Troca de dados | a previsão anterior some aos poucos | a linha se transforma na nova |

## Uso
```tsx
import { ForecastChart } from "pingaui";

const data = [
  { date: "2026-10", value: 168 },
  { date: "2026-11", value: 182 },
  { date: "2026-12", value: 190 },
  { date: "2027-01", forecast: 195, ranges: [[191, 199]] },
  { date: "2027-02", forecast: 203, ranges: [[195, 211]] },
];

<ForecastChart label="Clientes ativos" data={data} target={200} />
```

Guarde `data`, `formatValue` e `labels` fora do componente ou memorizados, para o desenho não ser refeito à toa. Em um flex, dê largura à caixa: o gráfico ocupa o espaço que recebe.

## Propriedades
| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `label` | `string` | obrigatória | título à vista, e nome para o leitor de tela |
| `data` | `ForecastPoint[]` | obrigatória | um ponto por período, na ordem; veja Dados |
| `target` | `number` | – | meta igual em todos os períodos |
| `today` | `string` | último realizado | a `date` do ponto em destaque |
| `rangeLabels` | `string[]` | – | nome de cada faixa, como `["50%", "90%"]` |
| `curve` | `"smooth" \| "linear"` | `"smooth"` | a suave nunca passa do maior nem do menor valor. Com mais pontos que pixels, as linhas são retas |
| `showRanges` | `boolean` | `true` | desenha as faixas. Sem elas, a leitura continua dizendo os limites |
| `showGrid` | `boolean` | `true` | linhas da grade; os números ficam |
| `includeZero` | `boolean` | `false` | leva o eixo até o zero |
| `legend` | `boolean` | com meta ou período anterior | mostra a legenda |
| `formatValue` | `(value, place) => string` | pt-BR | `place` é `"axis"` ou `"reading"`. No eixo, o padrão abrevia: "80 mil" |
| `formatDate` | `(date, place) => string` | pt-BR | recebe a `date` como veio |
| `height` | `number` | `220` | altura do desenho, em px |
| `status` | `DataStatus` | `"ready"` | veja Estados |
| `onRetry` | `() => void` | – | mostra "Tentar de novo" quando `status="error"` |
| `actions` | `ReactNode` | – | no cabeçalho, à direita |
| `tableToggle` | `boolean` | `true` | botão que troca o desenho pela tabela. Com centenas de períodos, deixe ligado: sem ele, a tabela inteira é montada junto, só para o leitor de tela |
| `appearance` | `"panel" \| "flat" \| "none"` | `"panel"` | a superfície em volta |
| `colors` | `string[]` | as do tema | realizado e faixa, previsão, meta, período anterior |
| `labels` | `Partial<ForecastChartLabels>` | em português | todos os textos; veja Textos |
| `classNames` | `Partial<Record<ChartPart, string>>` | – | veja Personalizar |

Aceita também `ref`, `className`, `style` e os atributos de uma `<section>`.

## Dados
| `ForecastPoint` | Tipo | Descrição |
|---|---|---|
| `date` | `string` | `"2026-12"`, `"2026-12-30"`, `"2026-12-30T09:00"` ou um texto, como `"Semana 3"` |
| `value` | `number \| null` | o que aconteceu |
| `forecast` | `number \| null` | o que se espera. Em um período já realizado, a leitura mostra os dois |
| `ranges` | `([number, number] \| null)[]` | os limites de cada faixa, na ordem de `rangeLabels` |
| `target` | `number \| null` | meta só deste período; vale mais que a do gráfico, e `null` tira |
| `previous` | `number \| null` | o mesmo período antes |

- `null`, ausente ou número inválido é lacuna: a linha para e recomeça, e um ponto sozinho vira um círculo. A variação também não pula a lacuna.
- A distância entre os pontos é sempre a mesma. Se faltam dias, mande-os com `null`.
- A previsão parte do último realizado só quando começa no período seguinte.
- Datas de mês saem como "dez"; com mais de 12 meses, "dez 26". Datas de dia, "30 dez".

## Previsão que chega aos poucos
Mande todos os períodos desde o início, mesmo sem previsão, e preencha `forecast` conforme ela chega. O que chega se abre da esquerda para a direita, e o que já estava não pisca. Uma `target` ou `includeZero` ajuda a escala a não mudar no meio.

Quando a previsão é recalculada, a nova vale na hora e a anterior some aos poucos, para dar para ver o que mudou. Enquanto isso, use `status="refreshing"`.

## Estados
O estado fica em `data-status`: `loading`, `empty`, `error`, `ready` ou `refreshing`. Sem nenhum valor nem previsão, `ready` mostra o vazio, e `refreshing`, a espera.

## Teclado
| Tecla | O que faz |
|---|---|
| Seta para a direita e para a esquerda | lê o período seguinte ou o anterior |
| Home e End | primeiro e último período |
| Esc | volta para hoje |

A leitura é anunciada, com "Previsão para…" e os limites. O botão "Ver em tabela" mostra os mesmos números, com a previsão em coluna própria. No toque, arraste de lado; ao soltar, a leitura volta para hoje.

## Textos
Além dos textos comuns dos gráficos (`table`, `chart`, `loading`, `empty`, `error`, `retry`):

| Em `labels` | Padrão |
|---|---|
| `period`, `actual`, `forecast`, `range`, `target`, `previous` | "Período", "Realizado", "Previsão", "Faixa", "Meta", "Período anterior" |
| `actualAt(date, change, before)` | "Em dez de 2026, +7,4% sobre nov" |
| `forecastAt(date, ranges)` | "Previsão para mar de 2027, entre 196 e 222" |
| `emptyAt(date)` | "Sem dado em nov de 2026" |
| `between(low, high)` | "196 a 222", na tabela |

## Personalizar
Cores e cantos vêm do tema, do app inteiro ou só de um trecho, com `PingaTheme`. As linhas também se distinguem sem cor: cheia, pontilhada, tracejada e fina.

| Parte em `classNames` | O que é |
|---|---|
| `header`, `title`, `value`, `detail`, `actions` | o cabeçalho, o título, o valor, a frase e as ações |
| `plot` | a área do desenho |
| `legend` | a legenda |
| `table` | a tabela |

| Variável | Padrão | O que muda |
|---|---|---|
| `--g-forecast-chart-line` | `2.25px` | espessura do realizado |
| `--g-forecast-chart-area` | `0.1` | força da área sob o realizado; `0` tira |
| `--g-forecast-chart-range` | `0.14` | força de cada faixa |
| `--g-forecast-chart-point` | `4px` | raio do ponto em destaque |
| `--g-chart-value-size` | `27px` | tamanho do valor no cabeçalho |

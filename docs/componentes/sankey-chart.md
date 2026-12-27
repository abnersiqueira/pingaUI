# SankeyChart

Por onde o volume passa: de onde vem, por quais etapas e onde termina.

<!-- busca: gráfico, fluxo, sankey, caminho, jornada, canal, fila, desfecho, origem e destino -->
<!-- grupo: Gráficos -->
<!-- peso: SankeyChart 9 -->

## Quando usar
- Um volume que se divide e se junta em etapas, como canal, fila e desfecho no atendimento.
- Até uns 40 nós e 120 ligações. A largura da faixa é o valor.

## Quando não usar
- Etapas em sequência única, em que só importa a perda: use um funil.
- Partes de um total, sem caminho: use [DonutChart](donut-chart.md) ou [BarChart](bar-chart.md).
- Processo que volta atrás com frequência: a ligação de volta não aparece no desenho, só na tabela.

## Uso
```tsx
import { SankeyChart } from "pingaui";

const nodes = [
  { id: "whatsapp", label: "WhatsApp" }, { id: "site", label: "Site" },
  { id: "ia", label: "IA" }, { id: "pessoas", label: "Pessoas" },
  { id: "resolvidas", label: "Resolvidas" }, { id: "abertas", label: "Em aberto" },
];
const links = [
  { source: "whatsapp", target: "ia", value: 1310 }, { source: "whatsapp", target: "pessoas", value: 530 },
  { source: "site", target: "ia", value: 690 },
  { source: "ia", target: "resolvidas", value: 1820 }, { source: "ia", target: "abertas", value: 180 },
  { source: "pessoas", target: "resolvidas", value: 530 },
];

<SankeyChart label="Caminho das conversas" unit="conversas" nodes={nodes} links={links} />
```

Declare `nodes` e `links` fora do componente, ou com `useMemo`: a disposição é refeita quando a lista muda.

O caminho destacado é uma estimativa quando passa por um nó com várias entradas: cada saída dele leva todas as entradas na mesma proporção. Se 25% do que entrou na IA veio do site, 25% de cada saída da IA acende. Para o número exato de um caminho inteiro, os dados precisam trazer esse caminho.

## Propriedades
### SankeyChart
Aceita também os atributos de `<section>`, menos `children` e `onChange`.

| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `label` | `string` | obrigatória | título à vista e nome para o leitor de tela |
| `nodes` | `SankeyNode[]` | obrigatória | as etapas |
| `links` | `SankeyLink[]` | obrigatória | as passagens; duas iguais são somadas |
| `unit` | `string` | – | depois do número grande, como "conversas" |
| `formatValue` | `(value: number) => string` | número em português | em todos os valores |
| `summary` | `string` | a maior origem | texto do cabeçalho sem nada apontado |
| `colors` | `string[] \| Record<string, string>` | cores do tema | lista usada conforme `colorBy`, ou uma cor por `id` de nó |
| `colorBy` | `"source" \| "target" \| "layer" \| "node"` | `"source"` | de quem a faixa pega a cor; em `node`, da origem; só `target` usa a do destino |
| `orientation` | `"auto" \| "horizontal" \| "vertical"` | `"auto"` | `auto` desce quando as camadas não cabem na largura |
| `order` | `"auto" \| "data"` | `"auto"` | `auto` reduz os cruzamentos; `data` mantém a ordem de `nodes` |
| `selected`, `defaultSelected` | `SankeySelection \| null` | `null` | `{ node }` ou `{ source, target }`, com o caminho fixado |
| `onSelectedChange` | `(selected: SankeySelection \| null) => void` | – | ao escolher ou soltar |
| `height` | `number` | `300` | altura mínima; cresce se os nomes não couberem |
| `status` | `DataStatus` | `"ready"` | `loading`, `ready`, `refreshing`, `empty` ou `error` |
| `onRetry` | `() => void` | – | mostra "Tentar de novo" no erro |
| `appearance` | `"panel" \| "flat" \| "none"` | `"panel"` | superfície |
| `actions` | `ReactNode` | – | no cabeçalho, à direita |
| `tableToggle` | `boolean` | `true` | botão que troca o desenho pela tabela |
| `labels` | `Partial<SankeyLabels>` | português | todos os textos |
| `classNames` | `Partial<Record<SankeyPart, string>>` | – | uma classe por parte |

### SankeyNode
| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `id` | `string` | obrigatória | usado nas ligações e em `colors` |
| `label` | `string` | o `id` | nome à vista |
| `layer` | `number` | calculada | camada fixa, a partir de 0 |

### SankeyLink
| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `source` | `string` | obrigatória | `id` de origem |
| `target` | `string` | obrigatória | `id` de destino |
| `value` | `number` | obrigatória | o volume, zero ou mais |

## Estados
| Situação | O que acontece |
|---|---|
| nada apontado | total e maior origem, ou `summary` |
| apontado | o caminho inteiro acende, para frente e para trás, só na parte que passa por ali |
| fixado | o caminho continua ao tirar o ponteiro, com "Fixado" na leitura e contorno no desenho |
| carregando, vazio, erro | os da moldura dos gráficos |
| entrada diferente da saída | o nó tem o tamanho da maior, e a leitura diz as duas |
| nó sem saída | vai para a última camada, se `layer` não disser outra |
| ciclo, ou ligação contra a camada | a ligação de volta sai do desenho, e um aviso à vista leva à tabela |
| valor zero | só na tabela |
| nó que não existe, valor negativo ou inválido, `id` repetido | ignorado, com aviso no console em desenvolvimento |

## Teclado
| Tecla | O que faz |
|---|---|
| Setas para os lados, Home, End | passam pelos nós |
| Seta para baixo e para cima | passam pelas ligações do nó |
| Enter ou Espaço | fixa ou solta |
| Esc | sai do ponto e, depois, solta o que está fixado |

No toque, um toque no nó, no nome ou na faixa fixa o caminho.

## Personalizar
- **Cores**: a lista de `colors` é aplicada aos nós na ordem dos dados, sem repetir. O que passa do fim da lista fica neutro. Sem `colors`, são as quatro do tema. Por `id`, a faixa sem cor na origem usa a do destino.
- **Partes** de `classNames`: `header`, `title`, `value`, `detail`, `actions`, `plot`, `table`, `node`, `link`, `label` e `note`.
- **Aparência**: `appearance`, e cor e forma pelo tema ou, só em um trecho, por `PingaTheme`.

| Variável | Padrão | O que muda |
|---|---|---|
| `--g-sankey-chart-node-width` | `8px` | largura do nó |
| `--g-sankey-chart-gap` | `24px` | espaço mínimo entre nós da mesma camada |
| `--g-sankey-chart-neutral` | do texto do tema | nó e faixa sem cor |
| `--g-chart-value-size` | `27px` | o número grande |

O gráfico ocupa a largura da caixa em que está. Dentro de um `flex`, dê largura a essa caixa.

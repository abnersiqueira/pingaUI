# CohortChart

Retenção por turma de entrada: cada linha é um mês de entrada, cada coluna os meses depois, e a célula quanto ficou.

<!-- busca: gráfico, retenção, coorte, cohort, turma, churn, cancelamento, safra, mapa de calor -->
<!-- peso: CohortChart 9 -->
<!-- grupo: Gráficos -->

## Quando usar
- Saber se quem entrou depois fica mais do que quem entrou antes, e em que mês a turma mais perde gente.
- Acompanhar a receita de cada turma, que pode passar de 100% quando os clientes compram mais.

## Quando não usar
- Uma série só, sem turmas: use [LineChart](line-chart.md).
- Atividade por dia do ano: use [ActivityHeatmap](activity-heatmap.md).

## Uso
```tsx
import { CohortChart } from "pingaui";

export default () => (
  <CohortChart label="Clientes que ficaram" cohorts={[
    { label: "out", size: 298, values: [298, 229, 197] },
    { label: "nov", size: 345, values: [345, 290] },
    { label: "dez", size: 162, values: [162], partial: true },
  ]} />
);
```

`values` é sempre o número absoluto, a começar pelo período de entrada: o componente calcula a porcentagem. A lista termina no período atual, e o futuro fica vazio.

Declare `cohorts`, `labels`, `colors` e as funções fora do componente, ou guarde com `useMemo`: se forem recriados, todas as células são refeitas. Passar o ponteiro não refaz nenhuma.

## Como a média é calculada
A média de cada idade é **ponderada pelo tamanho da turma**: a soma do que ficou dividida pela soma do que entrou. Se 80 de 100 ficaram em uma turma e 180 de 300 em outra, a média é 65% (260 de 400), e não os 70% da média simples, que daria às duas o mesmo peso.

Ficam de fora a turma vazia, o dado que falta e o período em andamento, que ainda vai mudar. Se só sobrar isso em uma idade, a média mostra "–".

## Propriedades
Aceita também os atributos de `<section>` e as propriedades comuns dos gráficos: `label`, `height`, `status`, `onRetry`, `appearance`, `actions` e `tableToggle`.

| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `label` | `string` | obrigatória | título à vista e nome para o leitor de tela |
| `cohorts` | `Cohort[]` | obrigatória | as turmas, da mais antiga à mais nova |
| `mode` | `"percent" \| "absolute"` | `"percent"` | o que as células mostram. A cor e a média são sempre a porcentagem, para turmas de tamanhos diferentes se compararem |
| `view`, `defaultView` | `"grid" \| "curves"` | `"grid"` | grade ou curvas. Com `view`, só muda quando você muda |
| `onViewChange` | `(view: CohortView) => void` | – | a pessoa trocou |
| `viewToggle` | `boolean` | `true` | mostra os botões "Grade" e "Curvas" |
| `colors` | `string[]` | do tema | a escala, da cor mais fraca à mais forte |
| `domain` | `[number, number]` | do menor ao maior valor | extremos da escala: `[0, 1]` vai de 0% a 100% |
| `summaryAge` | `number` | a maior a que ao menos metade das turmas chegou | idade do resumo, quando nada está apontado |
| `selected` | `{ cohort: number; age: number } \| null` | – | a célula escolhida: fica marcada, e a leitura parada é a dela |
| `onCellSelect` | `(cell: CohortCell) => void` | – | clique, toque, Enter ou espaço em uma célula |
| `formatValue` | `(value: number) => string` | número inteiro | valores absolutos e tamanho da turma |
| `formatPercent` | `(rate: number) => string` | porcentagem inteira | recebe 0,62 para 62% |
| `renderCell` | `(cell: CohortCell) => ReactNode` | – | troca o conteúdo da célula |
| `height` | `number` | `260` | altura das curvas, e a mínima da grade |
| `labels` | `Partial<CohortLabels>` | português | todos os textos |
| `classNames` | `Partial<Record<CohortPart, string>>` | – | uma classe por parte |

### Cohort
| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `label` | `string` | obrigatória | nome da turma |
| `size` | `number` | obrigatória | quantos clientes, ou quanta receita, na entrada |
| `values` | `(number \| null)[]` | obrigatória | quanto ficou em cada período; `null` é um dado que falta |
| `partial` | `boolean` | `false` | o último valor é de um período que ainda não acabou |

### CohortCell
| Propriedade | Tipo | Descrição |
|---|---|---|
| `cohort`, `cohortIndex` | `Cohort`, `number` | a turma |
| `age` | `number` | períodos depois da entrada |
| `value` | `number \| null` | o valor absoluto |
| `rate` | `number \| null` | o valor sobre o tamanho; `null` sem dado ou em turma vazia |
| `average` | `number \| null` | a média da mesma idade |
| `partial` | `boolean` | período em andamento |

## Leitura
Apontar uma célula acende a turma e a idade, desenha a curva da turma sobre a da média e escreve no cabeçalho a diferença em pontos: "8 pontos acima da média". Abaixo de um ponto, mostra uma casa. Nas curvas, diz também a posição entre as turmas na mesma idade.

Em valor absoluto, as curvas usam o valor, e a linha da média aparece só com uma turma apontada: é o que ela teria se ficasse como as outras.

## Estados
| Estado | O que acontece |
|---|---|
| Período em andamento | contorno tracejado, trecho tracejado na curva e o texto na leitura; não é comparado com a média |
| Célula futura | vazia; as setas não entram nela |
| Dado que falta | "–", e a curva se abre |
| Turma com zero cliente | "–" em porcentagem, fora da média |
| `loading`, `empty`, `error`, `refreshing` | os da peça comum dos gráficos. Sem turmas, `empty` é automático |

## Teclado
O gráfico é uma parada só do Tab.

| Tecla | Na grade | Nas curvas |
|---|---|---|
| ← → | idade anterior e seguinte | igual |
| ↑ ↓ | turma acima e abaixo; no alto, a média | turma que ficou mais e que ficou menos, na mesma idade |
| Home, End | primeira e última idade da turma | igual |
| Ctrl + Home, Ctrl + End | primeira e última turma | igual |
| Enter, espaço | `onCellSelect` | igual |
| Esc | volta ao resumo | igual |

A grade é uma `<table>`, com cabeçalhos de linha e coluna. Nas curvas, "Ver em tabela" entrega os mesmos números, com porcentagem e valor juntos.

## Tela estreita
A grade rola dentro do gráfico, com o nome da turma fixo; a página não rola de lado. Acima de `--g-cohort-max-height`, rola também na vertical, com as idades e a média fixas no alto, para a leitura do cabeçalho ficar à vista.

## Personalizar
- **Escala:** `colors` aceita uma cor, que ganha uma versão suave no começo, ou várias. O texto da célula fica branco ou preto conforme a luminância de cada tom, com contraste de ao menos 4,5:1. Vá sempre do claro ao escuro, ou o contrário, para a ordem também se ver sem cor.
- **Partes de `classNames`:** `header`, `title`, `value`, `detail`, `actions`, `views`, `plot`, `cohort` (nome da turma), `cell`, `average` (linha da média), `legend` e `table`.
- **Superfície:** com `appearance="none"` sobre outro fundo, ajuste `--g-cohort-surface`, a cor por trás do que fica fixo ao rolar.

| Variável | Padrão | O que muda |
|---|---|---|
| `--g-cohort-cell-height` | `34px`, `44px` no toque | altura da célula |
| `--g-cohort-cell-min` | o texto mais longo; ao menos `40px`, ou `44px` no toque | largura mínima: abaixo dela, a grade rola |
| `--g-cohort-cell-max` | `96px` | largura máxima |
| `--g-cohort-cell-radius` | `3px`, e as pontas da linha com `10px` | canto de todas as células |
| `--g-cohort-gap` | `2px` | espaço entre as idades |
| `--g-cohort-row-gap` | `5px` | espaço entre as turmas |
| `--g-cohort-name` | `116px`, `64px` em até 560 px | largura da coluna da turma |
| `--g-cohort-max-height` | `max(560px, 80svh)` | altura antes de rolar na vertical |
| `--g-cohort-surface` | a superfície do gráfico | fundo do que fica fixo |

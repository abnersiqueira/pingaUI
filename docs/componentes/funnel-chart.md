# FunnelChart

Quantos seguem de uma etapa para a outra, e onde se perde mais.

<!-- busca: funil, conversão, etapas, vendas, taxa, perda, canal, gráfico -->
<!-- peso: FunnelChart 6 -->
<!-- grupo: Gráficos -->

## Quando usar
- As mesmas pessoas, pedidos ou valores passam por etapas em ordem, de 2 a 12, e importa saber onde param.

## Quando não usar
- O caminho se divide ou volta: use um gráfico de fluxo.
- Os números não são um caminho, como vendas por loja: use [BarChart](bar-chart.md).
- Mudar cada registro de etapa: use [Kanban](kanban.md).

## Uso
```tsx
import { FunnelChart } from "pingaui";

<FunnelChart
  label="Do contato ao fechamento"
  stages={[
    { label: "Contatos", value: 4820, previous: 4300 },
    { label: "Propostas", value: 1510, previous: 1390 },
    { label: "Fechados", value: 684, previous: 520 },
  ]}
/>
```

A leitura fica no cabeçalho, e nada cobre o desenho. Parado, ele diz a taxa do começo ao fim e a maior perda. Em uma etapa, diz a taxa sobre a anterior, quantos saíram e quanto resta do início.

### Dividir por segmento
Com `segments`, `value` e `previous` levam um número por segmento, e a soma é o total da etapa. A legenda lê cada segmento na etapa ativa e, parada, a taxa de cada um do começo ao fim. Use até 4 e junte o resto em "Outros".

```tsx
<FunnelChart label="Por canal" segments={["WhatsApp", "Site"]} stages={[{ label: "Contatos", value: [2400, 1500] }, { label: "Fechados", value: [476, 172] }]} />
```

Se uma etapa vier só com o total, ela aparece como "Sem divisão", sem inventar de quem é.

### Escolher uma etapa
`onStageSelect` avisa, e `selectedStage` marca. O gráfico não guarda a escolha.

```tsx
<FunnelChart label="Vendas" stages={etapas} selectedStage={etapa} onStageSelect={e => setEtapa(e.id)} />
```

## Propriedades
### FunnelChart
Aceita também os atributos de `<section>`.

| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `label` | `string` | obrigatória | título à vista e nome do gráfico |
| `stages` | `FunnelStage[]` | obrigatória | as etapas, em ordem |
| `segments` | `string[]` | – | nome de cada parte de `value` |
| `orientation` | `"auto" \| "horizontal" \| "vertical"` | `"auto"` | em `auto`, fica em pé quando nomes e valores não cabem deitados |
| `curve` | `"smooth" \| "straight"` | `"smooth"` | trecho curvo ou reto |
| `lossBy` | `"count" \| "rate"` | `"count"` | maior perda em quantidade ou em taxa |
| `formatValue` | `(value: number) => string` | inteiro em português | como escrever os valores |
| `onStageSelect` | `(stage: FunnelStage, index: number) => void` | – | clique, toque, Enter ou espaço em uma etapa |
| `selectedStage` | `string \| null` | – | `id` ou `label` da etapa escolhida |
| `status` | `DataStatus` | `"ready"` | veja Estados |
| `onRetry` | `() => void` | – | mostra "Tentar de novo" no erro |
| `height` | `number` | `220` | altura mínima do desenho, em px |
| `actions` | `ReactNode` | – | no cabeçalho, à direita |
| `tableToggle` | `boolean` | `true` | botão que troca o desenho pela tabela |
| `appearance` | `"panel" \| "flat" \| "none"` | `"panel"` | superfície |
| `colors` | `string[]` | cores do tema | sem `segments`, uma para o funil todo ou uma por etapa; com `segments`, uma cor por segmento |
| `labels` | `Partial<FunnelLabels>` | português | todos os textos; as frases são funções |
| `classNames` | `Partial<Record<FunnelPart, string>>` | – | uma classe por parte |

### FunnelStage
| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `label` | `string` | obrigatória | nome da etapa |
| `value` | `number \| number[]` | obrigatória | quantos chegaram |
| `previous` | `number \| number[]` | – | quantos chegaram no período comparado; o contorno tracejado aparece quando todas as etapas o têm |
| `id` | `string` | o `label` | identifica a etapa em `selectedStage` |

## Estados
| Estado | O que acontece |
|---|---|
| etapa maior que a anterior | a taxa passa de 100%, a leitura diz quantos vieram a mais, e a escala acompanha a maior etapa |
| etapa em zero | o funil fecha ali, e a seguinte mostra "–" no lugar da taxa |
| primeira etapa em zero | sem taxa do começo ao fim, e a leitura diz por quê |
| quase tudo ou quase nada | "99,9%" e "<0,1%", nunca 100% ou 0% falsos |
| valor negativo ou inválido | conta como zero |
| `loading`, `error`, `empty`, `refreshing` | como nos outros gráficos; sem etapas, vale `empty` |

Uma quantidade muito pequena ainda ganha um fio visível. Para comparar valores assim, leia a tabela.

## Teclado
| Tecla | O que faz |
|---|---|
| ← → | vai à etapa ao lado |
| ↑ ↓ | o mesmo, com o funil em pé |
| Home, End | primeira e última |
| Enter ou espaço | escolhe a etapa, com `onStageSelect` |
| Esc | volta à leitura do todo |

## Acessibilidade
- Cada passo pelo teclado é anunciado.
- A maior perda aparece por escrito, no cabeçalho, na etapa e na tabela.
- A tabela tem os mesmos números e, com `onStageSelect`, um botão por etapa, para quem usa leitor de tela no celular.
- Um nome com mais de duas linhas é cortado no desenho. Inteiro, ele está na tabela.

## Personalizar
Partes de `classNames`: `header`, `title`, `value`, `detail`, `actions`, `plot`, `legend`, `table`, `stage`, `stageName`, `stageValue`, `rate`, `loss`, `shape` e `previous`.

| Variável | Padrão | O que muda |
|---|---|---|
| `--g-chart-value-size` | `27px` | tamanho do número no cabeçalho |
| `--g-funnel-chart-text` | `--g-fs-xs` | nome, taxa e maior perda |
| `--g-funnel-chart-value` | `--g-fs-sm` | valor de cada etapa |
| `--g-funnel-chart-gap` | `12px` | espaço entre os textos e o funil deitado |
| `--g-funnel-chart-names` | `1.1fr` | largura dos textos com o funil em pé; o desenho leva `1fr` |
| `--g-funnel-chart-dim` | `0.38` | opacidade das outras etapas quando uma está ativa |

O funil tem uma cor só, a primeira cor de série do tema. Para outra, ou para uma por etapa, passe `colors`.

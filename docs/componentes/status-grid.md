# StatusGrid

Um quadrado por item, com a cor da situação: centenas de uma vez, ao vivo.

<!-- busca: gráfico, mosaico, monitoramento, ao vivo, situação, grade, operação, status -->
<!-- peso: StatusGrid 5 -->
<!-- grupo: Gráficos -->

## Quando usar
- Acompanhar muitos itens em andamento, como conversas, robôs ou servidores, e achar os poucos que pedem ação.
- Quando importa ver o todo e cada um: o item apontado diz qual é.

## Quando não usar
- Só as quantidades: use [DonutChart](donut-chart.md) ou [BarChart](bar-chart.md).
- Atividade por dia do ano: use [ActivityHeatmap](activity-heatmap.md).
- Mais de uns 2.000 itens: agrupe antes.

## Uso
```tsx
import { StatusGrid } from "pingaui";

const situacoes = [{ id: "ia", label: "Com a IA" }, { id: "espera", label: "Espera uma pessoa", tone: "warning" }, { id: "falhou", label: "Falhou", tone: "danger" }] as const;
const conversas = [{ id: "1", label: "Padaria Aurora", status: "ia" }, { id: "2", label: "Hotel Maré Alta", status: "espera" }, { id: "3", label: "Colégio Horizonte", status: "falhou" }];

export default () => <StatusGrid label="Conversas" unit={{ one: "conversa", other: "conversas" }} statuses={[...situacoes]} items={conversas} describe={() => "há 4 min"} />;
```

Deixe o estado comum sem `tone`: ele fica neutro, e o que pede ação salta. Se tudo tem cor, a cor não avisa nada.

## Ao vivo
Passe uma lista nova a cada mudança. Cada item guarda o lugar dele: quem sai deixa a vaga, e quem chega ocupa a primeira livre, para nada andar sob o ponteiro. A ordem de `items` só vale para quem ainda não tem lugar.

Uma mudança refaz só o bloco de 48 quadrados em que ela caiu. Mudando sozinho por mais de 5 segundos, ofereça um botão de pausar.

## Propriedades
Aceita também os atributos de `<section>` e as propriedades comuns dos gráficos: `label`, `height`, `status`, `onRetry`, `appearance`, `actions` e `tableToggle`.

| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `label` | `string` | obrigatória | título à vista e nome para o leitor de tela |
| `items` | `StatusGridItem[]` | obrigatória | os itens; `id` único |
| `statuses` | `StatusGridStatus[]` | obrigatória | as situações, na ordem da legenda |
| `unit` | `{ one: string; other: string }` | item, itens | o que se conta |
| `describe` | `(item: StatusGridItem) => string` | – | o que dizer além da situação, como "há 4 min". Só é chamada para o item lido e na tabela |
| `filter`, `defaultFilter` | `string \| null` | `null` | a situação que fica acesa. Com `filter`, só muda quando você muda |
| `onFilterChange` | `(status: string \| null) => void` | – | a pessoa ligou ou soltou um filtro |
| `selected` | `string \| null` | `null` | o item marcado; parado, a leitura é a dele |
| `onItemSelect` | `(item: StatusGridItem) => void` | – | clique ou Enter em um item |
| `height` | `number` | `120` | altura mínima do desenho, em px |
| `labels` | `Partial<StatusGridLabels>` | português | todos os textos |
| `classNames` | `Partial<Record<StatusGridPart, string>>` | – | uma classe por parte |

### StatusGridItem
| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `id` | `string` | obrigatória | não muda enquanto o item existir |
| `label` | `string` | obrigatória | o nome do item |
| `status` | `string` | obrigatória | o `id` de uma situação |

### StatusGridStatus
| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `id` | `string` | obrigatória | usado em `item.status` e em `filter` |
| `label` | `string` | obrigatória | texto da legenda |
| `tone` | `"neutral" \| "muted" \| "accent" \| "success" \| "warning" \| "danger" \| "info"` | `"neutral"` | a cor, pelo papel no tema |
| `color` | `string` | – | qualquer cor CSS, no lugar da do tom |
| `mark` | `"solid" \| "outline"` | `"outline"` em `danger` | cheio ou vazado, para não depender só da cor |

## Leitura
Parado, o cabeçalho mostra o total. Com filtro, quantos estão nele. Apontando um item, o nome, a situação e o detalhe dele, que acompanham o dado enquanto muda. Nada cobre o desenho.

## Estados
| Estado | O que acontece |
|---|---|
| Vaga | um quadrado apagado; o ponteiro e as setas passam por ela sem ler nada |
| Situação que não está em `statuses` | neutro, e a leitura mostra o texto recebido |
| `loading`, `empty`, `error`, `refreshing` | os da peça comum dos gráficos. Sem itens, `empty` é automático |

## Teclado e toque
O desenho é uma parada só do Tab; cada situação da legenda é um botão.

| Tecla | O que faz |
|---|---|
| ← → | item anterior e seguinte |
| ↑ ↓ | a linha de cima e a de baixo |
| Home, End | primeiro e último |
| Enter, espaço | `onItemSelect` |
| Esc | volta ao total |

Com um filtro ligado, as setas só passam por quem está nele. No toque, os quadrados são menores que o dedo: o primeiro toque lê, e o segundo no mesmo abre. "Ver em tabela" traz os mesmos itens em linhas inteiras, com o nome como botão.

## Personalizar
**Partes de `classNames`:** `header`, `title`, `value`, `detail`, `actions`, `plot`, `status` (cada botão da legenda), `cell` e `table`.

| Variável | Padrão | O que muda |
|---|---|---|
| `--g-status-grid-cell` | `14px`, `21px` no toque | largura mínima do quadrado; ele cresce até fechar a linha |
| `--g-status-grid-gap` | `3px` | espaço entre os quadrados |
| `--g-status-grid-radius` | `3px`, conforme os cantos do tema | canto do quadrado |

# Kanban

Quadro de cartões que mudam de coluna arrastando, pelo teclado ou apertando, com resumo por coluna, sugestão da IA e desfazer.

<!-- busca: quadro, funil, pipeline, etapas, crm, negócios, vendas, arrastar, tarefas, sugestão, desfazer -->
<!-- peso: Kanban 15, KanbanCard 5 -->
<!-- grupo: Dados -->

## Quando usar
- Cada registro está em uma etapa, e mudar de etapa é a ação principal: funil de vendas, chamados, tarefas.

## Quando não usar
- Uma lista só, para pôr em ordem: use [ReorderableList](reorderable-list.md).
- Comparar muitos campos, ou procurar entre milhares de registros: use [DataTable](data-table.md). O quadro foi medido com 1.000 cartões; acima disso, filtre antes.

## Uso
```tsx
import { Kanban, KanbanCard } from "pingaui";

const cartao = n => <KanbanCard title={n.cliente} value={n.valor} owner={n.dono} status="Chegou hoje" />;

<Kanban
  label="Funil" appearance="panel" columns={etapas} items={negocios}
  getItemId={n => n.id} getItemColumn={n => n.etapa} getItemLabel={n => n.cliente}
  renderItem={cartao} onMove={salvar} undoable
/>
```

Os cartões são do sistema: `onMove` diz de onde e para onde, e o quadro só muda quando `items` muda. `to.index` é a posição final na coluna.

Se `onMove` devolver uma promessa, o cartão espera no lugar novo. Atualize `items` antes de ela terminar; se ela falhar, o cartão volta sozinho.

Com muitos cartões, deixe `renderItem` fora do componente ou em `useCallback`: enquanto a função é a mesma, só se redesenham os cartões que mudaram.

### Sugestão da IA
O quadro não conhece nenhum provedor: recebe `suggestions` e mostra o motivo no cartão e o lugar marcado na coluna de destino.

```tsx
<Kanban … suggestions={[{ itemId: "7", to: "proposta", reason: "Pediu preço ontem." }]} onSuggestionReject={tirar} />
```

Aceitar chama `onMove` com `suggestion`; recusar chama `onSuggestionReject`. Nos dois casos, tire a sugestão da lista. Se a coluna está cheia ou `canMove` recusa, o cartão diz isso e o botão não move.

### Desfazer
Com `undoable`, uma faixa sobre o pé do quadro oferece desfazer o último movimento salvo. Ela não some por tempo nem impede o próximo movimento. A volta chega em `onMove`, com `undo: true`. Se `canMove` não aceita o caminho de volta, a faixa não aparece.

## Propriedades
| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `label` | `string` | obrigatória | nome do quadro |
| `columns` | `KanbanColumn[]` | obrigatória | `{ id, title, limit?, color? }`, na ordem da tela |
| `items` | `T[]` | obrigatória | na ordem em que aparecem em cada coluna |
| `getItemId` | `(item: T) => string` | obrigatória | identificador |
| `getItemColumn` | `(item: T) => string` | obrigatória | coluna em que está |
| `getItemLabel` | `(item: T) => string` | obrigatória | nome nos anúncios e no botão de mover |
| `renderItem` | `(item: T) => ReactNode` | obrigatória | conteúdo do cartão: o seu, ou um `KanbanCard` |
| `onMove` | `(move: KanbanMove<T>) => void \| Promise<void>` | obrigatória | `{ item, itemId, from, to, suggestion?, undo? }` |
| `canMove` | `(item: T, column: string) => boolean` | – | `false` impede a entrada naquela coluna |
| `appearance` | `"panel" \| "flat" \| "none"` | – | quadro de negócios: colunas abertas e, em tela estreita, uma por vez. Sem ela, colunas em caixas |
| `columnSummary` | `(column, items: T[]) => { value, share? } \| null` | – | valor sob o título, já em texto, e quanto da barra se enche, de 0 a 1 |
| `renderColumnHeader` | `(column, items: T[]) => ReactNode` | – | no lugar do título e da contagem |
| `renderColumnFooter` | `(column, items: T[]) => ReactNode` | – | no pé da coluna |
| `columnActions` | `(column: KanbanColumn) => ReactNode` | – | no cabeçalho, à direita |
| `onAddItem` | `(column: KanbanColumn) => void` | – | mostra "Adicionar cartão" no pé; no limite, ele não age |
| `collapsible` | `boolean` | `false` | mostra o botão de recolher |
| `collapsed`, `defaultCollapsed` | `string[]` | `[]` | as recolhidas, pelo `id` |
| `onCollapsedChange` | `(collapsed: string[]) => void` | – | |
| `suggestions` | `KanbanSuggestion[]` | – | `{ itemId, to, index?, reason? }`; vale a primeira de cada cartão |
| `onSuggestionReject` | `(suggestion) => void` | – | sem ela, não há "Agora não" |
| `undoable` | `boolean` | `false` | desfazer pela faixa e por Ctrl+Z |
| `loading` | `boolean` | `false` | sem cartões, mostra o lugar deles |
| `emptyMessage` | `ReactNode \| (column) => ReactNode` | `"Nenhum cartão"` | coluna sem cartões |
| `height` | `number \| string` | – | altura do quadro; com ela, cada coluna rola sozinha |
| `labels` | `Partial<KanbanLabels>` | português | textos e anúncios |
| `classNames` | `Partial<Record<KanbanPart, string>>` | – | uma classe por parte |

Aceita também `className`, `style`, `ref` e os atributos de uma `<div>`.

### KanbanCard
| Propriedade | Tipo | Descrição |
|---|---|---|
| `title` | `ReactNode` | obrigatória; texto ou link |
| `value` | `ReactNode` | já no formato da tela |
| `owner` | `string \| { name, initials?, color?, ai? }` | `color` em `#rrggbb`; a cor das letras sai dela. Pessoa é um círculo; com `ai`, um quadrado de cantos suaves |
| `tags` | `(string \| { label, color? })[]` | etiquetas |
| `due`, `status` | `string \| { label, tone? }` | `tone`: `neutral`, `success`, `warning` ou `danger`, cada um com um ícone |
| `classNames` | `title`, `value`, `owner`, `tags`, `due`, `status` | uma classe por parte |

## Estados
| Estado | O que acontece |
|---|---|
| na mão | uma cópia segue o ponteiro, e os outros abrem lugar; o resumo já conta com ele |
| salvando | o cartão esmaece no lugar novo e não pode ser pego |
| falhou | volta à coluna de antes, com anúncio. Com `appearance` ou `undoable`, um aviso espera, com "Tentar de novo". O motivo é o sistema que diz, como em um [toast](toast.md) |
| coluna no limite, ou recusada por `canMove` | esmaece e não recebe o cartão |
| coluna recolhida | recebe o cartão no fim e continua recolhida; pelo teclado, abre enquanto ele passa |
| carregando | o lugar dos cartões, com `aria-busy`; os que já existem ficam |
| mais de 200 cartões | cada coluna começa com os primeiros e se completa em seguida, sem travar a tela |

## Teclado
O botão de pontos de cada cartão é o ponto de partida.

| Tecla | O que faz |
|---|---|
| Enter ou Espaço | pega, e depois solta |
| ↑ ↓ | muda a posição na coluna |
| ← → | leva à coluna ao lado, pulando as que não aceitam |
| Esc | devolve o cartão; na faixa, fecha a faixa |
| Ctrl+Z ou ⌘Z | com `undoable` e o foco no quadro, desfaz o último movimento |

## Acessibilidade
- Dá para mover sem arrastar: aperte o botão do cartão e depois a coluna. Com `appearance`, em toque ou tela estreita, uma faixa lista as colunas de destino.
- Em toque, segure o cartão por um instante para pegá-lo. Antes disso, o dedo rola a página.
- Cada passo é escrito em uma região `role="status"`.
- Depois de aceitar, recusar, desfazer ou fechar a faixa, o foco vai para o cartão.

## Personalizar
Partes de `classNames`: `columns`, `column`, `header`, `title`, `count`, `summary`, `list`, `card`, `suggestion`, `ghost` (o lugar marcado pela sugestão), `empty`, `footer`, `add` e `notice` (a faixa).

| Variável | Padrão | O que muda |
|---|---|---|
| `--g-kanban-column` | `272px` | largura mínima da coluna |
| `--g-kanban-column-max` | `360px`; sem limite com `appearance` | largura máxima |
| `--g-kanban-gap` | `12px`; `14px` com `appearance` | espaço entre colunas |
| `--g-kanban-card-gap` | `8px` | espaço entre cartões |
| `--g-kanban-padding` | `16px` | folga do painel |
| `--g-kanban-summary-size` | `21px` | letra do resumo |
| `--g-kanban-value-size` | `13.5px` | letra do valor no `KanbanCard` |
| `--g-kanban-card` | `96px` | altura estimada de um cartão fora da tela, com mais de 200 |
| `--g-kanban-color` | cor da coluna | escrita por `color` em cada coluna; na raiz, vale para todas |

Fundo, texto, bordas e cantos seguem o tema: use `applyTheme` ou `PingaTheme`.

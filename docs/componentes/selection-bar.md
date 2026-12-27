# SelectionBar

A barra que aparece quando há itens na seleção: quantos são, quais são, o que dá para fazer com eles e o que aconteceu.

<!-- busca: seleção, ações em lote, em massa, barra flutuante, selecionados, bulk -->
<!-- grupo: Dados -->
<!-- peso: SelectionBar 15 -->

## Quando usar
- Agir sobre vários registros de uma tabela, uma lista ou um quadro.

## Quando não usar
- Uma ação sobre um registro só: use `rowActions` da [DataTable](data-table.md) ou um [menu](dropdown-menu.md).
- Ações que valem sem seleção nenhuma: elas ficam no [cabeçalho da página](page-header.md).

## Uso
```tsx
import { SelectionBar } from "pingaui";

const caixa = useRef<HTMLDivElement>(null);

<div ref={caixa}>
  <DataTable label="Clientes" columns={colunas} rows={clientes} getRowId={getId} selectable selectedIds={ids} onSelectedIdsChange={setIds} />
  <SelectionBar
    container={caixa} count={ids.length} noun={["cliente", "clientes"]} onClear={() => setIds([])}
    actions={[{ id: "arquivar", label: "Arquivar", done: ["arquivado", "arquivados"], onAction: ({ ids }) => api.arquivar(ids) }]}
  />
</div>
```

Deixe a barra sempre na página, também com `count={0}`: é assim que ela entra, sai e fala com o leitor de tela.

## Onde ela fica
| Lista | Como usar |
|---|---|
| Rola por dentro, como a `DataTable` | uma `<div>` em volta das duas, e o `ref` dela em `container` |
| Sua, numa caixa que rola ou na própria página | a barra por último, depois da lista, sem `container` |
| Longe da barra, ou espalhada pela tela | `position="fixed"`, presa ao pé da janela |

Nada fica embaixo dela. Sem `container`, a barra ocupa lugar no fim da lista. Com ele, a altura medida vai para `--g-list-end` na caixa: a `DataTable` já abre esse espaço, e uma lista sua usa `margin-bottom: var(--g-list-end, 0px)` no conteúdo que rola. Perto do pé da janela, a altura também vai para `--g-bottom-bar` na página, e os avisos do [Toaster](toast.md) sobem acima da barra.

## Propriedades
| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `count` | `number` | obrigatória | quantos estão na seleção; com zero, a barra sai |
| `noun` | `[string, string]` | obrigatória | singular e plural: `["cliente", "clientes"]` |
| `actions` | `SelectionBarAction[]` | obrigatória | veja Ações |
| `onClear` | `() => void` | obrigatória | limpar a seleção |
| `total` | `number` | – | quantos existem ao todo |
| `onSelectAll` | `() => void \| Promise` | – | com `total`, mostra "Selecionar os 340" |
| `items` | `{ id, label, detail? }[]` | – | os selecionados, também os de outra página; a contagem passa a abrir a lista deles |
| `onRemoveItem` | `(id: string) => void` | – | botão de tirar cada item da seleção |
| `renderItems` | `() => ReactNode` | – | painel próprio no lugar da lista |
| `container` | `RefObject<HTMLElement>` | – | a caixa em volta de uma lista que rola por dentro |
| `position` | `"sticky" \| "fixed"` | `"sticky"` | presa ao pé da lista ou da janela |
| `shortcut` | `string \| null` | `"F6"` | leva o foco à barra e o devolve; `null` desliga |
| `labels` | `Partial<SelectionBarLabels>` | em português | todos os textos |
| `classNames` | por parte | – | veja Personalizar |

## Ações
| Propriedade | Tipo | Descrição |
|---|---|---|
| `id`, `label`, `icon` | `string`, `string`, `ReactNode` | o ícone é opcional |
| `onAction` | `({ ids, retry }) => void \| resultado \| Promise` | com promessa, a barra mostra andamento e resultado |
| `tone` | `"neutral" \| "primary" \| "danger"` | `primary` vale para uma só; `danger` fica por último, separada |
| `done` | `[string, string]` | `["arquivado", "arquivados"]`, para dizer "12 clientes arquivados" |
| `undo` | `() => void \| Promise` | mostra "Desfazer" na conclusão |
| `confirm` | `boolean \| string \| (n) => string` | pergunta antes, na própria barra |
| `affects` | `string[]` | os selecionados que a ação alcança, quando não são todos |
| `reason` | `string \| (n) => string` | por que os outros ficam de fora: "já estão" |

`ids` são os de `affects` ou, sem ele, os de `items`. Vem `undefined` quando a barra não conhece todos, como depois de "Selecionar os 340" com uma página carregada: ali quem sabe o que foi pedido é o sistema.

`onAction` pode devolver, direto ou pela promessa, `{ failed, undo, message }`. Com `failed` (os ids que não deram certo), a barra diz "9 arquivados, 3 falharam", mostra quais são e repete só esses. Rejeitar a promessa quer dizer que nada foi feito; a mensagem de um `Error` seu aparece, e a técnica do navegador, não. Uma ação sem promessa, sem `done` e sem resultado, como abrir uma janela, não anuncia nada.

Até quatro ações ficam à vista. O resto vai para "Mais", conforme a largura medida.

## Sobre o que se vai agir
- Passar o mouse ou focar a contagem abre a lista dos selecionados. Clicar, ou a seta para baixo, leva o foco a ela. São mostrados até 100, e depois "e mais 240".
- Uma ação com `affects` diz no botão quantos alcança: "Arquivar 9". Com o ponteiro ou o foco nela, uma dica explica ("3 não podem ser arquivados: já estão"), e as linhas à vista mostram quem entra e quem fica de fora. As linhas da `DataTable` já se identificam; numa lista sua, ponha `data-row-id` em cada uma.
- Se `affects` vier vazio, a ação espera, com o motivo.

## Estados
`data-status` na barra traz o estado.

| Estado | O que aparece |
|---|---|
| `selecao` | contagem e ações |
| `confirmar` | a pergunta, com o foco em "Cancelar" |
| `pending` | o botão acionado mostra o andamento, e os outros esperam |
| `feito` | "12 clientes arquivados", com "Desfazer" se houver. Sem ele, sai depois de 4 segundos |
| `parcial` | "9 arquivados, 3 falharam", com "Tentar de novo (3)" |
| `erro` | o que houve, com "Tentar de novo" |

O resultado continua na tela mesmo que a seleção esvazie. Marcar mais um item volta à contagem.

## Teclado
| Tecla | O que faz |
|---|---|
| F6 (`shortcut`) | da lista à primeira ação; de novo, de volta ao item de onde se saiu |
| Esc | fecha o que está aberto por cima, depois a pergunta ou o resultado, e por fim limpa a seleção. Só com o foco na lista ou na barra, e nunca de dentro de um campo de texto |
| Seta para baixo | na contagem, entra na lista dos selecionados; dentro dela, setas, Home e End andam |

## Acessibilidade
- A contagem é falada quando os cliques param, e não a cada um.
- Botões que esperam usam `aria-disabled`, e o foco continua neles. Quando a barra sai, o foco volta à lista.
- O segundo clique de um duplo clique não aciona o botão que apareceu embaixo do ponteiro.

## Personalizar
Partes de `classNames`: `bar`, `count`, `action`, `clear` e `panel`. `className`, `style`, `ref` e os outros atributos vão para o trilho, a caixa transparente que prende a barra.

| Variável | Padrão | O que muda |
|---|---|---|
| `--g-selection-bar-gap` | `16px`; `12px` até 600 px | distância até a borda de baixo |
| `--g-selection-bar-height` | `48px` | altura mínima |
| `--g-selection-bar-radius` | `18px`, conforme `shape` | cantos |
| `--g-selection-bar-panel` | `280px` | largura da lista dos selecionados |

O material é o vidro do tema, e fica sólido com `material: "solid"` ou quando a pessoa pede menos transparência.

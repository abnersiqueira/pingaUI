# Peek

A prévia de um item de lista ou tabela, presa à linha: Espaço mostra, as setas trocam, Enter abre de verdade.

<!-- busca: prévia, espiar, conferir, pré-visualização, tabela, lista, linha, quick look -->
<!-- grupo: Camadas -->
<!-- peso: Peek 9 -->

## Quando usar
- Conferir vários registros seguidos sem abrir nenhum: pedidos, conversas, lojas, arquivos.

## Quando não usar
- Editar: a prévia é de leitura. Use [Drawer](drawer.md) ou [Dialog](dialog.md).
- Um gatilho solto, como o nome de uma pessoa num texto: use [HoverCard](hover-card.md).

| | Peek | [HoverCard](hover-card.md) | [Popover](popover.md) | [Drawer](drawer.md) |
|---|---|---|---|---|
| Preso a | uma lista inteira; uma prévia só, que muda de linha | um gatilho | um botão | nada |
| Abre com | tecla, ou o dedo segurado | ponteiro parado ou foco | clique | clique |
| Foco | fica na lista; Tab entra | fica no gatilho | vai para dentro | vai para dentro, preso |
| Trocar de item | setas, sem fechar | um cartão por gatilho | não troca | não troca |
| Dado que demora | busca, cancela, repete | de quem usa | de quem usa | de quem usa |

## Uso
```tsx
import { DataTable, Peek } from "pingaui";

const caixa = useRef<HTMLDivElement>(null);

<div ref={caixa}><DataTable label="Pedidos" columns={colunas} rows={pedidos} getRowId={getId} /></div>
<Peek container={caixa} title={id => `Pedido ${id}`} getItem={(id, signal) => api.pedido(id, { signal })} onOpen={id => navegar(`/pedidos/${id}`)}>
  {pedido => <Resumo pedido={pedido} />}
</Peek>
```

A lista não sabe do Peek. As linhas da `DataTable` já se identificam; numa lista sua, ponha `data-row-id` em cada linha que aceita foco. O `ref` de `container` fica numa caixa que está sempre na página.

Se o dado já está na tela, não use `getItem`: `children` recebe o id, e a prévia acompanha o seu estado. Quando um item sai da lista, `title` pode ser chamado mais uma vez com o id dele: devolva `undefined`, como em `porId.get(id)?.nome`.

## Propriedades
| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `container` | `RefObject<HTMLElement>` | obrigatória | a caixa em volta da lista |
| `title` | `(id) => string \| undefined` | obrigatória | o nome do item, à vista antes de o dado chegar |
| `children` | `(item, id) => ReactNode` | obrigatória | o conteúdo; sem `getItem`, `item` é o próprio id |
| `getItem` | `(id, signal) => item \| Promise` | – | busca o que a lista não tem |
| `onOpen` | `(id) => void` | – | abrir de verdade: Enter ou o botão "Abrir", que só aparece com ela |
| `shortcut` | `string \| null` | `"space"` | como em `"p"` ou `"mod+i"`; `null` desliga |
| `itemId` | `string \| null` | – | o item à mostra, quando quem controla é você |
| `defaultItemId` | `string \| null` | `null` | já começa aberta neste item |
| `onItemIdChange` | `(id \| null) => void` | – | avisa ao abrir, trocar e fechar |
| `side` | `"right" \| "left" \| "bottom" \| "top"` | o lado com espaço | preferência de lado |
| `labels` | `Partial<PeekLabels>` | em português | todos os textos |
| `classNames` | por parte | – | veja Personalizar |

Para quem usa o mouse, um botão na linha pode controlar `itemId`, como no primeiro exemplo. Ali, dê a `rowActions` sempre a mesma função (`useCallback`): senão, cada troca redesenha todas as linhas da tabela.

## O Espaço continua de quem já o usa
A prévia só fica com a tecla se ninguém a quis antes. Botão, caixa de marcar, campo e texto editável dentro da linha continuam com ela, e também uma lista com `aria-multiselectable` ou que chame `preventDefault()`. **Na `DataTable` com `selectable`, o Espaço seleciona: dê outro atalho à prévia, como `shortcut="p"`.**

## Estados
`data-status` na prévia traz o estado.

| Estado | O que aparece |
|---|---|
| `ready` | o conteúdo |
| `loading` | título e posição na hora, e linhas cinza com a altura do conteúdo anterior |
| `error` | `getItem` falhou: "Tentar de novo" |
| `denied` | `getItem` falhou com um erro de `status` 403 |
| `empty` | `getItem` devolveu `null`, ou `children` não tem o que mostrar |

- O conteúdo de um item nunca aparece no outro. A resposta que chega atrasada é jogada fora, e o `signal` dela, cancelado. Com a seta segurada, o pedido espera a pessoa parar.
- A prévia não guarda o que buscou: voltar a um item pede de novo. Se isso pesar, guarde do seu lado.
- A lista rola, e a prévia vai com a linha; quando a linha some da vista, ela fecha. A lista reordena, e ela acompanha o item. O item sai da lista, ela fecha, e o foco vai para quem ficou no lugar.

## Teclado
| Tecla | O que faz |
|---|---|
| Espaço (`shortcut`) | mostra e esconde; segurada por mais de 300 ms, some ao soltar |
| Setas para cima e para baixo | trocam de item. Valem as da lista; numa que não as trata, o Peek anda pelas linhas |
| Enter | com a prévia aberta, chama `onOpen`; num link ou botão, a tecla é dele |
| Tab | entra na prévia, que rola com as setas; do fim dela, segue da linha |
| Esc | fecha a prévia, e só ela |

No toque, segurar a linha por 450 ms abre e fixa; mover o dedo cancela. Enquanto o Peek existe, segurar o texto de uma linha não o seleciona nem chama o menu do sistema. Tocar fora fecha.

## Acessibilidade
- O foco fica na lista. O leitor de tela ouve o título e a posição, "Pedido 1042, 3 de 24", quando a pessoa para de trocar.
- A posição vem de `aria-rowindex` ou `aria-posinset`, se a lista os tem, ou da ordem das linhas na página.
- A linha de origem tem cor e contorno; com cores forçadas, contorno.
- Só uma lista na vertical tem setas próprias do Peek. Numa grade de cartões, trate você as setas, e a prévia segue o foco.

## Personalizar
Partes de `classNames`: `header`, `title`, `position` e `body`. `className`, `style`, `ref` e os outros atributos vão para a prévia.

| Variável | Padrão | O que muda |
|---|---|---|
| `--g-peek-width` | `420px` | largura |
| `--g-peek-height` | `60dvh` | altura máxima |
| `--g-peek-radius` | `--g-radius-panel` | cantos |
| `--g-peek-light` | destaque a 16% | a luz da linha de origem; vai na lista |

A prévia é de vidro espesso, com o cabeçalho mais transparente que o corpo, e fica sólida com `material: "solid"` ou quando a pessoa pede menos transparência.

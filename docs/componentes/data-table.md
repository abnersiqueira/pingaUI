# DataTable

Lista de registros com ordenação, seleção e rolagem rápida, mesmo com milhares de linhas.

<!-- busca: tabela, lista, grade, registros -->
<!-- grupo: Dados -->

## Quando usar
- Comparar, ordenar e selecionar registros.
- Listas longas: só as linhas visíveis são desenhadas.

## Quando não usar
- Editar células: use [DataGrid](data-grid.md).
- Filtrar: junte com a [FilterToolbar](filter-toolbar.md).

## Uso
```tsx
import { DataTable } from "pingaui";

const columns = [{ key: "nome", header: "Nome" }]; // fora do componente
const getId = (c: Cliente) => c.id;

<DataTable label="Clientes" columns={columns} rows={clientes} getRowId={getId} />
```

Mantenha `columns`, `rows`, `rowActions`, `onSelectedIdsChange` e `getRowId` estáveis (fora do componente ou memorizados), para as linhas não serem redesenhadas à toa.

## Propriedades
| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `label` | `string` | obrigatória | nome da tabela para leitores de tela |
| `columns` | `Column<T>[]` | obrigatória | veja Colunas |
| `rows` | `T[] \| undefined` | obrigatória | os registros |
| `getRowId` | `(row: T) => string` | obrigatória | id único de cada linha |
| `loading` | `boolean` | `false` | dados antigos continuam na tela |
| `error` | `unknown` | – | com dados, vira um aviso acima deles |
| `onRetry` | `() => void` | – | mostra "Tentar de novo" |
| `sort` | `{ key, dir: "asc" \| "desc" } \| null` | – | ordenação controlada de fora |
| `defaultSort` | `Sort` | `null` | ordenação inicial |
| `onSortChange` | `(sort: Sort) => void` | – | avisa quando muda |
| `manualSort` | `boolean` | `false` | o servidor ordena |
| `selectable` | `boolean` | `false` | mostra as caixas de seleção |
| `selectedIds` | `string[]` | – | seleção controlada de fora |
| `onSelectedIdsChange` | `(ids: string[]) => void` | – | avisa quando muda |
| `rowActions` | `(row: T) => ReactNode` | – | ações por linha |
| `actionsWidth` | `number` | `120` | largura da coluna de ações, em px |
| `onEndReached` | `() => void` | – | carregar mais ao chegar ao fim |
| `height` | `number` | `480` | altura, em px |
| `density` | `"comfortable" \| "compact"` | a do `<html>` | linhas de 44 px ou 36 px; em tela de toque, sempre 44 px |
| `emptyMessage` | `ReactNode` | `"Nada por aqui ainda"` | mensagem sem registros; aceita um [EmptyState](empty-state.md) |
| `labels` | `Partial<DataTableLabels>` | em português | `loading`, `loadError`, `refreshError`, `retry`, `selectAll`, `actions` e `selectRow(nome)` |

## Colunas
| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `key` | `string` | obrigatória | campo do registro |
| `header` | `string` | obrigatória | título da coluna |
| `value` | `(row: T) => unknown` | `row[key]` | valor para ordenar e exibir |
| `cell` | `(row: T) => ReactNode` | – | desenho próprio. Sem ele, datas saem como 15/01/2026, decimais como 1.234,5 e booleanos como Sim ou Não; inteiros ficam sem separador, então use `cell` em valores. Use também em datas sem hora vindas do servidor, que podem aparecer um dia antes |
| `width` | `number \| string` | divide o espaço | número em px, ou texto em px ou rem; mínimo de 120 px no padrão |
| `sortable` | `boolean` | `true` | permite ordenar |
| `align` | `"start" \| "end"` | `"start"` | use `"end"` em valores |

Texto que não cabe é cortado com reticências e aparece inteiro só sob o mouse. Dê largura suficiente às colunas de valor e ofereça um caminho até o registro completo, como um link em `cell` ou uma ação da linha.

## Hierarquia
A primeira coluna diz quem é: sai mais forte, e as outras recuam. Colunas com `align: "end"` ficam com a cor do texto. Números têm a mesma largura em toda a tabela, então os valores se alinham pela direita. Ponha primeiro a coluna que identifica o registro.

## Ordenação
Clicar no título ordena; clicar de novo inverte, e a seta gira. As linhas à vista que continuam à vista deslizam até o novo lugar. Se menos da metade continua, a troca é seca. Com `manualSort`, elas deslizam quando as linhas novas chegam. Nada se move ao rolar, carregar mais, andar pelo teclado ou atualizar os dados.

## Seleção e dados do servidor
Shift seleciona um intervalo. Ids que somem de uma atualização bem-sucedida saem da seleção. Com `manualSort` e carga em partes, voltar à primeira parte desmarca linhas das seguintes.

Para manter a seleção entre páginas, controle `selectedIds` e junte aos ids recebidos os que são de outras páginas.

Para agir sobre os selecionados, ponha a [SelectionBar](selection-bar.md) na mesma caixa da tabela.

## Estados
O estado atual fica em `data-state`.

| Estado | Quando | O que aparece |
|---|---|---|
| `loading` | sem dados e `loading` | "Carregando…" no lugar da tabela |
| `empty` | sem dados | `emptyMessage`; `height` vira altura mínima, para a mensagem não ser cortada |
| `error` | sem dados e `error` | mensagem no lugar da tabela, com "Tentar de novo" se houver `onRetry` |
| `ready` | com dados | as linhas; se a atualização falhou, um aviso acima delas |
| `refreshing` | com dados e `loading` | as linhas antigas e uma marca no cabeçalho |

## Teclado
| Tecla | O que faz |
|---|---|
| Setas para cima e para baixo | andam entre linhas |
| PageUp e PageDown | andam uma página |
| Home e End | vão à primeira e à última linha |
| Espaço | seleciona a linha |
| Tab | passa pelos controles da linha ativa e sai da tabela |

## Acessibilidade
- Informa o total de linhas, a posição de cada uma e a ordenação atual a leitores de tela.
- Com "reduzir movimento", as linhas trocam de lugar na hora.
- Carregando, lista vazia e cada falha de atualização são anunciados. Ao acionar "Tentar de novo", o foco fica na tabela.
- A linha em foco continua desenhada ao rolar, para o foco não se perder.
- Os controles de `cell` e `rowActions` saem do caminho do Tab nas linhas inativas. O ajuste acontece quando a linha redesenha: um controle que aparece sozinho depois, ou que muda o próprio `tabIndex`, fica de fora.

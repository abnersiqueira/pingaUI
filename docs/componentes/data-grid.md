# DataGrid

Planilha editável: a pessoa anda pelas células, digita, cola do Excel, e cada mudança salva sozinha.

<!-- busca: planilha, excel, editar célula, grade editável, colar, spreadsheet -->
<!-- peso: DataGrid 15 -->
<!-- grupo: Dados -->

## Quando usar
- Mudar muitos registros de uma vez: funil do CRM, metas, preços, configurações.
- Levar e trazer dados do Excel e do Google Planilhas.
- Listas longas: 10.000 linhas e 20 colunas só desenham o que está à vista.

## Quando não usar
- Só consultar, ordenar ou selecionar registros: use [DataTable](data-table.md). Ela tem ordenação e ações por linha; a DataGrid, não.
- Lista curta, com ordenação e linhas marcáveis, em `<table>`: use [SortableDataTable](sortable-data-table.md).
- Mudar um registro com muitos campos, ou campos que dependem uns dos outros: use um formulário.
- Fórmulas e formatação por célula: isto não é um editor de planilhas.

## Uso
```tsx
import { DataGrid } from "pingaui";

const columns = [ // fora do componente
  { key: "empresa", header: "Empresa" },
  { key: "valor", header: "Valor", type: "money" },
];
const getId = (n: Negocio) => n.id;

<DataGrid label="Negócios" columns={columns} rows={rows} getRowId={getId} onChange={salvar} />
```

A grade não guarda os dados: ela avisa o que mudou, e o sistema devolve `rows` novas.

```tsx
const salvar = async (changes: DataGridChange<Negocio>[]) => {
  await api.salvar(changes); // [{ id, key, value, previous, row }]
  setRows(rows => aplicar(rows, changes));
};
```

Enquanto a promessa não termina, a célula já mostra o valor novo. Por isso, mude `rows` só depois de salvar. Uma colagem de 1.000 células chega em uma chamada só: junte as mudanças por linha antes de aplicar, em vez de percorrer tudo a cada uma. Mantenha `columns`, `getRowId`, `labels` e `classNames` estáveis (fora do componente ou memorizados), para as linhas não serem redesenhadas à toa.

## Propriedades
| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `label` | `string` | obrigatória | nome da grade para leitores de tela |
| `columns` | `DataGridColumn<T>[]` | obrigatória | veja Colunas |
| `rows` | `T[] \| undefined` | obrigatória | os registros |
| `getRowId` | `(row: T) => string` | obrigatória | id único de cada linha |
| `onChange` | `(changes, source) => void \| DataGridFailure[] \| Promise<…>` | – | veja Salvar. Sem ela, a grade inteira é só leitura |
| `onAddRow` | `() => void \| string \| Promise<…>` | – | mostra "Nova linha". Devolva o id da linha criada para o foco ir até ela; sem o id, ele vai à última |
| `loading` | `boolean` | `false` | dados antigos continuam na tela |
| `error` | `unknown` | – | com dados, vira um aviso no rodapé |
| `onRetry` | `() => void` | – | mostra "Tentar de novo" quando `error` |
| `emptyMessage` | `ReactNode` | `"Nada por aqui ainda"` | mensagem sem registros |
| `freezeFirstColumn` | `boolean` | `false` | a primeira coluna não sai do lugar; em tela estreita, ocupa no máximo metade |
| `defaultColumnWidths` | `Record<string, number>` | – | larguras guardadas da última vez, por `key` |
| `onColumnWidthsChange` | `(widths) => void` | – | avisa ao soltar, para guardar |
| `maxHeight` | `number` | `480` | altura máxima da área que rola, em px |
| `density` | `"comfortable" \| "compact"` | a do tema | linhas de 40 px ou 32 px; em tela de toque, no mínimo 44 px |
| `appearance` | `"panel" \| "flat" \| "none"` | `"panel"` | a superfície em volta |
| `actions` | `ReactNode` | – | no rodapé, à direita |
| `labels` | `Partial<DataGridLabels>` | em português | todos os textos |
| `classNames` | `Partial<Record<DataGridPart, string>>` | – | veja Personalizar |

Aceita também `ref`, `className`, `style` e os atributos de uma `<div>`.

## Colunas
| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `key` | `string` | obrigatória | campo do registro |
| `header` | `string` | obrigatória | título da coluna |
| `type` | `"text" \| "number" \| "money" \| "date" \| "select" \| "checkbox"` | `"text"` | muda o editor, a leitura e o alinhamento |
| `value` | `(row: T) => unknown` | `row[key]` | de onde vem o valor |
| `options` | `{ value, label }[]` | – | as opções de `select` |
| `width` | `number` | divide a sobra | em px |
| `minWidth` | `number` | `64` | em px |
| `align` | `"start" \| "end"` | `"end"` em número e R$ | alinhamento |
| `readOnly` | `boolean \| (row: T) => boolean` | `false` | não edita, não cola por cima, não preenche |
| `validate` | `(value, row) => string \| null` | – | devolve a mensagem quando o valor não serve |
| `format` | `(value, row) => string` | a do tipo | como o valor aparece, e como é copiado |
| `parse` | `(text, row) => unknown` | a do tipo | lê o que foi digitado ou colado; `undefined` recusa |
| `render` | `({ value, row, text }) => ReactNode` | – | desenho próprio. Em um botão ou link, use `tabIndex={-1}` |
| `editor` | `({ value, row, text, label, initialText, commit, cancel }) => ReactNode` | – | editor próprio. O primeiro controle recebe o foco; chame `commit(valor)` para gravar |

| Tipo | Valor | O que aceita ao digitar e colar |
|---|---|---|
| `text` | `string` | tudo, com quebra de linha |
| `number` | `number \| null` | `1.234,5`, `1234,5`, `1,234.5`, `(12)`, `−12`. Um ponto seguido de três números é milhar: `1.234` é mil duzentos e trinta e quatro. Acima de 15 algarismos é recusado, porque perderia precisão: para documento e código, use `text` |
| `money` | `number \| null` | o mesmo, com ou sem `R$`; fica com duas casas |
| `date` | `"aaaa-mm-dd" \| null` | `31/12/2026`, `31/12/26`, `31/12`, `31122026`, `2026-12-31`. No toque, abre o calendário do aparelho |
| `select` | `string \| null` | o nome ou o valor da opção, sem ligar para acento e maiúscula |
| `checkbox` | `boolean` | Sim, Não, verdadeiro, falso, 1, 0 |

## Salvar
`onChange` recebe todas as mudanças de um gesto juntas, e de onde vieram: `edit`, `paste`, `fill`, `clear`, `undo`, `redo`, `retry` ou `discard`.

| O que ela devolve | O que a célula faz |
|---|---|
| nada | mostra o que estiver em `rows` |
| uma promessa | mostra o valor novo, "Salvando", e depois o que estiver em `rows` |
| uma promessa que falha | guarda o que foi digitado, marca a célula e oferece "Tentar de novo" e "Descartar" |
| `[{ id, key, message }]`, direto ou na promessa | só essas falharam; as outras foram salvas |

Dois valores seguidos na mesma célula vão um de cada vez, na ordem. Se o primeiro falha e já existe um segundo, a falha é ignorada. A mensagem técnica do erro não aparece: use `labels.saveError` para traduzir.

Um valor recusado por `validate`, ou que o tipo não lê, não chega a `onChange`. Com Enter ou Tab, o campo continua aberto, com a mensagem. Saindo com um clique, o texto fica na célula, marcado. O rodapé conta o que falta resolver e leva até lá. Esses textos vivem só na grade: se ela sair da tela, somem.

## Copiar e colar
Copia em texto separado por tabulação, como as planilhas. Números saem sem `R$` nem milhar (`-1234,50`), para o Excel em português ler como número. Um valor só, colado em um intervalo, preenche o intervalo; um bloco que cabe um número exato de vezes se repete. O que passa do fim da grade é contado no rodapé: colar não cria linhas.

**Fórmulas.** Um texto que começa com `=`, `+`, `-` ou `@` viraria fórmula ao ser colado no Excel, e uma fórmula pode mandar dados para fora. Um cliente mal-intencionado consegue escrever isso no próprio nome. Por isso, ao copiar, esse texto sai com um apóstrofo na frente (`'=SOMA(A1)`). Ficam como estão:
- células de número, R$ e data, inclusive negativas;
- textos com `+` ou `-` seguidos só de algarismos e `( ) . , - /`, como `+55 (11) 98765-4321` e `-12`.

Ao colar de volta na grade, o apóstrofo sai, e o texto volta igual. A única troca: `- ligar amanhã` também ganha o apóstrofo. A grade não exporta arquivo: se o sistema gerar um CSV, precisa da mesma proteção.

## Teclado
| Tecla | O que faz |
|---|---|
| Setas | andam entre as células; com Ctrl, vão até a borda |
| Tab e Shift+Tab | célula seguinte e anterior, passando de linha |
| Esc e depois Tab | sai da grade |
| Home e End | começo e fim da linha; com Ctrl, da grade |
| PageUp e PageDown | uma página |
| Shift com qualquer uma das setas, Home, End ou página | aumenta o intervalo |
| Ctrl+A | escolhe tudo |
| Enter ou F2 | edita; em só leitura, mostra o texto inteiro |
| Letra ou número | edita por cima |
| Espaço | marca e desmarca |
| Enter, Shift+Enter, Tab no editor | grava e vai para baixo, para cima ou para o lado |
| Alt+Enter no editor | quebra linha |
| Esc no editor | desiste |
| Delete ou Backspace | limpa o intervalo |
| Ctrl+C, Ctrl+X, Ctrl+V | copia, recorta e cola |
| Ctrl+D, Ctrl+R | preenche para baixo e para a direita |
| Ctrl+Z, Ctrl+Shift+Z ou Ctrl+Y | desfaz e refaz, até 100 passos |
| Shift+Tab, a partir da grade | vai à divisa da coluna; as setas mudam a largura, e com Shift o passo é maior |

No Mac, Cmd no lugar de Ctrl.

## Toque
Tocar escolhe, tocar de novo edita. Arrastar rola a grade, nunca a página de lado. A alça no canto da célula escolhida preenche. No toque não dá para marcar um intervalo, copiar nem desfazer.

## Estados
O estado atual fica em `data-status`: `loading`, `empty`, `error`, `ready` ou `refreshing`. Em cada célula, `data-nota` diz `saving`, `error` ou `invalid`, sempre com um desenho além da cor.

## Acessibilidade
- Segue o padrão `grid` da ARIA: um só ponto de Tab, posição e total de linhas e colunas, só leitura, seleção e erro por célula.
- Ao entrar, o leitor de tela ouve como andar, editar e sair.
- Seleção, cópia, colagem, salvamento e falha são anunciados no rodapé.
- A célula ativa continua desenhada ao rolar, para o foco não se perder. Se a linha dela some, o foco vai para a que ficou no lugar.
- Se entram linhas acima, a célula ativa e a edição aberta acompanham a linha.

## Personalizar
Cores, cantos e densidade vêm do tema, do app inteiro ou só de um trecho, com `PingaTheme`.

| Parte em `classNames` | O que é |
|---|---|
| `scroller` | a área que rola |
| `header`, `headerCell` | o cabeçalho e cada título |
| `row`, `cell` | cada linha e cada célula |
| `editor`, `options` | o campo aberto e a lista de opções |
| `message` | a mensagem junto da célula |
| `footer` | o rodapé |
| `state` | carregando, vazio e erro |

| Variável | Padrão | O que muda |
|---|---|---|
| `--g-data-grid-row` | a altura dos controles do tema | altura da linha, em qualquer unidade |
| `--g-data-grid-column` | `160px` | largura das colunas sem `width` |
| `--g-data-grid-pad` | `14px` | espaço nas laterais da célula |
| `--g-data-grid-text` | `var(--g-fs-md)` | tamanho da letra |
| `--g-data-grid-bg` | o da `appearance` | fundo. Precisa ser opaco: a coluna presa passa por cima das outras |

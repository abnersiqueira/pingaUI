# TreeTable

Tabela com linhas que abrem em níveis.

<!-- busca: tabela, hierarquia -->
<!-- grupo: Dados -->

## Uso
```tsx
import { TreeTable } from "pingaui";

export default () => <TreeTable label="Setores" defaultExpanded={["at"]} columns={[{ id: "nome", header: "Setor", cell: (d: { nome: string; n: number }) => d.nome }, { id: "n", header: "Pessoas", align: "end", cell: d => d.n, sortValue: d => d.n }]} rows={[{ id: "at", data: { nome: "Atendimento", n: 14 }, children: [{ id: "n1", data: { nome: "Nível 1", n: 9 } }, { id: "n2", data: { nome: "Nível 2", n: 5 } }] }, { id: "v", data: { nome: "Vendas", n: 6 } }]} />;
```

## Propriedades
### TreeTableRow
| Propriedade | Tipo | Padrão |
|---|---|---|
| `id` | `string` | obrigatória |
| `data` | `T` | obrigatória |
| `children` | `TreeTableRow<T>[]` | – |
| `hasChildren` | `boolean` | – |

### TreeTableCellContext
| Propriedade | Tipo | Padrão |
|---|---|---|
| `row` | `TreeTableRow<T>` | obrigatória |
| `depth` | `number` | obrigatória |
| `expanded` | `boolean` | obrigatória |

### TreeTableColumn
| Propriedade | Tipo | Padrão |
|---|---|---|
| `id` | `string` | obrigatória |
| `header` | `string` | obrigatória |
| `cell` | `(data: T, context: TreeTableCellContext<T>) => ReactNode` | obrigatória |
| `sortValue` | `(data: T) => string \| number` | – |
| `width` | `string` | – |
| `align` | `"start" \| "end"` | – |
| `hideBelow` | `number` | – |

### TreeTableSort
| Propriedade | Tipo | Padrão |
|---|---|---|
| `columnId` | `string` | obrigatória |
| `direction` | `"ascending" \| "descending"` | obrigatória |

### TreeTableProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `rows` | `TreeTableRow<T>[]` | obrigatória |
| `columns` | `TreeTableColumn<T>[]` | obrigatória |
| `label` | `string` | obrigatória |
| `expanded` | `string[]` | – |
| `defaultExpanded` | `string[]` | `[]` |
| `onExpandedChange` | `(ids: string[]) => void` | – |
| `selectable` | `boolean` | `false` |
| `selected` | `string[]` | – |
| `defaultSelected` | `string[]` | `[]` |
| `onSelectedChange` | `(ids: string[]) => void` | – |
| `sort` | `TreeTableSort \| null` | – |
| `defaultSort` | `TreeTableSort \| null` | `null` |
| `onSortChange` | `(sort: TreeTableSort \| null) => void` | – |
| `loadChildren` | `(row: TreeTableRow<T>) => Promise<TreeTableRow<T>[]>` | – |
| `rowLabel` | `(data: T) => string` | – |
| `onRowActivate` | `(row: TreeTableRow<T>) => void` | – |
| `maxHeight` | `number \| string` | – |
| `emptyState` | `ReactNode` | – |
| `className` | `string` | – |
| `ref` | `Ref<HTMLDivElement>` | – |

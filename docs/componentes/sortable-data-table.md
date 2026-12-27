# SortableDataTable

Tabela que ordena e seleciona, para poucas linhas.

<!-- busca: tabela, ordenar -->
<!-- grupo: Dados -->

## Uso
```tsx
import { SortableDataTable } from "pingaui";

export default () => <SortableDataTable rowKey="id" selectable caption="Clientes" columns={[{ key: "nome", label: "Nome", sortable: true }, { key: "conversas", label: "Conversas", sortable: true, numeric: true }]} rows={[{ id: "1", nome: "Ana Souza", conversas: 12 }, { id: "2", nome: "Bruno Lima", conversas: 7 }, { id: "3", nome: "Carla Dias", conversas: 21 }]} />;
```

## Propriedades
### SortState
| Propriedade | Tipo | Padrão |
|---|---|---|
| `key` | `string` | obrigatória |
| `direction` | `SortDirection` | obrigatória |

### DataColumn
| Propriedade | Tipo | Padrão |
|---|---|---|
| `key` | `string` | obrigatória |
| `label` | `string` | obrigatória |
| `sortable` | `boolean` | – |
| `render` | `(value: unknown, row: T) => ReactNode` | – |
| `numeric` | `boolean` | – |
| `width` | `number \| string` | – |

### SortableDataTableProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `rows` | `T[]` | obrigatória |
| `columns` | `DataColumn<T>[]` | obrigatória |
| `rowKey` | `keyof T \| ((row: T) => string)` | obrigatória |
| `caption` | `string` | `"Tabela de dados"` |
| `emptyMessage` | `string` | `"Nenhuma linha para mostrar"` |
| `defaultSort` | `SortState` | – |
| `onSortChange` | `(sort: SortState) => void` | – |
| `selectable` | `boolean` | `false` |
| `selectedKeys` | `string[]` | – |
| `defaultSelectedKeys` | `string[]` | `[]` |
| `onSelectionChange` | `(keys: string[]) => void` | – |
| `itemName` | `{ one: string; other: string }` | `{ one: "linha", other: "linhas" }` |

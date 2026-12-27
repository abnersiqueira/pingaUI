# ExpandingSearch

Busca que abre a partir do ícone e mostra resultados.

<!-- busca: buscar, pesquisa -->
<!-- grupo: Campos -->

## Uso
```tsx
import { ExpandingSearch } from "pingaui";

export default () => <ExpandingSearch label="Buscar" placeholder="Buscar páginas" items={[{ id: "1", title: "Clientes", group: "Páginas" }, { id: "2", title: "Conversas", group: "Páginas" }, { id: "3", title: "Relatórios", group: "Páginas" }]} suggestions={[{ id: "1", title: "Clientes" }]} />;
```

## Propriedades
### ExpandingSearchItem
| Propriedade | Tipo | Padrão |
|---|---|---|
| `id` | `string` | obrigatória |
| `title` | `string` | obrigatória |
| `meta` | `string` | – |
| `group` | `string` | – |
| `icon` | `ReactNode` | – |
| `keywords` | `string[]` | – |

### ExpandingSearchProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | obrigatória |
| `items` | `ExpandingSearchItem[]` | obrigatória |
| `suggestions` | `ExpandingSearchItem[]` | – |
| `suggestionsLabel` | `string` | `"Recentes"` |
| `placeholder` | `string` | – |
| `onSelect` | `(item: ExpandingSearchItem) => void` | – |
| `onExpandedChange` | `(expanded: boolean) => void` | – |
| `expandedWidth` | `number` | `360` |
| `maxResults` | `number` | `6` |
| `anchor` | `"start" \| "center" \| "end"` | `"end"` |
| `emptyHint` | `string` | `"Tente uma palavra mais curta ou confira a grafia."` |
| `className` | `string` | – |

# TreeView

Árvore de pastas e itens.

<!-- busca: árvore, pastas, arquivos -->
<!-- grupo: Dados -->

## Uso
```tsx
import { TreeView } from "pingaui";

export default () => <TreeView aria-label="Documentos" defaultExpandedIds={["contratos"]} nodes={[{ id: "contratos", label: "Contratos", children: [{ id: "2025", label: "2025.pdf" }, { id: "2026", label: "2026.pdf" }] }, { id: "marca", label: "Marca", children: [{ id: "logo", label: "logo.svg" }] }]} />;
```

## Propriedades
### TreeNode
| Propriedade | Tipo | Padrão |
|---|---|---|
| `id` | `string` | obrigatória |
| `label` | `string` | obrigatória |
| `children` | `TreeNode[]` | – |
| `icon` | `ReactNode` | – |

### TreeViewProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `nodes` | `TreeNode[]` | obrigatória |
| `defaultExpandedIds` | `string[]` | `[]` |
| `expandedIds` | `string[]` | – |
| `onExpandedChange` | `(expandedIds: string[]) => void` | – |
| `onSelect` | `(node: TreeNode) => void` | – |
| `"aria-label"` | `string` | `"Árvore de arquivos"` |

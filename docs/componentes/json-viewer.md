# JsonViewer

JSON em árvore, com busca e cópia do caminho.

<!-- busca: json, dados, api -->
<!-- grupo: Dados -->

## Uso
```tsx
import { JsonViewer } from "pingaui";

export default () => <JsonViewer label="Resposta" data={{ id: 42, nome: "Ana Souza", ativo: true, canais: ["whatsapp", "email"] }} />;
```

## Propriedades
### JsonViewerCopyDetail
| Propriedade | Tipo | Padrão |
|---|---|---|
| `kind` | `"value" \| "path"` | obrigatória |
| `path` | `string` | obrigatória |
| `text` | `string` | obrigatória |

### JsonViewerProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `data` | `unknown` | obrigatória |
| `rootName` | `string` | `"root"` |
| `defaultExpandDepth` | `number` | `1` |
| `expanded` | `string[]` | – |
| `defaultExpanded` | `string[]` | – |
| `onExpandedChange` | `(paths: string[]) => void` | – |
| `searchable` | `boolean` | `true` |
| `query` | `string` | – |
| `defaultQuery` | `string` | `""` |
| `onQueryChange` | `(query: string) => void` | – |
| `pageSize` | `number` | `50` |
| `copyable` | `boolean` | `true` |
| `onCopy` | `(detail: JsonViewerCopyDetail) => void` | – |
| `onSelect` | `(detail: { path: string; value: unknown; type: JsonValueType }) => void` | – |
| `showPath` | `boolean` | `true` |
| `maxHeight` | `number \| string` | `420` |
| `label` | `string` | `"JSON"` |
| `className` | `string` | – |

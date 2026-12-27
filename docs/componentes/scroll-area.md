# ScrollArea

Rolagem com barras finas e bordas que esmaecem.

<!-- busca: rolar, barra -->
<!-- grupo: Estrutura -->

## Uso
```tsx
import { ScrollArea } from "pingaui";

export default () => <ScrollArea maxHeight={160} label="Clientes"><div>{Array.from({ length: 20 }, (_, i) => <p key={i} style={{ margin: 0, padding: 8 }}>Cliente {i + 1}</p>)}</div></ScrollArea>;
```

## Propriedades
### ScrollAreaEdges
| Propriedade | Tipo | Padrão |
|---|---|---|
| `top` | `boolean` | obrigatória |
| `bottom` | `boolean` | obrigatória |
| `left` | `boolean` | obrigatória |
| `right` | `boolean` | obrigatória |

### ScrollAreaProps
Aceita também as de `Omit<HTMLAttributes<HTMLDivElement>, "onScroll">`.

| Propriedade | Tipo | Padrão |
|---|---|---|
| `children` | `ReactNode` | – |
| `orientation` | `"vertical" \| "horizontal" \| "both"` | `"vertical"` |
| `fade` | `number` | `28` |
| `scrollbars` | `"auto" \| "always"` | `"auto"` |
| `hideDelay` | `number` | `900` |
| `maxHeight` | `CSSProperties["maxHeight"]` | – |
| `snap` | `CSSProperties["scrollSnapType"]` | – |
| `label` | `string` | – |
| `wheelToHorizontal` | `boolean` | `true` |
| `viewportClassName` | `string` | – |
| `viewportStyle` | `CSSProperties` | – |
| `viewportRef` | `Ref<HTMLDivElement>` | – |
| `onScroll` | `(event: UIEvent<HTMLDivElement>) => void` | – |
| `onEdgeChange` | `(edges: ScrollAreaEdges) => void` | – |

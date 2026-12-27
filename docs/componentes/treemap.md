# Treemap

Partes de um todo em blocos, com aproximação.

<!-- busca: gráfico, hierarquia, blocos -->
<!-- grupo: Gráficos -->

## Uso
```tsx
import { Treemap } from "pingaui";

export default () => <Treemap label="Receita" data={{ id: "total", label: "Total", children: [{ id: "se", label: "Sudeste", children: [{ id: "sp", label: "São Paulo", value: 420 }, { id: "rj", label: "Rio de Janeiro", value: 210 }] }, { id: "ne", label: "Nordeste", children: [{ id: "pe", label: "Pernambuco", value: 160 }, { id: "ba", label: "Bahia", value: 140 }] }] }} />;
```

## Propriedades
### TreemapNode
| Propriedade | Tipo | Padrão |
|---|---|---|
| `id` | `string` | obrigatória |
| `label` | `string` | obrigatória |
| `value` | `number` | – |
| `color` | `number` | – |
| `children` | `TreemapNode[]` | – |

### TreemapProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `data` | `TreemapNode` | obrigatória |
| `label` | `string` | obrigatória |
| `formatValue` | `(value: number) => string` | – |
| `colorLabel` | `string` | – |
| `formatColor` | `(value: number) => string` | – |
| `colorDomain` | `[number, number]` | – |
| `focus` | `string` | – |
| `defaultFocus` | `string` | – |
| `onFocusChange` | `(id: string) => void` | – |
| `height` | `number` | `420` |
| `emptyLabel` | `string` | `"Ainda sem dados"` |
| `ref` | `Ref<HTMLElement>` | – |
| `className` | `string` | – |

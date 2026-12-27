# SlopeChart

Mudança entre dois momentos.

<!-- busca: gráfico, comparação -->
<!-- grupo: Gráficos -->

## Uso
```tsx
import { SlopeChart } from "pingaui";

export default () => <SlopeChart label="Atendimentos por setor" startLabel="Nov" endLabel="Dez" data={[{ key: "s", label: "Suporte", start: 320, end: 410 }, { key: "v", label: "Vendas", start: 280, end: 260 }, { key: "f", label: "Financeiro", start: 120, end: 190 }]} />;
```

Ao lado do valor final fica quanto ele mudou. Quem trocou de lugar mostra também a posição nova: `↑ 1º`. A linha em destaque é a que mais mudou; escolha outra em `highlightKey`, ou `null` para nenhuma.

## Propriedades
### SlopeItem
| Propriedade | Tipo | Padrão |
|---|---|---|
| `key` | `string` | obrigatória |
| `label` | `string` | obrigatória |
| `start` | `number` | obrigatória |
| `end` | `number` | obrigatória |

### SlopeChartProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `data` | `SlopeItem[]` | obrigatória |
| `label` | `string` | obrigatória |
| `startLabel` | `string` | obrigatória |
| `endLabel` | `string` | obrigatória |
| `formatValue` | `(value: number) => string` | – |
| `formatChange` | `(change: number, item: SlopeItem) => string` | – |
| `height` | `number` | – |
| `highlightKey` | `string \| null` | – |
| `activeKey` | `string \| null` | – |
| `onActiveChange` | `(key: string \| null) => void` | – |
| `ranks` | `boolean` | `true` |
| `emptyLabel` | `string` | `"Sem dados"` |
| `ref` | `Ref<HTMLElement>` | – |
| `className` | `string` | – |

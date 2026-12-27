# CardStack

Pilha de cartões para decidir um por vez.

<!-- busca: cartões, decidir, triagem -->
<!-- grupo: Dados -->

## Uso
```tsx
import { CardStack } from "pingaui";

export default () => <CardStack label="Triagem" items={[{ id: "1", nome: "Ana Souza" }, { id: "2", nome: "Bruno Lima" }, { id: "3", nome: "Carla Dias" }]} getKey={c => c.id} getLabel={c => c.nome} renderCard={c => <div style={{ padding: 20 }}>{c.nome}</div>} />;
```

A altura do cartão é `--g-card-stack-height` (`13rem`).

## Propriedades
### CardStackProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `items` | `T[]` | obrigatória |
| `getKey` | `(item: T) => string` | obrigatória |
| `getLabel` | `(item: T) => string` | obrigatória |
| `renderCard` | `(item: T) => ReactNode` | obrigatória |
| `onDecide` | `(item: T, decision: CardDecision) => void` | – |
| `onUndo` | `(item: T, decision: CardDecision) => void` | – |
| `onReset` | `() => void` | – |
| `labels` | `{ left: string; right: string }` | `{ left: "Passar", right: "Manter" }` |
| `outcomes` | `{ left: string; right: string }` | `{ left: "passou", right: "ficou" }` |
| `label` | `string` | `"Cartões"` |
| `renderEmpty` | `(reset: () => void) => ReactNode` | – |
| `className` | `string` | – |

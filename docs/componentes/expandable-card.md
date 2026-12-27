# ExpandableCard

Cartão que abre para mostrar mais.

<!-- busca: cartão, expandir -->
<!-- grupo: Estrutura -->

## Uso
```tsx
import { ExpandableCard } from "pingaui";

export default () => <ExpandableCard title="Resumo do pedido" description="3 itens">Entrega na sexta-feira, das 9h às 12h.</ExpandableCard>;
```

## Propriedades
### ExpandableCardProps
Aceita também as de `Omit<ComponentPropsWithoutRef<"article">, "title" \| "children" \| "onAnimationStart" \| "onAnimationEnd" \| "onAnimationIteration" \| "onDrag" \| "onDragStart" \| "onDragEnd" \| "onDragOver" \| "onDragLeave" \| "onDragEnter" \| "onDragExit" \| "onDrop">`.

| Propriedade | Tipo | Padrão |
|---|---|---|
| `title` | `string` | obrigatória |
| `description` | `string` | – |
| `children` | `ReactNode` | obrigatória |
| `defaultExpanded` | `boolean` | `false` |
| `width` | `number` | – |
| `expandedWidth` | `number` | – |

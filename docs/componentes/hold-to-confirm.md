# HoldToConfirm

Só confirma depois de segurar o botão.

<!-- busca: confirmar, segurar, excluir -->
<!-- grupo: Ações -->

## Uso
```tsx
import { HoldToConfirm } from "pingaui";

export default () => <HoldToConfirm label="Segure para excluir" confirmedLabel="Excluído" tone="danger" onConfirm={() => {}} />;
```

## Propriedades
### HoldToConfirmProps
Aceita também as de `Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" \| "onClick" \| "onDrag" \| "onDragEnd" \| "onDragStart" \| "onAnimationStart" \| "onAnimationEnd">`.

| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | obrigatória |
| `confirmedLabel` | `string` | `"Feito"` |
| `onConfirm` | `() => void` | obrigatória |
| `duration` | `number` | `1200` |
| `icon` | `ReactNode` | – |
| `tone` | `"accent" \| "danger" \| "neutral"` | `"accent"` |
| `confirmed` | `boolean` | – |
| `onHoldChange` | `(holding: boolean) => void` | – |

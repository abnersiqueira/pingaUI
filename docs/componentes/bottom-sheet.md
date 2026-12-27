# BottomSheet

Painel que sobe da base, com alturas de parada.

<!-- busca: painel, celular, modal -->
<!-- grupo: Camadas -->

## Uso
```tsx
import { BottomSheet, Button } from "pingaui";

export default () => <BottomSheet trigger={<Button variant="secondary">Abrir painel</Button>} title="Detalhes" description="Arraste para expandir.">Conteúdo do painel.</BottomSheet>;
```

## Propriedades
### BottomSheetProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `trigger` | `ReactNode` | – |
| `open` | `boolean` | – |
| `defaultOpen` | `boolean` | `false` |
| `onOpenChange` | `(open: boolean) => void` | – |
| `title` | `string` | obrigatória |
| `description` | `string` | – |
| `detents` | `number[]` | – |
| `initialDetent` | `number` | `0` |
| `onDetentChange` | `(index: number) => void` | – |
| `closeLabel` | `string` | `"Fechar"` |
| `className` | `string` | – |
| `children` | `ReactNode` | obrigatória |

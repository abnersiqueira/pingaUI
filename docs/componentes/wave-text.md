# WaveText

Onda que passa pelas letras.

<!-- busca: animação, título -->
<!-- grupo: Texto -->

## Uso
```tsx
import { WaveText } from "pingaui";

export default () => <WaveText as="h3" text="pingaUI" trigger="both" />;
```

## Propriedades
### WaveTextHandle
| Propriedade | Tipo | Padrão |
|---|---|---|
| `play` | `(from?: number) => void` | obrigatória |

### WaveTextProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `text` | `string` | obrigatória |
| `as` | `"h1" \| "h2" \| "h3" \| "h4" \| "p" \| "span" \| "div"` | `"span"` |
| `variant` | `WaveTextVariant` | `"wave"` |
| `trigger` | `"hover" \| "in-view" \| "both" \| "manual"` | `"both"` |
| `amplitude` | `number` | `0.4` |
| `stagger` | `number` | `0.032` |
| `color` | `string` | – |
| `ref` | `Ref<WaveTextHandle>` | – |
| `className` | `string` | – |
| `style` | `CSSProperties` | – |

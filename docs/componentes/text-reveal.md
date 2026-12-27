# TextReveal

Texto que aparece palavra por palavra.

<!-- busca: animação, título -->
<!-- grupo: Texto -->

## Uso
```tsx
import { TextReveal } from "pingaui";

export default () => <TextReveal as="h3" text="Atendimento que resolve" />;
```

## Propriedades
### TextRevealProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `text` | `string` | obrigatória |
| `as` | `"h1" \| "h2" \| "h3" \| "p"` | `"h2"` |
| `className` | `string` | – |
| `id` | `string` | – |
| `delay` | `number` | `0` |

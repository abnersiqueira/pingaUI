# TextShimmer

Brilho que passa pelo texto durante a espera.

<!-- busca: carregando, espera, ia -->
<!-- grupo: Texto -->

## Uso
```tsx
import { TextShimmer } from "pingaui";

export default () => <TextShimmer>Pensando na resposta…</TextShimmer>;
```

## Propriedades
### TextShimmerProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `children` | `string` | obrigatória |
| `active` | `boolean` | `true` |
| `duration` | `number` | `1.8` |
| `as` | `"span" \| "p" \| "div" \| "h2" \| "h3" \| "h4"` | `"span"` |
| `className` | `string` | – |
| `id` | `string` | – |

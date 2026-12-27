# InViewTitle

Título que anima quando entra na tela.

<!-- busca: animação, título, rolagem -->
<!-- grupo: Texto -->

## Uso
```tsx
import { InViewTitle } from "pingaui";

export default () => <InViewTitle as="h3" text="Tudo em um só lugar" variant="blur" />;
```

## Propriedades
### InViewTitleProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `text` | `string` | obrigatória |
| `variant` | `InViewTitleVariant` | `"blur"` |
| `as` | `"h1" \| "h2" \| "h3"` | `"h2"` |
| `lines` | `string[]` | – |
| `className` | `string` | – |
| `id` | `string` | – |
| `once` | `boolean` | `true` |

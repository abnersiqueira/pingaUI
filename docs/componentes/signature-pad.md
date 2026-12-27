# SignaturePad

Assinatura à mão, com exportação em SVG e PNG.

<!-- busca: assinar, desenho -->
<!-- grupo: Campos -->

## Uso
```tsx
import { SignaturePad } from "pingaui";

export default () => <SignaturePad signer="Ana Souza" fileName="assinatura" />;
```

## Propriedades
### InkPoint
| Propriedade | Tipo | Padrão |
|---|---|---|
| `x` | `number` | obrigatória |
| `y` | `number` | obrigatória |
| `p` | `number` | obrigatória |
| `t` | `number` | obrigatória |

### InkStroke
| Propriedade | Tipo | Padrão |
|---|---|---|
| `id` | `string` | obrigatória |
| `points` | `InkPoint[]` | obrigatória |
| `color` | `InkColor` | obrigatória |
| `width` | `InkWidth` | obrigatória |
| `at` | `number` | obrigatória |

### OutlineOptions
| Propriedade | Tipo | Padrão |
|---|---|---|
| `size` | `number` | obrigatória |
| `thinning` | `number` | – |
| `streamline` | `number` | – |
| `simulatePressure` | `boolean` | – |
| `taperStart` | `number` | – |
| `taperEnd` | `number` | – |
| `last` | `boolean` | – |

### SignaturePadProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `signer` | `string` | – |
| `hint` | `string` | `"Assine aqui"` |
| `defaultColor` | `InkColor` | `"black"` |
| `defaultWidth` | `InkWidth` | `"medium"` |
| `onChange` | `(strokes: InkStroke[]) => void` | – |
| `fileName` | `string` | `"signature"` |
| `label` | `string` | `"Área de assinatura"` |
| `className` | `string` | – |

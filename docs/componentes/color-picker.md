# ColorPicker

Cor por área, matiz ou código, com contraste.

<!-- busca: cor, hex, paleta -->
<!-- grupo: Campos -->

## Uso
```tsx
import { ColorPicker } from "pingaui";

export default () => <ColorPicker label="Cor da etiqueta" defaultValue="#0B63F0" />;
```

## Propriedades
### Hsva
| Propriedade | Tipo | Padrão |
|---|---|---|
| `h` | `number` | obrigatória |
| `s` | `number` | obrigatória |
| `v` | `number` | obrigatória |
| `a` | `number` | obrigatória |

### ColorSwatch
| Propriedade | Tipo | Padrão |
|---|---|---|
| `id` | `string` | obrigatória |
| `color` | `string` | obrigatória |

### ColorPickerProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `value` | `string` | – |
| `defaultValue` | `string` | `"#2F6BFF"` |
| `onValueChange` | `(hex: string) => void` | – |
| `background` | `string` | `"#FFFFFF"` |
| `label` | `string` | `"Cor"` |
| `swatches` | `ColorSwatch[]` | – |
| `defaultSwatches` | `ColorSwatch[]` | – |
| `onSwatchesChange` | `(swatches: ColorSwatch[]) => void` | – |
| `maxSwatches` | `number` | `7` |
| `defaultFormat` | `ColorFormat` | `"hex"` |
| `className` | `string` | – |

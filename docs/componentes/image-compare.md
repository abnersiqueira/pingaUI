# ImageCompare

Antes e depois, com divisória arrastável.

<!-- busca: imagem, antes, depois -->
<!-- grupo: Dados -->

## Uso
```tsx
import { ImageCompare } from "pingaui";

export default () => <ImageCompare aspectRatio="16 / 9" before={<div style={{ width: "100%", height: "100%", background: "linear-gradient(135deg, #26334f, #7688ab)" }} />} after={<div style={{ width: "100%", height: "100%", background: "linear-gradient(135deg, #0b63f0, #38b6ff)" }} />} />;
```

## Propriedades
### ImageCompareProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `before` | `ReactNode` | obrigatória |
| `after` | `ReactNode` | obrigatória |
| `position` | `number` | – |
| `defaultPosition` | `number` | `50` |
| `onPositionChange` | `(position: number) => void` | – |
| `orientation` | `"horizontal" \| "vertical"` | `"horizontal"` |
| `labels` | `[string, string] \| false` | `["Antes", "Depois"]` |
| `label` | `string` | `"Antes e depois"` |
| `aspectRatio` | `string` | `"3 / 2"` |
| `className` | `string` | – |

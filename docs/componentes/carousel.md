# Carousel

Slides com arraste, setas e rodízio.

<!-- busca: slides, imagens -->
<!-- grupo: Dados -->

## Uso
```tsx
import { Carousel } from "pingaui";

export default () => <Carousel label="Novidades">{["WhatsApp", "Relatórios", "Etiquetas"].map(t => <div key={t} style={{ display: "grid", placeItems: "center", height: 180, borderRadius: 20, background: "var(--pinga-surface-muted)" }}>{t}</div>)}</Carousel>;
```

## Propriedades
### CarouselProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | obrigatória |
| `children` | `ReactNode` | obrigatória |
| `index` | `number` | – |
| `defaultIndex` | `number` | `0` |
| `onIndexChange` | `(index: number) => void` | – |
| `slideSize` | `string` | `"min(80cqw, 340px)"` |
| `slideLabel` | `(index: number, count: number) => string` | – |
| `interval` | `number` | – |
| `autoplay` | `boolean` | `false` |
| `className` | `string` | – |

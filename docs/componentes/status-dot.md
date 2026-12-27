# StatusDot

Situação com cor e forma.

<!-- busca: situação, online -->
<!-- grupo: Dados -->

## Uso
```tsx
import { StatusDot } from "pingaui";

export default () => <div style={{ display: "flex", gap: 16 }}><StatusDot status="online" showLabel /><StatusDot status="busy" showLabel /><StatusDot status="degraded" showLabel /></div>;
```

## Propriedades
### StatusDotProps
Aceita também as de `Omit<HTMLAttributes<HTMLSpanElement>, "children">`.

| Propriedade | Tipo | Padrão |
|---|---|---|
| `status` | `StatusDotStatus \| (string & {})` | obrigatória |
| `label` | `string` | – |
| `showLabel` | `boolean` | `true` |
| `tone` | `StatusDotTone` | – |
| `shape` | `StatusDotShape` | – |
| `pulse` | `boolean` | `status === "online"` |
| `size` | `StatusDotSize` | `"md"` |
| `color` | `string` | – |
| `announce` | `boolean` | `false` |

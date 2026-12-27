# Countdown

Contagem regressiva até uma data.

<!-- busca: tempo, prazo -->
<!-- grupo: Retorno -->

## Uso
```tsx
import { Countdown } from "pingaui";

const fim = Date.now() + 3 * 86_400_000;
export default () => <Countdown target={fim} label="Fim da oferta" />;
```

## Propriedades
### CountdownProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `target` | `Date \| number \| string` | obrigatória |
| `timeZone` | `string` | – |
| `units` | `CountdownUnit[]` | – |
| `variant` | `"large" \| "compact"` | `"large"` |
| `completeLabel` | `ReactNode` | `"No ar"` |
| `onComplete` | `() => void` | – |
| `label` | `string` | `"Tempo restante"` |
| `clock` | `() => number` | – |
| `ref` | `Ref<HTMLDivElement>` | – |
| `className` | `string` | – |

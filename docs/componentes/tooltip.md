# Tooltip

Dica curta sobre um controle.

<!-- busca: dica, ajuda -->
<!-- grupo: Camadas -->

## Uso
```tsx
import { Button, Tooltip } from "pingaui";
import { Send } from "lucide-react";

export default () => <Tooltip content="Enviar agora"><Button iconOnly variant="secondary" aria-label="Enviar"><Send size={16} /></Button></Tooltip>;
```

## Propriedades
### TooltipProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `content` | `ReactNode` | obrigatória |
| `children` | `ReactElement` | obrigatória |
| `side` | `"top" \| "bottom" \| "left" \| "right"` | `"top"` |
| `disabled` | `boolean` | `false` |

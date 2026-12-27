# TextMorph

Troca de texto que aproveita as letras iguais.

<!-- busca: animação, trocar -->
<!-- grupo: Texto -->

## Uso
```tsx
import { Button, TextMorph } from "pingaui";
import { useState } from "react";

export default function Exemplo() {
  const [aberto, setAberto] = useState(false);
  return <Button variant="secondary" onClick={() => setAberto(!aberto)}><TextMorph>{aberto ? "Fechar detalhes" : "Abrir detalhes"}</TextMorph></Button>;
}
```

## Propriedades
### TextMorphProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `children` | `string` | obrigatória |
| `as` | `"span" \| "div" \| "p" \| "strong" \| "h1" \| "h2" \| "h3"` | `"span"` |
| `className` | `string` | – |
| `id` | `string` | – |

# IconMorph

Ícones que se transformam entre dois estados.

<!-- busca: ícone, menu, tocar, animação -->
<!-- grupo: Ações -->

## Uso
```tsx
import { Button, IconMorph } from "pingaui";
import { useState } from "react";

export default function Exemplo() {
  const [ativo, setAtivo] = useState(false);
  return (
    <Button variant="secondary" aria-pressed={ativo} onClick={() => setAtivo(!ativo)}>
      <IconMorph name="menu" state={ativo} /><IconMorph name="play" state={ativo} /><IconMorph name="heart" state={ativo} /> Alternar
    </Button>
  );
}
```

## Propriedades
### IconMorphIconProps
Aceita também as de `Omit<SVGProps<SVGSVGElement>, "ref" \| "children">`.

| Propriedade | Tipo | Padrão |
|---|---|---|
| `state` | `boolean` | `false` |
| `size` | `number` | `24` |
| `strokeWidth` | `number` | `1.75` |

### IconMorphProps
Aceita também as de `IconMorphIconProps`.

| Propriedade | Tipo | Padrão |
|---|---|---|
| `name` | `IconMorphName` | obrigatória |

### ChevronIconProps
Aceita também as de `IconMorphIconProps`.

| Propriedade | Tipo | Padrão |
|---|---|---|
| `turn` | `number` | `180` |
| `pointing` | `"down" \| "right"` | `"down"` |

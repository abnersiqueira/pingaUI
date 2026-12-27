# Reactions

Reações com contagem e seletor.

<!-- busca: curtir, emoji, reagir -->
<!-- grupo: Ações -->

## Uso
```tsx
import { Reactions } from "pingaui";
import { Heart, PartyPopper, ThumbsUp } from "lucide-react";

export default () => <Reactions options={[{ id: "curtir", label: "Curtir", icon: ThumbsUp }, { id: "amar", label: "Amar", icon: Heart }, { id: "festejar", label: "Festejar", icon: PartyPopper }]} defaultValue={[{ id: "curtir", count: 4, reacted: true }]} />;
```

## Propriedades
### ReactionOption
| Propriedade | Tipo | Padrão |
|---|---|---|
| `id` | `string` | obrigatória |
| `label` | `string` | obrigatória |
| `icon` | `LucideIcon` | obrigatória |

### Reaction
| Propriedade | Tipo | Padrão |
|---|---|---|
| `id` | `string` | obrigatória |
| `count` | `number` | obrigatória |
| `reacted` | `boolean` | obrigatória |

### ReactionsProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `options` | `ReactionOption[]` | obrigatória |
| `value` | `Reaction[]` | – |
| `defaultValue` | `Reaction[]` | `[]` |
| `onValueChange` | `(next: Reaction[], change: { id: string; reacted: boolean }) => void` | – |
| `label` | `string` | `"Reações"` |
| `className` | `string` | – |

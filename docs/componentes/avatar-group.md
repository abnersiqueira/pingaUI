# AvatarGroup

Pessoas sobrepostas, com contagem do excesso.

<!-- busca: pessoas, equipe -->
<!-- grupo: Dados -->

## Uso
```tsx
import { AvatarGroup } from "pingaui";

export default () => <AvatarGroup max={3} members={["Ana Souza", "Bruno Lima", "Carla Dias", "Davi Rocha", "Elisa Melo"].map(name => ({ name }))} />;
```

## Propriedades
### AvatarGroupMember
| Propriedade | Tipo | Padrão |
|---|---|---|
| `name` | `string` | obrigatória |
| `src` | `string \| null` | – |
| `status` | `AvatarStatus` | – |

### AvatarGroupProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `members` | `AvatarGroupMember[]` | obrigatória |
| `max` | `number` | `4` |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` |
| `label` | `string` | `"Membros da equipe"` |

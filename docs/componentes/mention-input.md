# MentionInput

Texto que menciona pessoas com @ e canais com #.

<!-- busca: menção, mensagem -->
<!-- grupo: Campos -->

## Uso
```tsx
import { MentionInput } from "pingaui";

export default () => <MentionInput aria-label="Mensagem" placeholder="Digite @ para citar alguém" people={[{ id: "1", name: "Ana Souza", role: "Suporte" }, { id: "2", name: "Bruno Lima", role: "Vendas" }]} channels={[{ id: "1", name: "suporte", members: 8 }]} />;
```

## Propriedades
### MentionPerson
| Propriedade | Tipo | Padrão |
|---|---|---|
| `id` | `string` | obrigatória |
| `name` | `string` | obrigatória |
| `role` | `string` | – |
| `avatar` | `string` | – |

### MentionChannel
| Propriedade | Tipo | Padrão |
|---|---|---|
| `id` | `string` | obrigatória |
| `name` | `string` | obrigatória |
| `description` | `string` | – |
| `members` | `number` | – |

### Mention
| Propriedade | Tipo | Padrão |
|---|---|---|
| `kind` | `MentionKind` | obrigatória |
| `id` | `string` | obrigatória |
| `label` | `string` | obrigatória |
| `start` | `number` | obrigatória |
| `end` | `number` | obrigatória |

### MentionValue
| Propriedade | Tipo | Padrão |
|---|---|---|
| `text` | `string` | obrigatória |
| `mentions` | `Mention[]` | obrigatória |

### MentionInputHandle
| Propriedade | Tipo | Padrão |
|---|---|---|
| `focus` | `() => void` | obrigatória |
| `insert` | `(text: string) => void` | obrigatória |
| `openSuggestions` | `(kind: MentionKind) => void` | obrigatória |
| `clear` | `() => void` | obrigatória |
| `textarea` | `HTMLTextAreaElement \| null` | obrigatória |

### MentionInputProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `value` | `MentionValue` | – |
| `defaultValue` | `MentionValue` | – |
| `onChange` | `(value: MentionValue) => void` | – |
| `people` | `MentionPerson[]` | – |
| `channels` | `MentionChannel[]` | – |
| `onMentionAdd` | `(mention: Mention) => void` | – |
| `onSubmit` | `(value: MentionValue) => void` | – |
| `submitOnEnter` | `boolean` | `false` |
| `placeholder` | `string` | – |
| `minRows` | `number` | `1` |
| `maxRows` | `number` | `8` |
| `placement` | `"auto" \| "top" \| "bottom"` | `"auto"` |
| `maxSuggestions` | `number` | `6` |
| `disabled` | `boolean` | – |
| `name` | `string` | – |
| `id` | `string` | – |
| `"aria-label"` | `string` | – |
| `"aria-describedby"` | `string` | – |
| `className` | `string` | – |

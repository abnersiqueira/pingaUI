# ShortcutRecorder

Grava um atalho de teclado e avisa conflitos.

<!-- busca: atalho, teclado -->
<!-- grupo: Campos -->

## Uso
```tsx
import { ShortcutRecorder } from "pingaui";

export default () => <ShortcutRecorder label="Abrir busca" defaultValue="mod+k" resetValue="mod+k" />;
```

## Propriedades
### ShortcutToken
| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | obrigatória |
| `id` | `string` | obrigatória |
| `spoken` | `string` | obrigatória |

### ShortcutKbdProps
Aceita também as de `HTMLAttributes<HTMLElement>`.

| Propriedade | Tipo | Padrão |
|---|---|---|
| `children` | `ReactNode` | obrigatória |
| `pressed` | `boolean` | `false` |
| `size` | `"sm" \| "md"` | `"md"` |

### ShortcutKeysProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `shortcut` | `string` | obrigatória |
| `platform` | `Platform` | – |
| `pressed` | `ReadonlySet<string>` | – |
| `size` | `"sm" \| "md"` | `"md"` |
| `className` | `string` | – |

### ShortcutBinding
| Propriedade | Tipo | Padrão |
|---|---|---|
| `shortcut` | `string` | obrigatória |
| `label` | `string` | obrigatória |

### ShortcutRecorderProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | obrigatória |
| `hideLabel` | `boolean` | `false` |
| `value` | `string \| null` | – |
| `defaultValue` | `string \| null` | `null` |
| `onValueChange` | `(value: string \| null, details: { replaced?: ShortcutBinding }) => void` | – |
| `resetValue` | `string \| null` | – |
| `bindings` | `ShortcutBinding[]` | `[]` |
| `warnReserved` | `boolean` | `true` |
| `requireModifier` | `boolean` | `true` |
| `platform` | `Platform` | – |
| `placeholder` | `string` | `"Gravar atalho"` |
| `description` | `string` | – |
| `disabled` | `boolean` | `false` |
| `id` | `string` | – |
| `className` | `string` | – |

### ShortcutListItem
| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | obrigatória |
| `shortcut` | `string` | obrigatória |
| `keywords` | `string` | – |

### ShortcutListGroup
| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | obrigatória |
| `items` | `ShortcutListItem[]` | obrigatória |

### ShortcutListProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `groups` | `ShortcutListGroup[]` | obrigatória |
| `label` | `string` | `"Atalhos de teclado"` |
| `searchable` | `boolean` | `true` |
| `searchPlaceholder` | `string` | `"Buscar atalhos"` |
| `highlightPressed` | `boolean` | `true` |
| `platform` | `Platform` | – |
| `className` | `string` | – |

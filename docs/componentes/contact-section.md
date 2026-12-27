# ContactSection

Contato por formulário, canais ou escritórios.

<!-- busca: contato, formulário -->
<!-- grupo: Blocos -->

## Uso
```tsx
import { ContactSection } from "pingaui";

export default () => <ContactSection variant="form" />;
```

## Propriedades
### ContactMessage
| Propriedade | Tipo | Padrão |
|---|---|---|
| `name` | `string` | obrigatória |
| `email` | `string` | obrigatória |
| `topic` | `string` | obrigatória |
| `message` | `string` | obrigatória |

### ContactChannel
| Propriedade | Tipo | Padrão |
|---|---|---|
| `value` | `string` | obrigatória |
| `label` | `string` | obrigatória |
| `meta` | `string` | obrigatória |
| `icon` | `ReactNode` | – |
| `detail` | `ReactNode` | obrigatória |

### ContactOffice
| Propriedade | Tipo | Padrão |
|---|---|---|
| `city` | `string` | obrigatória |
| `timeZone` | `string` | obrigatória |
| `address` | `string[]` | obrigatória |
| `email` | `string` | – |
| `hours` | `[number, number]` | `[9, 18]` |

### ContactSectionProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `variant` | `ContactSectionVariant` | `"form"` |
| `title` | `string` | – |
| `description` | `string` | – |
| `topics` | `string[]` | `["Vendas", "Suporte", "Parcerias", "Imprensa"]` |
| `onSubmit` | `(message: ContactMessage) => void \| Promise<void>` | – |
| `channels` | `ContactChannel[]` | `contactExampleChannels` |
| `channel` | `string` | – |
| `defaultChannel` | `string` | – |
| `onChannelChange` | `(value: string) => void` | – |
| `offices` | `ContactOffice[]` | `contactExampleOffices` |
| `className` | `string` | – |

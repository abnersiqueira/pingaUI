# AnnouncementBar

Faixa de avisos no topo, com rodízio.

<!-- busca: faixa, aviso, topo -->
<!-- grupo: Retorno -->

## Uso
```tsx
import { AnnouncementBar } from "pingaui";

export default () => <AnnouncementBar messages={[{ id: "1", message: "Nova integração com o WhatsApp", action: { label: "Conhecer", href: "#" } }, { id: "2", message: "Manutenção no domingo, às 2h" }]} />;
```

## Propriedades
### AnnouncementAction
| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | obrigatória |
| `href` | `string` | – |
| `onClick` | `() => void` | – |

### Announcement
| Propriedade | Tipo | Padrão |
|---|---|---|
| `id` | `string` | obrigatória |
| `message` | `ReactNode` | obrigatória |
| `action` | `AnnouncementAction` | – |
| `countdown` | `{ to: Date \| string \| number; label?: string }` | – |

### AnnouncementBarProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `messages` | `Announcement[]` | obrigatória |
| `id` | `string` | – |
| `open` | `boolean` | – |
| `defaultOpen` | `boolean` | `true` |
| `onOpenChange` | `(open: boolean) => void` | – |
| `index` | `number` | – |
| `defaultIndex` | `number` | `0` |
| `onIndexChange` | `(index: number) => void` | – |
| `interval` | `number` | `6000` |
| `autoPlay` | `boolean` | `true` |
| `controls` | `boolean` | `false` |
| `dismissible` | `boolean` | `true` |
| `tone` | `"neutral" \| "inverted"` | `"neutral"` |
| `onAction` | `(announcement: Announcement) => void` | – |
| `onCountdownEnd` | `(announcement: Announcement) => void` | – |
| `label` | `string` | `"Avisos"` |
| `className` | `string` | – |

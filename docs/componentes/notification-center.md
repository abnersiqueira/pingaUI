# NotificationCenter

Notificações com lidas, não lidas e detalhes.

<!-- busca: avisos, sino -->
<!-- grupo: Camadas -->

## Uso
```tsx
import { NotificationCenter } from "pingaui";

export default () => <NotificationCenter notifications={[{ id: "1", title: "Nova mensagem", description: "Ana respondeu ao orçamento.", time: "5 min", tone: "info" }, { id: "2", title: "Pagamento recebido", time: "1 h", read: true, tone: "success" }]} />;
```

## Propriedades
### NotificationItem
| Propriedade | Tipo | Padrão |
|---|---|---|
| `id` | `string` | obrigatória |
| `title` | `string` | obrigatória |
| `description` | `string` | – |
| `time` | `string` | obrigatória |
| `read` | `boolean` | – |
| `tone` | `"info" \| "success" \| "warning"` | – |
| `actor` | `{ name: string; photo?: string }` | – |

### NotificationCenterProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `notifications` | `NotificationItem[]` | obrigatória |
| `label` | `string` | `"Notificações"` |
| `onReadChange` | `(notification: NotificationItem, read: boolean) => void` | – |
| `onDismiss` | `(notification: NotificationItem) => void` | – |
| `open` | `boolean` | – |
| `onOpenChange` | `(open: boolean) => void` | – |
| `avoidCollisions` | `boolean` | `true` |

## Cuidados
- A lista é a do seu sistema: aviso novo em `notifications` aparece na hora. O que a pessoa marca ou dispensa vale na tela até o sistema mandar outro valor. Grave em `onReadChange` e `onDismiss`.

- O número de não lidas aparece só no sino. Ao abrir, o leitor de tela ouve quantas novidades esperam.

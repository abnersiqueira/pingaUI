# ToastStack

Avisos empilhados, com desfazer e atualização.

<!-- busca: aviso, notificação, pilha -->
<!-- grupo: Retorno -->

## Uso
```tsx
import { Button, ToastStack, ToastStackProvider, useToastStack } from "pingaui";

function Botao() {
  const { toast } = useToastStack();
  return <Button variant="secondary" onClick={() => toast({ type: "success", title: "Conversa arquivada", action: { label: "Desfazer", onClick: () => {} } })}>Arquivar</Button>;
}
export default () => <ToastStackProvider><div><Botao /></div><ToastStack /></ToastStackProvider>;
```

## Propriedades
### ToastAction
| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | obrigatória |
| `onClick` | `(id: string) => void` | obrigatória |

### ToastStackOptions
| Propriedade | Tipo | Padrão |
|---|---|---|
| `id` | `string` | – |
| `type` | `ToastType` | – |
| `title` | `string` | obrigatória |
| `description` | `string` | – |
| `action` | `ToastAction` | – |
| `duration` | `number` | – |

### ToastStackApi
| Propriedade | Tipo | Padrão |
|---|---|---|
| `toast` | `(options: ToastStackOptions) => string` | obrigatória |
| `update` | `(id: string, patch: Partial<Omit<ToastStackOptions, "id">>) => void` | obrigatória |
| `dismiss` | `(id?: string) => void` | obrigatória |

### ToastStackProviderProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `children` | `ReactNode` | obrigatória |
| `duration` | `number` | `5000` |
| `limit` | `number` | `12` |

### ToastStackProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | `"Notificações"` |
| `position` | `"bottom-right" \| "bottom-center" \| "bottom-left"` | `"bottom-right"` |
| `contained` | `boolean` | `false` |
| `visibleToasts` | `number` | `3` |
| `hotkey` | `boolean` | `true` |
| `className` | `string` | – |

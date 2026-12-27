# ChatThread

Conversa com envio, anexos, reações e situação.

<!-- busca: conversa, mensagem, whatsapp -->
<!-- grupo: Dados -->

## Uso
```tsx
import { ChatThread } from "pingaui";

export default () => <div style={{ height: 420, width: "100%" }}><ChatThread currentUserId="eu" participants={[{ id: "eu", name: "Você" }, { id: "ana", name: "Ana Souza" }]} defaultMessages={[{ id: "1", authorId: "ana", text: "Oi, meu pedido chegou?", createdAt: "2026-12-23T14:00:00Z" }, { id: "2", authorId: "eu", text: "Chega amanhã até as 12h.", createdAt: "2026-12-23T14:02:00Z", status: "read" }]} /></div>;
```

## Propriedades
### ChatComposerProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `onSend` | `(draft: ChatDraft) => void` | obrigatória |
| `placeholder` | `string` | `"Mensagem"` |
| `allowAttachments` | `boolean` | `true` |
| `accept` | `string` | – |
| `disabled` | `boolean` | – |
| `labels` | `ChatComposerLabels` | – |
| `className` | `string` | – |

### ChatComposerHandle
| Propriedade | Tipo | Padrão |
|---|---|---|
| `focus` | `() => void` | obrigatória |

### ChatParticipant
| Propriedade | Tipo | Padrão |
|---|---|---|
| `id` | `string` | obrigatória |
| `name` | `string` | obrigatória |
| `avatar` | `string` | – |

### ChatAttachment
| Propriedade | Tipo | Padrão |
|---|---|---|
| `id` | `string` | obrigatória |
| `name` | `string` | obrigatória |
| `kind` | `"image" \| "file"` | obrigatória |
| `url` | `string` | – |
| `size` | `number` | – |
| `width` | `number` | – |
| `height` | `number` | – |
| `alt` | `string` | – |

### ChatReaction
| Propriedade | Tipo | Padrão |
|---|---|---|
| `emoji` | `string` | obrigatória |
| `count` | `number` | obrigatória |
| `mine` | `boolean` | – |

### ChatMessage
| Propriedade | Tipo | Padrão |
|---|---|---|
| `id` | `string` | obrigatória |
| `authorId` | `string` | obrigatória |
| `text` | `string` | – |
| `createdAt` | `Date \| string \| number` | obrigatória |
| `attachments` | `ChatAttachment[]` | – |
| `reactions` | `ChatReaction[]` | – |
| `status` | `ChatMessageStatus` | – |

### ChatDraft
| Propriedade | Tipo | Padrão |
|---|---|---|
| `text` | `string` | obrigatória |
| `files` | `File[]` | obrigatória |

### ChatComposerLabels
| Propriedade | Tipo | Padrão |
|---|---|---|
| `send` | `string` | – |
| `attach` | `string` | – |
| `attachments` | `string` | – |
| `removeFile` | `(name: string) => string` | – |

### ChatThreadLabels
Aceita também as de `ChatComposerLabels`.

| Propriedade | Tipo | Padrão |
|---|---|---|
| `sending` | `string` | – |
| `sent` | `string` | – |
| `delivered` | `string` | – |
| `read` | `string` | – |
| `failed` | `string` | – |
| `retry` | `string` | – |
| `readBy` | `(names: string[]) => string` | – |
| `today` | `string` | – |
| `yesterday` | `string` | – |
| `typing` | `(names: string[]) => string` | – |
| `newMessages` | `(count: number) => string` | – |
| `jumpToLatest` | `string` | – |
| `unknownAuthor` | `string` | – |
| `addReaction` | `string` | – |
| `reactions` | `string` | – |
| `reactWith` | `(emoji: string) => string` | – |
| `reactionCount` | `(emoji: string, count: number, includesYou: boolean) => string` | – |

### ChatThreadHandle
| Propriedade | Tipo | Padrão |
|---|---|---|
| `scrollToBottom` | `(smooth?: boolean) => void` | obrigatória |
| `focusComposer` | `() => void` | obrigatória |

### ChatThreadProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `participants` | `ChatParticipant[]` | obrigatória |
| `currentUserId` | `string` | obrigatória |
| `messages` | `ChatMessage[]` | – |
| `defaultMessages` | `ChatMessage[]` | `[]` |
| `typing` | `string[]` | – |
| `readBy` | `Record<string, string>` | – |
| `onSend` | `(draft: ChatDraft) => void \| Promise<void>` | – |
| `onReact` | `(messageId: string, emoji: string) => void` | – |
| `onRetry` | `(messageId: string) => void` | – |
| `reactions` | `string[]` | – |
| `placeholder` | `string` | `"Mensagem"` |
| `composer` | `boolean` | `true` |
| `allowAttachments` | `boolean` | `true` |
| `accept` | `string` | – |
| `groupWindow` | `number` | `5 * 60_000` |
| `locale` | `string` | `"pt-BR"` |
| `label` | `string` | `"Conversa"` |
| `labels` | `ChatThreadLabels` | – |
| `className` | `string` | – |

## Cuidados
- Para carregar o histórico, ponha as mensagens antigas no começo de `messages`: a leitura fica no lugar e elas não contam como novas.
- Uma lista sem nenhuma mensagem em comum com a anterior é outra conversa: troca de uma vez e abre no fim.
- Monta todas as mensagens. Para milhares delas, ou para conversa com IA, use `Conversation`.

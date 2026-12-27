# RichTextEditor

Editor de texto com formatação, blocos e Markdown.

<!-- busca: editor, texto, negrito, markdown -->
<!-- grupo: Campos -->

## Uso
```tsx
import { RichTextEditor } from "pingaui";

export default () => <RichTextEditor aria-label="Artigo" defaultMarkdown={"## Boas-vindas\n\nSelecione o texto para **formatar**."} />;
```

## Propriedades
### RichTextValue
| Propriedade | Tipo | Padrão |
|---|---|---|
| `html` | `string` | obrigatória |
| `markdown` | `string` | obrigatória |
| `text` | `string` | obrigatória |
| `empty` | `boolean` | obrigatória |

### RichTextEditorHandle
| Propriedade | Tipo | Padrão |
|---|---|---|
| `focus` | `() => void` | obrigatória |
| `getHTML` | `() => string` | obrigatória |
| `getMarkdown` | `() => string` | obrigatória |
| `getText` | `() => string` | obrigatória |
| `setHTML` | `(html: string) => void` | obrigatória |
| `setMarkdown` | `(markdown: string) => void` | obrigatória |
| `clear` | `() => void` | obrigatória |
| `undo` | `() => void` | obrigatória |
| `redo` | `() => void` | obrigatória |
| `element` | `HTMLDivElement \| null` | obrigatória |

### RichTextEditorProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `value` | `string` | – |
| `defaultValue` | `string` | – |
| `defaultMarkdown` | `string` | – |
| `onChange` | `(value: RichTextValue) => void` | – |
| `onHistoryChange` | `(state: { canUndo: boolean; canRedo: boolean }) => void` | – |
| `placeholder` | `string` | `"Comece a escrever"` |
| `blockHint` | `string` | `"Digite / para blocos"` |
| `readOnly` | `boolean` | `false` |
| `autoFocus` | `boolean` | `false` |
| `"aria-label"` | `string` | `"Editor"` |
| `className` | `string` | – |
| `style` | `CSSProperties` | – |

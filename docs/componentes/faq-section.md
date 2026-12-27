# FaqSection

Perguntas frequentes em três formatos.

<!-- busca: perguntas, ajuda -->
<!-- grupo: Blocos -->

## Uso
```tsx
import { FaqSection } from "pingaui";

export default () => <FaqSection variant="accordion" />;
```

## Propriedades
### FaqItem
| Propriedade | Tipo | Padrão |
|---|---|---|
| `id` | `string` | – |
| `question` | `string` | obrigatória |
| `answer` | `string` | obrigatória |
| `category` | `string` | – |

### FaqSectionProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `variant` | `FaqSectionVariant` | `"accordion"` |
| `title` | `string` | `"Perguntas frequentes"` |
| `description` | `string` | `"Instalação, personalização e licença."` |
| `items` | `FaqItem[]` | `faqExampleItems` |
| `multiple` | `boolean` | `false` |
| `value` | `string[]` | – |
| `defaultValue` | `string[]` | – |
| `onValueChange` | `(value: string[]) => void` | – |
| `category` | `string` | – |
| `onCategoryChange` | `(category: string) => void` | – |
| `query` | `string` | – |
| `onQueryChange` | `(query: string) => void` | – |
| `contact` | `{ label: string; description?: string; action?: string; href?: string; onClick?: () => void } \| null` | – |
| `className` | `string` | – |

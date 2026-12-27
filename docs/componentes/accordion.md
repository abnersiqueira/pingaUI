# Accordion

Perguntas e respostas que abrem no lugar.

<!-- busca: sanfona, perguntas, faq -->
<!-- grupo: Estrutura -->

## Uso
```tsx
import { Accordion } from "pingaui";

export default () => <Accordion items={[{ title: "Como cancelo?", content: "Em Ajustes, no menu Plano." }, { title: "Há reembolso?", content: "Em até 7 dias depois da compra." }]} />;
```

## Propriedades
### AccordionItem
| Propriedade | Tipo | Padrão |
|---|---|---|
| `title` | `string` | obrigatória |
| `content` | `ReactNode` | obrigatória |

### AccordionProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `items` | `AccordionItem[]` | obrigatória |
| `defaultOpen` | `number` | `0` |
| `size` | `"md" \| "lg"` | `"md"` |

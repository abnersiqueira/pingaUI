# CodeBlock

Código com cores, cópia e linhas recolhidas.

<!-- busca: código, copiar -->
<!-- grupo: Dados -->

## Uso
```tsx
import { CodeBlock } from "pingaui";

export default () => <CodeBlock filename="exemplo.ts" language="ts" code={"const total = itens.length;\nconsole.log(`Itens: ${total}`);"} />;
```

## Propriedades
### CodeBlockProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `code` | `string` | obrigatória |
| `filename` | `string` | – |
| `language` | `string` | `"tsx"` |
| `maxLines` | `number` | – |

## Cores do código
As cores são variáveis públicas, que você pode trocar no seu CSS: `--pinga-code-string`, `--pinga-code-number`, `--pinga-code-keyword`, `--pinga-code-type`, `--pinga-code-function` e `--pinga-code-property`.

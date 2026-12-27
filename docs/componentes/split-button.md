# SplitButton

Ação principal com outras ações em um menu ao lado.

<!-- busca: botão, menu, opções -->
<!-- grupo: Ações -->

## Uso
```tsx
import { SplitButton } from "pingaui";

export default () => <SplitButton label="Publicar" actions={[{ label: "Agendar" }, { label: "Salvar rascunho" }, { label: "Descartar", destructive: true }]} />;
```

## Propriedades
### SplitButtonAction
| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | obrigatória |
| `onSelect` | `() => void` | – |
| `disabled` | `boolean` | – |
| `destructive` | `boolean` | – |
| `icon` | `ReactNode` | – |

### SplitButtonProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | obrigatória |
| `actions` | `SplitButtonAction[]` | obrigatória |
| `onClick` | `() => void` | – |
| `disabled` | `boolean` | – |
| `icon` | `ReactNode` | – |
| `variant` | `"primary" \| "secondary"` | `"primary"` |

# TagInput

Etiquetas digitadas, com colar e remover.

<!-- busca: etiqueta, tag -->
<!-- grupo: Campos -->

## Uso
```tsx
import { TagInput } from "pingaui";

export default () => <TagInput label="Etiquetas" defaultValue={["cliente", "urgente"]} />;
```

## Propriedades
### TagInputProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | obrigatória |
| `value` | `string[]` | – |
| `defaultValue` | `string[]` | – |
| `onValueChange` | `(value: string[]) => void` | – |
| `placeholder` | `string` | `"Adicionar etiqueta"` |
| `description` | `string` | – |
| `id` | `string` | – |

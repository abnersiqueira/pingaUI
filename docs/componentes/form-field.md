# FormField

Rótulo, ajuda, erro e contador em volta de qualquer controle.

<!-- busca: formulário, rótulo, erro -->
<!-- grupo: Campos -->

## Uso
```tsx
import { FormField } from "pingaui";

export default () => <FormField label="Assunto" hint="Aparece no título do chamado." maxLength={60} required><input placeholder="Cobrança em dobro" /></FormField>;
```

## Propriedades
### FormFieldControlProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `id` | `string` | obrigatória |
| `"aria-describedby"` | `string` | – |
| `"aria-invalid"` | `true` | – |
| `"aria-required"` | `true` | – |
| `disabled` | `boolean` | – |

### FormFieldProps
Aceita também as de `Omit<HTMLAttributes<HTMLDivElement>, "children">`.

| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `ReactNode` | obrigatória |
| `children` | `ReactElement \| ((control: FormFieldControlProps) => ReactNode)` | obrigatória |
| `hint` | `ReactNode` | – |
| `error` | `ReactNode` | – |
| `success` | `ReactNode` | – |
| `required` | `boolean` | – |
| `optional` | `boolean` | – |
| `maxLength` | `number` | – |
| `count` | `number` | – |
| `id` | `string` | – |
| `disabled` | `boolean` | – |

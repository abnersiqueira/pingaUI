# Combobox

Lista de opções com busca.

<!-- busca: seletor, buscar -->
<!-- grupo: Escolhas -->

## Uso
```tsx
import { Combobox } from "pingaui";

export default () => <Combobox label="Cidade" options={["São Paulo", "Rio de Janeiro", "Recife", "Curitiba"].map(c => ({ value: c, label: c }))} />;
```

Com `name`, o formulário recebe o `value` da opção escolhida, e não o rótulo nem o que foi digitado. Sem escolha, vai vazio; desabilitado, não vai. Enter com um texto digitado e nenhuma opção destacada não envia o formulário.

## Propriedades
### ComboboxOption
| Propriedade | Tipo | Padrão |
|---|---|---|
| `value` | `string` | obrigatória |
| `label` | `string` | obrigatória |
| `disabled` | `boolean` | – |
| `keywords` | `string[]` | – |
| `icon` | `ReactNode` | – |

### ComboboxProps
Aceita também as de `Omit<InputHTMLAttributes<HTMLInputElement>, "value" \| "defaultValue" \| "onChange" \| "placeholder">`.

| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | obrigatória |
| `options` | `ComboboxOption[]` | obrigatória |
| `value` | `string` | – |
| `defaultValue` | `string` | `""` |
| `onValueChange` | `(value: string) => void` | – |
| `description` | `string` | – |
| `placeholder` | `string` | `"Buscar ou selecionar…"` |
| `emptyMessage` | `string` | `"Nada encontrado"` |
| `className` | `string` | – |

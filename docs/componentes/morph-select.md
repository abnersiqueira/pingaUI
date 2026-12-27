# MorphSelect

Seletor que cresce até virar a própria lista.

<!-- busca: seletor, animação -->
<!-- grupo: Escolhas -->

## Uso
```tsx
import { MorphSelect } from "pingaui";

export default () => <MorphSelect label="Prioridade" items={[{ value: "baixa", label: "Baixa" }, { value: "media", label: "Média" }, { value: "alta", label: "Alta" }]} defaultValue="media" />;
```

## Propriedades
### MorphSelectOption
| Propriedade | Tipo | Padrão |
|---|---|---|
| `value` | `string` | obrigatória |
| `label` | `string` | obrigatória |
| `icon` | `ReactNode` | – |
| `meta` | `string` | – |
| `keywords` | `string` | – |
| `disabled` | `boolean` | – |

### MorphSelectGroup
| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | obrigatória |
| `options` | `MorphSelectOption[]` | obrigatória |

### MorphSelectProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | obrigatória |
| `hideLabel` | `boolean` | `false` |
| `items` | `MorphSelectItem[]` | obrigatória |
| `value` | `string \| null` | – |
| `defaultValue` | `string \| null` | `null` |
| `onValueChange` | `(value: string, option: MorphSelectOption) => void` | – |
| `placeholder` | `string` | `"Selecionar"` |
| `searchable` | `boolean \| "auto"` | `"auto"` |
| `searchPlaceholder` | `string` | `"Buscar"` |
| `panelWidth` | `number` | `272` |
| `maxListHeight` | `number` | `296` |
| `align` | `"start" \| "end"` | `"start"` |
| `name` | `string` | – |
| `disabled` | `boolean` | `false` |
| `className` | `string` | – |

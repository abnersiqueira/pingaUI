# Breadcrumb

Caminho até a página atual.

<!-- busca: trilha, navegação -->
<!-- grupo: Estrutura -->

## Uso
```tsx
import { Breadcrumb } from "pingaui";

export default () => <Breadcrumb items={[{ label: "Clientes", href: "#" }, { label: "Ana Souza", href: "#" }, { label: "Conversas" }]} />;
```

## Propriedades
### BreadcrumbItem
| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | obrigatória |
| `href` | `string` | – |
| `onClick` | `(event: MouseEvent<HTMLElement>) => void` | – |

### BreadcrumbProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `items` | `BreadcrumbItem[]` | obrigatória |
| `ariaLabel` | `string` | `"Trilha de navegação"` |

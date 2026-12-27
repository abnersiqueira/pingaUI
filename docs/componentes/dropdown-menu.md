# DropdownMenu

Menu de ações aberto por um botão.

<!-- busca: menu, opções -->
<!-- grupo: Ações -->

## Uso
```tsx
import { DropdownMenu } from "pingaui";
import { Copy, Pencil, Trash2 } from "lucide-react";

export default () => <DropdownMenu label="Opções" items={[{ label: "Editar", icon: <Pencil size={16} /> }, { label: "Duplicar", icon: <Copy size={16} /> }, { label: "Excluir", icon: <Trash2 size={16} />, destructive: true, separatorBefore: true }]} />;
```

## Propriedades
### DropdownItem
| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | obrigatória |
| `onSelect` | `() => void` | – |
| `disabled` | `boolean` | – |
| `icon` | `ReactNode` | – |
| `destructive` | `boolean` | – |
| `separatorBefore` | `boolean` | – |

### DropdownMenuProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | obrigatória |
| `items` | `DropdownItem[]` | obrigatória |
| `icon` | `ReactNode` | – |

## Cuidados
- Se um item tem ícone, os outros guardam o mesmo espaço e os nomes ficam alinhados.
- Aberto de dentro de uma janela ou painel, o menu sai sólido, para não somar vidro sobre vidro.

## Personalizar
| Variável | Padrão | O que muda |
|---|---|---|
| `--g-menu-item-h` | `32px`; `44px` no toque | altura da linha de todos os menus e listas que abrem de um botão |

O fundo é de vidro. `data-material="solid"` no `<html>` deixa todas as camadas sólidas, e quem pede mais contraste ou menos transparência no aparelho já as recebe assim.

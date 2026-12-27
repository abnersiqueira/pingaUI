# LogoMarquee

Marcas em movimento contínuo. Sem `icon`, aparece só o nome.

<!-- busca: marcas, clientes, logos -->
<!-- grupo: Blocos -->

## Uso
```tsx
import { LogoMarquee } from "pingaui";

export default () => <LogoMarquee />;
```

## Propriedades
### LogoMarqueeBrand
| Propriedade | Tipo | Padrão |
|---|---|---|
| `name` | `string` | obrigatória |
| `icon` | `string` | – |
| `color` | `string` | – |
| `colorIcon` | `string` | – |

### LogoMarqueeProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `title` | `string` | `"Ferramentas conectadas"` |
| `description` | `string` | – |
| `brands` | `LogoMarqueeBrand[]` | – |
| `tone` | `LogoMarqueeTone` | `"color"` |

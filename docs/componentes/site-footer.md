# SiteFooter

Rodapé de site com colunas e inscrição.

<!-- busca: rodapé, links -->
<!-- grupo: Blocos -->

## Uso
```tsx
import { SiteFooter } from "pingaui";

export default () => <SiteFooter variant="columns" />;
```

## Propriedades
### SiteFooterLink
| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | obrigatória |
| `href` | `string` | – |
| `external` | `boolean` | – |

### SiteFooterColumn
| Propriedade | Tipo | Padrão |
|---|---|---|
| `title` | `string` | obrigatória |
| `links` | `SiteFooterLink[]` | obrigatória |

### SiteFooterNewsletter
| Propriedade | Tipo | Padrão |
|---|---|---|
| `title` | `string` | `"Novidades do mês"` |
| `description` | `string` | `"Um e-mail por mês. Saia quando quiser."` |
| `placeholder` | `string` | `"E-mail de trabalho"` |
| `onSubscribe` | `(email: string) => void \| Promise<void>` | – |

### SiteFooterProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `variant` | `SiteFooterVariant` | `"columns"` |
| `brand` | `{ name: string; href?: string; mark?: ReactNode }` | `{ name: "pingaUI" }` |
| `tagline` | `string` | `"Componentes React para telas de trabalho."` |
| `columns` | `SiteFooterColumn[]` | `siteFooterExampleColumns` |
| `links` | `SiteFooterLink[]` | – |
| `legal` | `SiteFooterLink[]` | – |
| `socials` | `SiteFooterLink[]` | – |
| `newsletter` | `SiteFooterNewsletter \| null` | `{}` |
| `status` | `{ label: string; tone?: "success" \| "warning" \| "danger"; href?: string } \| null` | `{ label: "Tudo funcionando", tone: "success" }` |
| `year` | `number` | `new Date().getFullYear()` |
| `onNavigate` | `(link: SiteFooterLink) => void` | – |
| `className` | `string` | – |

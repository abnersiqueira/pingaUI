# CookieConsent

Consentimento de cookies com preferências.

<!-- busca: cookies, lgpd, privacidade -->
<!-- grupo: Retorno -->

## Uso
```tsx
import { CookieConsent } from "pingaui";

export default () => <div style={{ position: "relative", height: 420, width: "100%" }}><CookieConsent strategy="absolute" policy={{ label: "Política de privacidade", href: "#" }} /></div>;
```

## Propriedades
### CookieCategory
| Propriedade | Tipo | Padrão |
|---|---|---|
| `id` | `string` | obrigatória |
| `label` | `string` | obrigatória |
| `description` | `string` | – |
| `required` | `boolean` | – |
| `defaultEnabled` | `boolean` | – |

### StoredCookieConsent
| Propriedade | Tipo | Padrão |
|---|---|---|
| `value` | `CookieConsentValue` | obrigatória |
| `version` | `string` | obrigatória |
| `updatedAt` | `string` | obrigatória |

### CookieConsentHandle
| Propriedade | Tipo | Padrão |
|---|---|---|
| `openPreferences` | `() => void` | obrigatória |
| `closePreferences` | `() => void` | obrigatória |
| `reset` | `() => void` | obrigatória |

### CookieConsentLabels
| Propriedade | Tipo | Padrão |
|---|---|---|
| `message` | `ReactNode` | obrigatória |
| `customize` | `string` | obrigatória |
| `acceptAll` | `string` | obrigatória |
| `rejectAll` | `string` | obrigatória |
| `save` | `string` | obrigatória |
| `preferencesTitle` | `string` | obrigatória |
| `preferencesDescription` | `ReactNode` | obrigatória |
| `reopen` | `string` | obrigatória |
| `alwaysOn` | `string` | obrigatória |
| `close` | `string` | obrigatória |

### CookieConsentProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `categories` | `CookieCategory[]` | `defaultCookieCategories` |
| `value` | `CookieConsentValue \| null` | – |
| `defaultValue` | `CookieConsentValue \| null` | `null` |
| `onChange` | `(value: CookieConsentValue \| null, detail: { action: CookieConsentAction; updatedAt: Date }) => void` | – |
| `storageKey` | `string` | – |
| `version` | `string` | `"1"` |
| `preferencesOpen` | `boolean` | – |
| `defaultPreferencesOpen` | `boolean` | `false` |
| `onPreferencesOpenChange` | `(open: boolean) => void` | – |
| `policy` | `{ label: string; href?: string; onClick?: () => void }` | – |
| `position` | `"bottom" \| "bottom-left" \| "bottom-right"` | `"bottom"` |
| `strategy` | `"fixed" \| "absolute"` | `"fixed"` |
| `showReopenButton` | `boolean` | `true` |
| `reopenSide` | `"left" \| "right"` | `position === "bottom-right" ? "right" : "left"` |
| `labels` | `Partial<CookieConsentLabels>` | – |
| `className` | `string` | – |

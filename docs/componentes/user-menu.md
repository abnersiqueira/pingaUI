# UserMenu

Menu da conta com situação, tema e saída.

<!-- busca: usuário, perfil, conta, sair -->
<!-- grupo: Ações -->

## Uso
```tsx
import { UserMenu } from "pingaui";
import { Settings, User } from "lucide-react";

export default () => <UserMenu user={{ name: "Ana Souza", email: "ana@exemplo.com.br", plan: "Equipe" }} showName items={[{ label: "Perfil", icon: <User size={16} /> }, { label: "Ajustes", icon: <Settings size={16} /> }]} onSignOut={() => {}} />;
```

## Propriedades
### UserMenuUser
| Propriedade | Tipo | Padrão |
|---|---|---|
| `name` | `string` | obrigatória |
| `email` | `string` | obrigatória |
| `plan` | `string` | – |
| `avatarSrc` | `string` | – |
| `avatarSrcSet` | `string` | – |

### UserMenuItem
| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | obrigatória |
| `icon` | `ReactNode` | – |
| `keys` | `string[]` | – |
| `onSelect` | `() => void` | – |

### UserMenuProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `user` | `UserMenuUser` | obrigatória |
| `status` | `UserStatus` | – |
| `defaultStatus` | `UserStatus` | `"available"` |
| `onStatusChange` | `(status: UserStatus) => void` | – |
| `theme` | `ThemePreference` | – |
| `defaultTheme` | `ThemePreference` | `"system"` |
| `onThemeChange` | `(theme: ThemePreference) => void` | – |
| `showTheme` | `boolean` | `true` |
| `items` | `UserMenuItem[]` | `[]` |
| `onSignOut` | `() => void \| Promise<unknown>` | – |
| `signOutKeys` | `string[]` | – |
| `align` | `"start" \| "center" \| "end"` | `"end"` |
| `showName` | `boolean` | `false` |
| `open` | `boolean` | – |
| `defaultOpen` | `boolean` | `false` |
| `onOpenChange` | `(open: boolean) => void` | – |
| `portal` | `boolean` | `true` |
| `ref` | `Ref<HTMLButtonElement>` | – |
| `className` | `string` | – |

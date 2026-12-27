# Select

Lista de opções com um valor.

<!-- busca: seletor, lista -->
<!-- grupo: Escolhas -->

## Uso
```tsx
import { Select } from "pingaui";

export default () => <Select label="Setor" options={[{ value: "suporte", label: "Suporte" }, { value: "vendas", label: "Vendas" }, { value: "financeiro", label: "Financeiro" }]} defaultValue="suporte" />;
```

## Propriedades
### SelectProps
Aceita também as de `Omit<ComponentPropsWithoutRef<typeof Radix.Root>, "children">`.

| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | obrigatória |
| `description` | `string` | – |
| `placeholder` | `string` | `"Selecione uma opção"` |
| `id` | `string` | – |
| `className` | `string` | – |
| `options` | `{ value: string; label: string; icon?: ReactNode; disabled?: boolean }[]` | obrigatória |

## Personalizar
| Variável | Padrão | O que muda |
|---|---|---|
| `--g-menu-item-h` | `32px`; `44px` no toque | altura da linha de todos os menus e listas que abrem de um botão |

O fundo é de vidro. `data-material="solid"` no `<html>` deixa todas as camadas sólidas, e quem pede mais contraste ou menos transparência no aparelho já as recebe assim.

# CommandPalette

Busca de comandos pelo teclado.

<!-- busca: comando, atalho, buscar -->
<!-- grupo: Camadas -->

## Uso
```tsx
import { CommandPalette } from "pingaui";

export default () => <CommandPalette autoFocus={false} items={[{ id: "1", label: "Nova conversa", group: "Criar", shortcut: "N" }, { id: "2", label: "Novo cliente", group: "Criar" }, { id: "3", label: "Ajustes", group: "Ir para" }]} />;
```

### Em janela
`CommandPaletteDialog` mostra a mesma paleta em uma janela de vidro. O atalho que a abre é do seu sistema:

```tsx
import { CommandPaletteDialog } from "pingaui";

const [aberta, setAberta] = useState(false);
useEffect(() => {
  const teclar = (event: KeyboardEvent) => {
    if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "k") return;
    event.preventDefault();
    setAberta(true);
  };
  window.addEventListener("keydown", teclar);
  return () => window.removeEventListener("keydown", teclar);
}, []);

<CommandPaletteDialog open={aberta} onOpenChange={setAberta} items={comandos} onSelect={executar} />
```

Escolher um comando fecha a janela, devolve o foco a quem a abriu e só então chama `onSelect`: se ele abrir outra janela, ela sabe para onde voltar. Esc limpa a busca e, com ela vazia, fecha. Nada anima, porque ela responde ao teclado.

As medidas mudam por `--g-command-palette-width` (560px) e `--g-command-palette-height` (400px, a altura da lista).

## Propriedades
### CommandItem
| Propriedade | Tipo | Padrão |
|---|---|---|
| `id` | `string` | obrigatória |
| `label` | `string` | obrigatória |
| `description` | `string` | – |
| `group` | `string` | – |
| `keywords` | `string[]` | – |
| `icon` | `ReactNode` | – |
| `shortcut` | `string` | – |

### CommandPaletteProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `items` | `CommandItem[]` | obrigatória |
| `placeholder` | `string` | `"Buscar comandos"` |
| `onSelect` | `(item: CommandItem) => void` | – |
| `onClose` | `() => void` | – |
| `label` | `string` | `"Paleta de comandos"` |
| `autoFocus` | `boolean` | `false` |

### CommandPaletteDialogProps
Aceita também as de `Omit<CommandPaletteProps, "autoFocus" \| "onClose">`.

| Propriedade | Tipo | Padrão |
|---|---|---|
| `open` | `boolean` | obrigatória |
| `onOpenChange` | `(open: boolean) => void` | obrigatória |

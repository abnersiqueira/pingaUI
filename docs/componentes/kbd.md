# Kbd

Teclas de um atalho.

<!-- busca: tecla, atalho -->
<!-- grupo: Dados -->

## Uso
```tsx
import { Kbd } from "pingaui";

export default () => <Kbd keys={["mod", "k"]} />;
```

## Propriedades
### KbdProps
Aceita também as de `Omit<HTMLAttributes<HTMLElement>, "children">`.

| Propriedade | Tipo | Padrão |
|---|---|---|
| `keys` | `string \| readonly string[]` | – |
| `children` | `ReactNode` | – |
| `size` | `KbdSize` | `"md"` |
| `platform` | `KbdPlatform` | `"auto"` |
| `listen` | `boolean` | `false` |
| `pressed` | `boolean` | `false` |
| `onTrigger` | `(event: KeyboardEvent) => void` | – |

# Drawer

Gaveta que entra por um dos lados.

<!-- busca: gaveta, painel lateral -->
<!-- grupo: Camadas -->

## Uso
```tsx
import { Button, Drawer, DrawerClose, DrawerContent, DrawerTrigger } from "pingaui";

export default () => (
  <Drawer>
    <DrawerTrigger asChild><Button variant="secondary">Abrir gaveta</Button></DrawerTrigger>
    <DrawerContent title="Filtros" description="Valem só para esta lista."><DrawerClose asChild><Button variant="primary">Aplicar</Button></DrawerClose></DrawerContent>
  </Drawer>
);
```

## Propriedades
### DrawerContentProps
Aceita também as de `ComponentPropsWithoutRef<typeof Radix.Content>`.

| Propriedade | Tipo | Padrão |
|---|---|---|
| `title` | `string` | obrigatória |
| `description` | `string` | – |
| `children` | `ReactNode` | obrigatória |
| `side` | `"left" \| "right" \| "top" \| "bottom"` | – |
| `container` | `HTMLElement \| null` | – |

# Checkbox

Caixa de seleção com rótulo e descrição.

<!-- busca: marcar, caixa -->
<!-- grupo: Escolhas -->

## Uso
```tsx
import { Checkbox } from "pingaui";

export default () => <Checkbox label="Receber resumo diário" description="Enviado às 8h." defaultChecked />;
```

## Propriedades
### CheckboxProps
Aceita também as de `ComponentPropsWithoutRef<typeof Root>`.

| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | – |
| `description` | `string` | – |

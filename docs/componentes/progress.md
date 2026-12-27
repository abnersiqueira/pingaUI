# Progress

Barra de progresso com valor.

<!-- busca: barra, andamento -->
<!-- grupo: Retorno -->

## Uso
```tsx
import { Progress } from "pingaui";

export default () => <div style={{ width: 280 }}><Progress label="Importando clientes" value={64} /></div>;
```

## Propriedades
### ProgressProps
Aceita também as de `Omit<React.HTMLAttributes<HTMLDivElement>, "children">`.

| Propriedade | Tipo | Padrão |
|---|---|---|
| `value` | `number` | `0` |
| `max` | `number` | `100` |
| `label` | `string` | – |
| `showValue` | `boolean` | `false` |

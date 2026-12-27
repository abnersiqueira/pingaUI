# Alert

Aviso dentro da página.

<!-- busca: aviso, erro, sucesso -->
<!-- grupo: Retorno -->

## Uso
```tsx
import { Alert } from "pingaui";

export default () => <Alert tone="warning" title="Seu plano termina em 3 dias">Renove para não perder o acesso.</Alert>;
```

## Propriedades
### AlertProps
Aceita também as de `HTMLAttributes<HTMLDivElement>`.

| Propriedade | Tipo | Padrão |
|---|---|---|
| `tone` | `AlertTone` | `"info"` |
| `title` | `string` | obrigatória |
| `children` | `ReactNode` | – |
| `open` | `boolean` | `true` |
| `onDismiss` | `() => void` | – |

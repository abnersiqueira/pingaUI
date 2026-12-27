# Input

Campo de texto com rótulo, ajuda e erro.

<!-- busca: campo, texto -->
<!-- grupo: Campos -->

## Uso
```tsx
import { Input } from "pingaui";

export default () => <Input label="Nome" placeholder="Ana Souza" description="Como aparece nas conversas." />;
```

## Propriedades
### InputProps
Aceita também as de `InputHTMLAttributes<HTMLInputElement>`.

| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | obrigatória |
| `description` | `string` | – |
| `error` | `string` | – |

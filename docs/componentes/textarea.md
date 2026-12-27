# Textarea

Texto longo, com rótulo, ajuda e erro.

<!-- busca: campo, texto, mensagem -->
<!-- grupo: Campos -->

## Uso
```tsx
import { Textarea } from "pingaui";

export default () => <Textarea label="Observações" placeholder="Escreva aqui" />;
```

## Propriedades
### TextareaProps
Aceita também as de `TextareaHTMLAttributes<HTMLTextAreaElement>`.

| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | obrigatória |
| `description` | `string` | – |
| `error` | `string` | – |

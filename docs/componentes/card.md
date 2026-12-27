# Card

Cartão com mídia, situação e prévia.

<!-- busca: cartão -->
<!-- grupo: Dados -->

## Uso
```tsx
import { Card } from "pingaui";

export default () => <div style={{ width: 300 }}><Card title="Plano Equipe" description="Até 20 atendentes." status="Ativo" details="Renova em 14 de janeiro." /></div>;
```

## Propriedades
### CardProps
Aceita também as de `HTMLAttributes<HTMLElement>`.

| Propriedade | Tipo | Padrão |
|---|---|---|
| `title` | `string` | obrigatória |
| `description` | `string` | – |
| `media` | `ReactNode` | – |
| `action` | `ReactNode` | – |
| `avatar` | `ReactNode` | – |
| `meta` | `ReactNode` | – |
| `status` | `string` | – |
| `details` | `ReactNode` | – |
| `open` | `boolean` | – |
| `defaultOpen` | `boolean` | `false` |
| `onOpenChange` | `(open: boolean) => void` | – |

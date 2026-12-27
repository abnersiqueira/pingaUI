# Slider

Controle deslizante com um ou dois valores.

<!-- busca: deslizar, faixa, valor -->
<!-- grupo: Escolhas -->

## Uso
```tsx
import { Slider } from "pingaui";

export default () => <Slider label="Volume" defaultValue={60} marks={[0, 50, 100]} />;
```

## Voltar ao valor de antes
Um esbarrão muda um valor que ninguém anotou. Enquanto o controle está com o foco, um traço marca onde ele estava, e "Voltar a 60" devolve o valor exato. Ao sair do controle, os dois somem.

- Esc no meio do arraste desiste dele, e a janela em volta continua aberta.
- Devolver o valor chama `onValueChange` e `onValueCommit`. Desistir com Esc chama só `onValueChange`.
- O botão precisa de `showValue`; sem ele, fica só o traço. O texto muda com `restoreLabel`.

## Propriedades
### SliderMark
| Propriedade | Tipo | Padrão |
|---|---|---|
| `value` | `number` | obrigatória |
| `label` | `string` | – |

### SliderProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | obrigatória |
| `value` | `T` | – |
| `defaultValue` | `T` | – |
| `onValueChange` | `(value: T) => void` | – |
| `onValueCommit` | `(value: T) => void` | – |
| `min` | `number` | `0` |
| `max` | `number` | `100` |
| `step` | `number` | `1` |
| `largeStep` | `number` | – |
| `marks` | `(number \| SliderMark)[]` | `[]` |
| `minStepsBetweenThumbs` | `number` | `0` |
| `format` | `(value: number) => string` | `escritor(step)` |
| `showValue` | `boolean` | `true` |
| `thumbLabels` | `[string, string]` | – |
| `start` | `ReactNode` | – |
| `end` | `ReactNode` | – |
| `name` | `string` | – |
| `disabled` | `boolean` | – |
| `restoreLabel` | `(value: string) => string` | `value => `Voltar a ${value}`` |
| `className` | `string` | – |

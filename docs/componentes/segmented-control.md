# SegmentedControl

Poucas opções lado a lado, com marca que desliza.

<!-- busca: abas, alternar, segmentado, etiqueta, toque, arrastar -->
<!-- grupo: Escolhas -->

## Uso
```tsx
import { SegmentedControl } from "pingaui";
import { useState } from "react";

export default function Exemplo() {
  const [visao, setVisao] = useState("lista");
  return <div><SegmentedControl label="Visão" value={visao} onValueChange={setVisao} options={[{ value: "lista", label: "Lista" }, { value: "quadro", label: "Quadro" }, { value: "agenda", label: "Agenda" }]} /></div>;
}
```

## No toque
O dedo cobre a opção que vai ser escolhida. Por isso, segurar por 80 ms mostra o nome dela em uma etiqueta acima do controle, em letra maior, que segue o dedo. Soltar escolhe; sair 24 px desiste, sem mudar nada. Sem espaço em cima, a etiqueta fica embaixo.

Deslizar rápido, sem esperar a etiqueta, também escolhe a opção em que o dedo termina. O toque rápido continua um clique, e arrastar para cima ou para baixo rola a página.

Com mouse, teclado ou movimento reduzido, nada muda. Se as opções não cabem na largura, arrastar rola a lista, e não há etiqueta. Dentro de uma área que rola para os lados, arrastar sobre a peça escolhe, e não rola.

## Propriedades
### Segment
| Propriedade | Tipo | Padrão |
|---|---|---|
| `value` | `string` | obrigatória |
| `label` | `string` | obrigatória |
| `accessory` | `ReactNode` | – |

### SegmentedControlProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `options` | `Segment[]` | obrigatória |
| `value` | `string` | obrigatória |
| `onValueChange` | `(value: string) => void` | obrigatória |
| `label` | `string` | – |
| `onOptionIntent` | `(value: string) => void` | – |
| `fullWidth` | `boolean` | – |
| `className` | `string` | – |
| `indicatorTransition` | `{ duration?: number; [opcao: string]: unknown }` | – |

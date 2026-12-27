# ControlPanel

Painel de ajustes rápidos: o que a pessoa muda várias vezes por dia, em dois toques, sem passar pela página de configurações.

<!-- busca: ajustes, configurações, preferências, disponível, som, volume, densidade, tema, modo noturno, painel, liga desliga, vidro -->
<!-- peso: ControlPanel 4.5, ControlToggle 11.25 -->
<!-- grupo: Escolhas -->

## Quando usar
- De três a oito ajustes que mudam no meio do trabalho: disponível, som, volume, densidade, tema, conta de envio.
- O resultado aparece na hora, na tela ou no servidor.

## Quando não usar
- O que se configura uma vez, ou só vale ao salvar: uma página com campos e [ActionButton](action-button.md).
- Ações, como sair ou exportar: use [DropdownMenu](dropdown-menu.md) ou [UserMenu](user-menu.md).
- Um ajuste sozinho: use [Switch](switch.md), [Slider](slider.md) ou [SegmentedControl](segmented-control.md) direto na página.

## Uso
```tsx
import { Button, ControlChoice, ControlPanel, ControlRange, ControlSection, ControlToggle } from "pingaui";
import { useState } from "react";

export default function Exemplo() {
  const [som, setSom] = useState(true), [volume, setVolume] = useState(60), [conta, setConta] = useState("suporte");
  return (
    <ControlPanel label="Ajustes rápidos" trigger={<Button variant="secondary">Ajustes</Button>}>
      <ControlToggle label="Som" checked={som} onCheckedChange={setSom} />
      <ControlRange label="Volume" value={volume} format={v => `${v}%`} onValueCommit={setVolume} />
      <ControlSection value="conta" label="Conta de envio" valueText={conta === "suporte" ? "Suporte" : "Vendas"}>
        <ControlChoice list label="Conta de envio" value={conta} onValueChange={setConta} options={[{ value: "suporte", label: "Suporte" }, { value: "vendas", label: "Vendas" }]} />
      </ControlSection>
    </ControlPanel>
  );
}
```

Com `trigger`, o painel abre do botão, em vidro. Se não cabe em cima nem embaixo, como no celular deitado, abre ao lado; se ainda assim falta altura, uma seta avisa que há mais. Sem `trigger`, fica parado na página, sólido.

### Mudança que depende do servidor
Devolva uma promessa, e só troque o seu valor quando ela der certo:

```tsx
<ControlToggle label="Disponível" checked={disponivel} onCheckedChange={async valor => { await salvar(valor); setDisponivel(valor); }} />
```

O valor novo aparece na hora. Depois de 150 ms, a linha diz "Aplicando…". Se a promessa falha, a linha volta ao valor anterior e mostra a mensagem do erro, que fica até a próxima mudança. Escreva essa mensagem para pessoas: `throw new Error("Seu turno começa às 8:00.")`. As mensagens técnicas do navegador viram "Tente de novo.".

- Vai um pedido por vez. Do que a pessoa muda enquanto espera, só o último é enviado.
- Fechar o painel não cancela nada: a falha é anunciada a quem usa leitor de tela, e o motivo está na linha quando o painel reabre. Para avisar quem enxerga, chame também o `toast`.
- A promessa precisa terminar. Sem limite de tempo no seu pedido, a linha fica em "Aplicando…".

### Alternar e abrir
`ControlSection` abre mais ajustes no lugar da lista, com "Voltar". Com `checked` e `onCheckedChange`, ela também liga e desliga, e são dois alvos: a linha abre, a chave alterna. É um nível só: não ponha uma seção dentro de outra.

## Propriedades
### ControlPanel
| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `label` | `string` | obrigatória | nome do painel |
| `trigger` | `ReactElement` | – | o botão que abre; sem ele, o painel fica na página |
| `open`, `defaultOpen` | `boolean` | – | |
| `onOpenChange` | `(open: boolean) => void` | – | |
| `side` | `"top" \| "right" \| "bottom" \| "left"` | `"bottom"` | lado do botão |
| `align` | `"start" \| "center" \| "end"` | `"end"` | |
| `section`, `defaultSection` | `string \| null` | `null` | seção aberta |
| `onSectionChange` | `(section: string \| null) => void` | – | |
| `appearance` | `"panel" \| "flat" \| "none"` | `"panel"` | só parado na página |
| `labels` | `Partial<ControlPanelLabels>` | em português | `on`, `off`, `mixed`, `applying`, `failed`, `retry`, `back` |
| `classNames` | `Partial<Record<ControlPanelPart, string>>` | – | uma classe por parte |

### Em todas as linhas
| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `label` | `string` | obrigatória | não repita na mesma seção |
| `icon` | `ReactNode` | – | |
| `lockedReason` | `string` | – | bloqueia a mudança e escreve o motivo |
| `mixed` | `boolean` | `false` | valores diferentes no que a linha controla |
| `classNames` | `Partial<Record<ControlPart, string>>` | – | `icon`, `label`, `value`, `control` |

### ControlToggle
| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `checked` | `boolean` | obrigatória | |
| `onCheckedChange` | `(checked: boolean) => void \| Promise<unknown>` | obrigatória | |
| `valueText` | `ReactNode` | "Ligado", "Desligado" | o valor por escrito |

### ControlRange
| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `value` | `number` | obrigatória | |
| `onValueCommit` | `(value: number) => void \| Promise<unknown>` | – | ao soltar, ou a cada tecla |
| `onValueChange` | `(value: number) => void` | – | a cada passo, para o que muda só na tela; se o envio falha, recebe de volta o valor anterior |
| `min`, `max`, `step` | `number` | `0`, `100`, `1` | |
| `format` | `(value: number) => string` | número | o valor por escrito |

### ControlChoice
| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `options` | `{ value, label, description? }[]` | obrigatória | |
| `value` | `string` | obrigatória | |
| `onValueChange` | `(value: string) => void \| Promise<unknown>` | obrigatória | |
| `list` | `boolean` | `false` | uma opção por linha, com `description`; para nomes longos ou mais de três |
| `valueText` | `ReactNode` | – | linha de apoio embaixo do nome |

Sem `list`, as opções ficam ao lado do nome e, se não cabem, embaixo.

### ControlSection
| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `value` | `string` | obrigatória | identifica a seção em `section` |
| `valueText` | `ReactNode` | – | o valor de agora |
| `checked`, `onCheckedChange` | como em `ControlToggle` | – | com eles, a linha também liga e desliga |
| `children` | `ReactNode` | obrigatória | o conteúdo da seção |

## Teclado
| Tecla | O que faz |
|---|---|
| Tab | anda entre os blocos |
| Espaço | liga e desliga |
| Setas | só dentro de uma faixa ou de uma escolha |
| Enter | abre a seção; o foco vai à opção escolhida, ou ao primeiro controle |
| Esc | volta da seção para a linha que a abriu; na lista, fecha o painel |

## Acessibilidade
- Bloqueada, a chave continua no Tab e diz o motivo. Uma escolha bloqueada vira texto.
- Misto, falha e bloqueio são escritos, e não só coloridos.
- Só a falha é anunciada. "Aplicando…" não interrompe a leitura.

## Personalizar
Partes de `classNames` no painel: `section`, `back` e `title`. Nas linhas: `icon`, `label`, `value` e `control`. `className`, `style` e os atributos vão para o painel, também quando ele flutua.

| Variável | Padrão | O que muda |
|---|---|---|
| `--g-control-panel-width` | `320px` | largura |
| `--g-control-panel-row` | `48px` | altura mínima das linhas; no toque, nunca menos de 44 px |
| `--g-control-panel-padding` | `8px` | folga em volta |

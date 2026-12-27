# Approval

O pedido da IA que depende de uma pessoa: o que vai acontecer, o que muda, aprovar ou recusar, e o recibo da decisão.

<!-- busca: aprovação, aprovar, recusar, autorizar, humano no circuito, human in the loop, robô, agente, ia, desfazer, recibo -->
<!-- peso: Approval 8.25 -->
<!-- grupo: IA -->

## Quando usar
- A IA quer fazer algo que sai do sistema, custa dinheiro ou não tem volta: enviar mensagem, dar desconto, apagar cadastro.
- Peça uma aprovação por plano ou lote, e só para o que importa. Pedido demais vira clique automático.

## Quando não usar
- A própria pessoa clicou em "Excluir": use [ConfirmMorph](confirm-morph.md), [HoldToConfirm](hold-to-confirm.md) ou [Dialog](dialog.md).
- Mostrar o que a IA já fez: use [Trace](trace.md).

## Uso
```tsx
import { Approval } from "pingaui";

<Approval
  requestId={pedido.id}
  status={pedido.status}
  title="Enviar lembrete para 3 clientes"
  requestedBy="Assistente de cobrança"
  reversible={false}
  changes={[{ label: "Horário", before: "Agora", after: "Amanhã às 9:00" }]}
  confirmLabel="Enviar lembrete"
  onApprove={() => aprovar(pedido.id)}
  onDeny={motivo => recusar(pedido.id, motivo)}
/>
```

**Quem decide é o servidor.** A peça chama `onApprove` e continua em "Enviando…" até a promessa terminar **e** `status` mudar. Ela não diz "Aprovada" antes, nem se `status` mudar no meio do envio. Se a promessa falhar, tudo o que a pessoa digitou continua lá.

- **Devolva a promessa.** Se quem envia não devolve (como o `mutate` do TanStack Query), passe `busy` durante o envio.
- **O servidor precisa aceitar a mesma decisão duas vezes sem repetir a ação.** A tela barra o clique duplo, mas não uma segunda aba.
- **Pedido diferente, `requestId` diferente**, também quando a IA muda o que quer fazer. O motivo e os ajustes digitados não passam de um para o outro, e o foco vai para o título do novo.

### Ajustar antes de aprovar
Com `editable`, o valor de `after` vira um campo. `onApprove` recebe só o que a pessoa mudou, por `id` ou `label`:

```tsx
<Approval
  changes={[{ id: "texto", label: "Mensagem", after: rascunho, editable: true }]}
  onApprove={({ edits }) => enviar(edits.texto ?? rascunho)}
/>
```

Para outros controles, como escolher quem recebe, use `children` e guarde o estado na sua tela. `blockedReason` diz por que ainda não dá para aprovar.

### Confirmação mais forte
`confirmation` põe uma caixa para marcar antes de aprovar. Para exigir segurar o botão, troque-o. O `HoldToConfirm` pesa 68 KB com dependências, e por isso não vem junto:

```tsx
<Approval
  renderApprove={({ approve, label, busy }) => <HoldToConfirm tone="danger" label={`Segure para ${label}`} confirmed={busy} onConfirm={approve} />}
/>
```

### Desfazer
Com `onUndo`, o recibo mostra "Desfazer" até `undoUntil`. Quando a ação sai do sistema, como uma mensagem, adie o envio até o fim desse prazo.

## Propriedades
### Approval
Aceita também os atributos de `<div>`, menos `title`.

| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `status` | `ApprovalStatus` | obrigatória | situação no servidor; veja Estados |
| `title` | `string` | obrigatória | o que vai acontecer |
| `requestedBy` | `string` | obrigatória | quem pediu |
| `reversible` | `boolean \| string` | obrigatória | se dá para desfazer; um texto explica como |
| `confirmLabel` | `string` | obrigatória | o verbo da ação, nunca "OK" |
| `onApprove` | `(decision: { edits: Record<string, string> }) => void \| Promise<unknown>` | obrigatória | aprovou |
| `onDeny` | `(reason?: string) => void \| Promise<unknown>` | obrigatória | recusou |
| `requestId` | `string` | – | identifica o pedido; muda quando o pedido é outro |
| `description` | `ReactNode` | – | por que a IA pede isto |
| `meta` | `ReactNode` | – | no alto, à direita: "1 de 3" |
| `changes` | `ApprovalChange[]` | – | o que muda |
| `maxChanges` | `number` | `6` | quantas aparecem antes de "Mostrar mais" |
| `children` | `ReactNode` | – | conteúdo próprio, depois das mudanças, enquanto espera |
| `scope` | `ReactNode` | – | quem ou o que é atingido: "312 clientes" |
| `risk` | `"low" \| "medium" \| "high"` | – | escreve o risco e muda o tom do cartão |
| `expiresAt` | `Date \| string \| number` | – | até quando decidir |
| `confirmation` | `string` | – | texto de uma caixa que precisa ser marcada antes |
| `blockedReason` | `string` | – | por que ainda não dá para aprovar |
| `renderApprove` | `(context: { approve, label, busy }) => ReactNode` | – | troca o botão de aprovar |
| `denyReason` | `"optional" \| "required" \| "none"` | `"optional"` | se a recusa pede motivo |
| `busy` | `boolean` | `false` | decisão a caminho, quando não há promessa |
| `error` | `ReactNode` | – | por que a decisão não foi aceita; em `failed`, o que houve com a ação |
| `decidedBy`, `decidedAt` | `string`, `Date \| string \| number` | – | quem e quando |
| `decisionNote` | `ReactNode` | – | motivo da recusa, ou outra anotação do recibo |
| `onUndo` | `() => void \| Promise<unknown>` | – | mostra "Desfazer" em `approved` e `denied` |
| `undoUntil` | `Date \| string \| number` | – | até quando dá para desfazer |
| `actions` | `ReactNode` | – | botões a mais, antes e depois da decisão |
| `appearance` | `"panel" \| "flat" \| "none"` | `"panel"` | superfície |
| `labels` | `Partial<ApprovalLabels>` | português | todos os textos |
| `classNames` | `Partial<Record<ApprovalPart, string>>` | – | uma classe por parte |

### ApprovalChange
| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `label` | `string` | obrigatória | nome do campo |
| `id` | `string` | o `label` | chave em `edits` |
| `before` | `ReactNode` | – | sem ela, o campo é novo; `null` ou `""` aparece como "vazio" |
| `after` | `ReactNode` | – | como fica |
| `editable` | `boolean` | `false` | deixa ajustar o texto antes de aprovar |

Quando antes e depois são textos, só as palavras que mudaram ficam destacadas.

## Estados
| Estado | O que acontece |
|---|---|
| `waiting` | o pedido, com aprovar e recusar |
| `waiting`, com o prazo passado no relógio da tela | avisa "O prazo pode ter vencido", e os botões continuam: o relógio do aparelho pode estar errado |
| enviando | os botões esperam, e o foco fica onde estava |
| falhou ao decidir | diz o que houve e mantém o que foi digitado |
| `approved`, `denied`, `undone` | recibo com quem e quando |
| `failed` | "Aprovada, mas a ação falhou", com `error` |
| `expired` | o prazo venceu sem decisão |
| `superseded` | outro pedido tomou o lugar |

Clique que chega até 350 ms depois de o cartão aparecer ou mudar de lugar não vale: ele pode ter sido mirado em outro botão. A peça avisa e pede de novo. Em teste automático, espere esse tempo antes de clicar, ou acione pelo teclado. Um controle seu em `renderApprove` que não use clique, como o de segurar, cuida disso sozinho.

## Teclado
| Tecla | O que faz |
|---|---|
| Tab | passa por campos, caixa e botões |
| Enter ou Espaço | aciona o botão em foco; tecla presa não repete |
| Esc | fecha o motivo da recusa e guarda o texto |

Não há atalho para aprovar.

## Acessibilidade
- Aparecer não move o foco. O leitor de tela ouve uma vez "Esperando sua aprovação" e o título; dentro de uma peça que já anuncia as novidades, fica calado.
- Depois da decisão, o foco vai ao recibo, só se estava no cartão.
- Situação, risco e falta de volta aparecem em texto, não só em cor.
- "Desfazer" não some enquanto está em foco, mesmo com o prazo vencido.

## Personalizar
Partes de `classNames`: `header`, `title`, `description`, `meta`, `changes`, `body`, `facts`, `warning`, `reason`, `error`, `actions`, `approve`, `deny`, `receipt` e `undo`.

| Variável | Padrão | O que muda |
|---|---|---|
| `--g-approval-tone` | cor de ação, ou a do risco | borda do cartão |
| `--g-approval-padding` | `18px` | espaço de dentro |
| `--g-approval-gap` | `14px` | espaço entre as partes |
| `--g-approval-radius` | `20px`, conforme `shape` | cantos do cartão |
| `--g-approval-title-size` | `--g-fs-lg` | tamanho do título |
| `--g-approval-label-width` | `8.5em` | coluna com o nome dos campos |
| `--g-approval-button-radius` | pílula, conforme `shape` | cantos dos botões |

Cor, forma e letra vêm do tema. Para mudar só um trecho, use `PingaTheme`.

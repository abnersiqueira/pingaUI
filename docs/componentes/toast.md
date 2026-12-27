# Toaster e toast

Aviso passageiro no canto da tela, chamado de qualquer lugar do código.

<!-- busca: notificação, alerta, mensagem -->
<!-- grupo: Retorno -->

## Quando usar
- Confirmar algo que já aconteceu, sem interromper.
- Oferecer "Desfazer" logo depois de uma ação.

## Quando não usar
- A pessoa precisa decidir antes de continuar: use [Dialog](dialog.md).
- O erro é de um campo: use `error` no [Field](field.md).

## Uso
Coloque `<Toaster />` uma vez na raiz do sistema, para ele montar antes de qualquer janela abrir; senão, F8 não alcança os avisos com a janela aberta. Chame `toast()` de qualquer lugar.

```tsx
import { Toaster, toast } from "pingaui";

<Toaster />

toast({ title: "Salvo", tone: "success" });
```

`toast()` devolve um id. `toast.dismiss(id)` fecha aquele aviso; sem id, fecha todos.

Para uma espera, use o tom `loading` e troque o aviso no lugar quando ela terminar:

```tsx
const id = toast({ title: "Enviando contrato…", tone: "loading" });
await enviar();
toast.update(id, { title: "Contrato enviado", tone: "success" });
```

`toast.update` troca todas as opções, recomeça o tempo e anuncia o texto novo. Se a pessoa já fechou o aviso, o resultado aparece mesmo assim; outro `loading`, como "45%", não o traz de volta.

## Quantos ficam à vista
Um aviso novo aparece na hora: não há fila. Ficam até 3 avisos comuns. Quando chega o quarto, sai o mais antigo sem `action`; se todos têm, o mais antigo. A idade conta da última mudança. O que está com o mouse ou o foco nunca sai. `danger`, `loading` e `durationMs: 0` não entram na conta e ficam até alguém fechar ou atualizar. Se a pilha não cabe na tela, ela rola.

Em uma ação sobre vários registros, use um aviso só ("4 conversas arquivadas"): de quatro avisos comuns criados juntos, o primeiro nem aparece.

## Propriedades
Opções de `toast()`:

| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `title` | `string` | obrigatória | o que aconteceu |
| `description` | `string` | – | detalhe |
| `tone` | `"info" \| "success" \| "warning" \| "danger" \| "loading"` | `"info"` | cor e ícone; `loading` mostra o indicador |
| `action` | `{ label, onAction }` | – | um botão no aviso |
| `durationMs` | `number` | `5000`; sem limite com `action` | tempo na tela; com 0, em `danger` e em `loading`, só some quando fechado |

Propriedades de `<Toaster />`:

| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `label` | `string` | `"Aviso"` | nome de cada aviso para leitores de tela |
| `regionLabel` | `string` | `"Avisos ({hotkey})"` | nome da área de avisos |
| `closeLabel` | `string` | `"Fechar"` | nome do botão de fechar |

## Estados
`open` e `closed`, em `data-state`. O tempo para enquanto o mouse ou o foco do teclado está nos avisos e enquanto a pessoa está em outra janela.

Arrastar para o lado fecha; se soltar antes de 80 px, o aviso volta.

## Teclado
| Tecla | O que faz |
|---|---|
| F8 | leva o foco aos avisos, mesmo com uma janela aberta |
| Escape | com o foco nos avisos, fecha só o aviso; com o foco em outro lugar, não fecha nenhum |

## Acessibilidade
- Cada tom tem ícone próprio, além da cor.
- Se a ação do aviso chama `toast.update` nele mesmo, como "Tentar de novo", ele continua aberto e com o foco.
- Quando a pilha se move, um clique dado com o mouse parado não aciona o vizinho que veio parar ali. O segundo clique de um duplo clique em fechar também não aciona a página atrás.
- Com "reduzir movimento", os avisos só esmaecem.
- Só `danger` interrompe o leitor de tela; os outros esperam a fala atual terminar.

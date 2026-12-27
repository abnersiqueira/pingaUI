# EventCalendar

Agenda em mês, semana, dia e lista, com eventos que mudam de horário.

<!-- busca: agenda, calendário, eventos, compromissos, reunião, horário, semana, mês, google calendar -->
<!-- grupo: Datas -->

## Quando usar
- Ver e reorganizar compromissos com hora marcada: visitas, plantões, reuniões.

## Quando não usar
- Escolher uma data em um formulário: use [DatePicker](date-picker.md).
- O que já aconteceu, em ordem: use [Timeline](timeline.md).

## Uso
```tsx
import { EventCalendar } from "pingaui";

<EventCalendar
  label="Agenda do time" events={eventos}
  onEventChange={({ event, start, end }) => salvar(event.id, start, end)}
  onEventSelect={abrirEvento} onSlotSelect={criarEvento}
/>
```

Os eventos são do sistema: a agenda só muda quando `events` muda. Se `onEventChange` devolver uma promessa, o evento espera no lugar novo. Atualize `events` antes de ela terminar; se ela falhar, o evento volta sozinho.

Sem `onEventChange`, nada se move. Sem `onSlotSelect`, os horários vazios não são clicáveis.

As datas valem no fuso do aparelho. Não há eventos que se repetem nem visão por sala ou pessoa: para uma repetição, mande um evento para cada dia.

## Propriedades
### EventCalendar
| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `label` | `string` | obrigatória | nome da agenda |
| `events` | `CalendarEvent[]` | obrigatória | os eventos, em qualquer ordem |
| `view` | `"month" \| "week" \| "day" \| "list"` | – | vista |
| `defaultView` | `CalendarView` | `"week"` | vista inicial, sem controle do sistema |
| `onViewChange` | `(view: CalendarView) => void` | – | avisa a troca de vista |
| `date` | `Date` | – | qualquer dia do período à vista |
| `defaultDate` | `Date` | hoje | dia inicial |
| `onDateChange` | `(date: Date) => void` | – | avisa a troca de período |
| `onEventChange` | `(change: CalendarEventChange) => void \| Promise<void>` | – | `{ event, start, end }`, com o evento como era |
| `onEventSelect` | `(event: CalendarEvent) => void` | – | clique ou Enter em um evento |
| `onSlotSelect` | `(slot: CalendarSlot) => void` | – | `{ start, end, allDay }` do horário ou do dia vazio |
| `weekStartsOn` | `0` a `6` | `0` | 0 é domingo |
| `step` | `number` | `15` | de quantos em quantos minutos um evento anda |
| `height` | `number \| string` | `640` | a grade rola por dentro |
| `locale` | `string` | `"pt-BR"` | datas e horas |
| `labels` | `Partial<EventCalendarLabels>` | português | textos e anúncios |

### CalendarEvent
| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `id` | `string` | obrigatória | identificador |
| `title` | `string` | obrigatória | nome |
| `start` | `Date` | obrigatória | começo |
| `end` | `Date` | obrigatória | fim; com `allDay`, o último dia, incluído |
| `allDay` | `boolean` | – | ocupa dias inteiros |
| `tone` | `"accent" \| "success" \| "warning" \| "danger" \| "neutral"` | `"accent"` | cor; o sentido precisa estar também no título |
| `readOnly` | `boolean` | – | não se move |

## Estados
| Estado | O que acontece |
|---|---|
| mesmo horário | os eventos dividem a largura do dia |
| 24 horas ou mais | vai para a faixa "Dia inteiro" |
| na mão | acompanha o ponteiro, de 15 em 15 minutos |
| salvando | esmaece no lugar novo e não pode ser pego |
| falhou | volta ao horário de antes, com anúncio. O motivo é o sistema que diz, como em um [toast](toast.md) |
| mais de 3 no mesmo dia do mês | "+2" leva à vista do dia |

Com o ponteiro, arraste o evento; puxe a borda de baixo para mudar o fim. Em toque, segure um instante antes.

## Teclado
| Tecla | O que faz |
|---|---|
| Enter, em um evento | abre |
| Espaço, em um evento | pega, e depois solta |
| Setas, com o evento na mão | mudam o dia e a hora; se ele sair do período, a agenda vai junto |
| Shift e setas, com o evento na mão | mudam o fim |
| Esc | devolve |
| Setas, em um horário vazio | andam pela grade |
| Enter, em um horário vazio | escolhe |

## Acessibilidade
- O nome de cada evento traz o dia e o horário, e cada mudança é anunciada.
- Nem todo mundo consegue arrastar. Em `onEventSelect`, abra uma janela com data e hora editáveis.
- A altura de um evento é a duração dele, e um evento curto fica com menos de 44 px em toque. A vista de lista tem linhas inteiras.

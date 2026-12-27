# Receitas de tela

Escolha uma só. Monte as regiões de cima para baixo e tire o que o pedido não precisa. Antes de usar, leia cada componente com `ler_componentes`. As regras do `guia` com `topico: "regras"` valem em todas: leia antes de escrever.

Toda tela começa com `<h1>` à esquerda e as ações à direita, com um só botão `primary`. Cada região cuida dos próprios estados: uma consulta que falha não derruba a tela inteira.

## Lista de registros
Título com "Novo…" → `SearchField` e filtros → `DataTable` com ações na linha → `Dialog` para criar poucos campos e para excluir. O código está em `guia` com `topico: "exemplo"`.
- Muitos campos para criar: use uma página de formulário, não o `Dialog`.

## Painel
1. Título e período (`SegmentedControl` ou `DateRangePicker`), que vale para tudo abaixo.
2. De 3 a 5 `MetricCard`, com `context` dizendo o período. Em `suffix`, inclua o espaço: `" min"`.
3. Um ou dois gráficos: evolução em `LineChart`, comparação em `BarChart`. Só o `LineChart` tem `loading`; nos outros, `Skeleton` no lugar. Nenhum tem `error`: mostre a mensagem e "Tentar de novo" no lugar do gráfico.
4. `DataTable` com o que pede ação hoje; o detalhe abre em `Drawer`.
- Ao trocar o período, os números antigos ficam na tela até os novos chegarem. Descarte a resposta do período anterior se ela chegar depois.

## Formulário
1. Uma coluna, com até 560 px. Mais de 8 campos: divida em grupos com `<h2>`. Etapas que dependem uma da outra: `Stepper`.
2. Campo certo para cada dado, `required` nos obrigatórios e a mensagem junto do campo.
3. Opções que vêm do servidor: carregando, falhou (com "Tentar de novo") e prontas.
4. `ActionButton` com `type="submit"`; ao lado, Cancelar com `variant="ghost"`.
- Se o servidor recusar, mantenha o que a pessoa digitou e diga o motivo.
- Depois de salvar, avise com `toast` e leve ao registro ou à lista.

## Detalhe de um registro
1. `Breadcrumb` até a lista.
2. Nome no `<h1>`, situação em `Badge` e as ações: a principal à vista, as outras em `DropdownMenu`.
3. Coluna larga com os assuntos, em `Tabs` se forem 3 ou mais. Coluna estreita com os dados fixos em `<dl>`; em tela estreita, ela vai para baixo.
4. Histórico em `Timeline`.
- Estados: `Skeleton` enquanto carrega; erro com "Tentar de novo"; `EmptyState` com volta à lista quando o registro não existe.
- Uma consulta rápida, sem sair da lista, é `Drawer`, não página.

## Configurações
1. Seções por assunto, em `Tabs` ou uma abaixo da outra, cada uma com `<h2>` e uma frase do que muda.
2. O que vale na hora é `Switch`: grave ao trocar e, se falhar, volte ao valor anterior e avise com `toast`.
3. O que vale ao salvar são campos com um `ActionButton` por seção, nunca misturados com `Switch` na mesma seção.
4. O que não tem volta fica por último, separado, com `Dialog` e `variant="danger"`.

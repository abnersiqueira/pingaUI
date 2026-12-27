# Qual componente usar

| A pessoa quer | Use |
|---|---|
| Ver, ordenar e selecionar registros | `DataTable` |
| Buscar na lista | `SearchField` |
| Filtrar por situação, setor… | `FilterToolbar`; com 2 a 4 opções fixas, `SegmentedControl` |
| Trocar de página | `Pagination`; para carregar ao rolar, `onEndReached` da `DataTable` |
| Ver a situação de um registro | `Badge` com `tone` |
| Ver um número importante | `MetricCard` |
| Ver uma evolução ou comparação | `LineChart`, `BarChart`; no meio de um texto ou cartão, `Sparkline` |
| Escrever texto | `Field`; longo, `Textarea` |
| Digitar CPF, CNPJ, CEP, telefone ou reais | `CpfField`, `CnpjField`, `CepField`, `PhoneField`, `MoneyField` |
| Escolher um em uma lista | `Select`; lista longa, `Combobox`; vários, `MultiSelect` |
| Escolher data ou período | `DatePicker`, `DateRangePicker` |
| Ligar algo que vale na hora | `Switch`; que vale ao salvar, `Checkbox` |
| Mudar vários ajustes no meio do trabalho | `ControlPanel`; o que se configura uma vez, uma página com campos |
| Enviar arquivo | `FileDropzone` |
| Salvar, enviar ou excluir | `ActionButton` |
| Agir na hora, abrir, navegar | `Button` |
| Ver mais ações de um item | `DropdownMenu` |
| Confirmar o que não tem volta | `Dialog`; em linha de lista, `ConfirmMorph` |
| Preencher poucos campos sem sair da tela | `Dialog` |
| Ver detalhes sem perder a lista | `Drawer` |
| Separar assuntos da mesma página | `Tabs` |
| Saber que deu certo | `toast` |
| Ler um aviso que fica na página | `Alert` |
| Entender uma tela sem dados | `EmptyState` |
| Esperar o conteúdo | `loading` do próprio componente; sem ele, `Skeleton` |

## Pares parecidos
Prefira o primeiro. O segundo só entra pelo motivo ao lado.

| Prefira | Em vez de | Motivo para o segundo |
|---|---|---|
| `Field` | `Input`, `FormField` | `FormField` embrulha um controle que não tem rótulo |
| `DataTable` | `SortableDataTable` | nenhum em tela de sistema |
| `toast` | `ToastStack` | nenhum em tela de sistema |
| `PhoneField` | `PhoneInput` | telefone de outros países |
| `MoneyField` (reais) | `MoneyInput` (centavos) | outra moeda |
| `ActionButton` | `Button` com `loading` | a espera é controlada por outra parte da tela |

## Não use para dados do sistema
`PageHeader`, `EmptyStates` e `PlanComparison` são demonstrações com conteúdo fixo. Faça o cabeçalho da página com `<h1>` e `Button`.

Menu lateral, casca do sistema e outros: procure com `buscar_componentes` antes de escrever o seu.

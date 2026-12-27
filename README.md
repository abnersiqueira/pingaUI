# pingaUI

**[Ver o site, com todos os componentes](https://abnersiqueira.github.io/pingaUI/)**

Biblioteca de componentes React em português do Brasil: tema neutro, claro e escuro, estados resolvidos e tabelas rápidas. Funciona com Vite e Next.js (React 18.2+).

## Instalação
Precisa do React 18.2 ou mais novo, em Vite ou Next.js. Os estilos vêm em um arquivo só, `pingaui/estilos.css`, e as dependências (Radix e ícones) são instaladas junto.

```bash
npm i pingaui
```

## Uso
```tsx
import "pingaui/estilos.css"; // uma vez
import { ActionButton, DataTable, Toaster, toast } from "pingaui";
```
O CSS define o esquema escuro na página inteira (`color-scheme`). Em um sistema claro, ponha `data-theme="light"` no `<html>` antes de importar.

Tudo se ajusta por atributos no `<html>`:

| Atributo | Valores |
|---|---|
| `data-theme` | `dark` (padrão), `light` |
| `data-accent` | `blue` (padrão), `neutral`, `violet`, `green`, `amber`, `orange`, `coral`, `rose` |
| `data-density` | `comfortable` (padrão), `compact`; em só um trecho da página, passe ainda `density="compact"` à DataTable |

`applyTheme({ theme, accent, density, shape, colors, chart, font })` troca tudo sem que cada controle mude num ritmo. `accent` aceita a cor da marca em `#rrggbb`, e `shape` vai de cantos retos a redondos. `<PingaTheme>` faz o mesmo só em um trecho, e `themeAttributes` escreve no `<html>` já no servidor. A página Tema da vitrine mostra as variáveis `--g-*`.

TypeScript: o pacote exige `moduleResolution: "bundler"`, o padrão de Vite e Next.

## Componentes
- **Ações:** [ActionButton](docs/componentes/action-button.md) · [ActionSwap](docs/componentes/action-swap.md) · [Button](docs/componentes/button.md) · [ButtonGroup](docs/componentes/button-group.md) · [ConfirmMorph](docs/componentes/confirm-morph.md) · [ContextMenu](docs/componentes/context-menu.md) · [CopyButton](docs/componentes/copy-button.md) · [DropdownMenu](docs/componentes/dropdown-menu.md) · [FloatingButtonGroup](docs/componentes/floating-button-group.md) · [HoldToConfirm](docs/componentes/hold-to-confirm.md) · [IconMorph](docs/componentes/icon-morph.md) · [Reactions](docs/componentes/reactions.md) · [SplitButton](docs/componentes/split-button.md) · [SwipeActions](docs/componentes/swipe-actions.md) · [ThemeSwitch](docs/componentes/theme-switch.md) · [UserMenu](docs/componentes/user-menu.md)
- **Campos:** [CepField](docs/componentes/cep-field.md) · [CnpjField](docs/componentes/cnpj-field.md) · [ColorPicker](docs/componentes/color-picker.md) · [CpfField](docs/componentes/cpf-field.md) · [ExpandingSearch](docs/componentes/expanding-search.md) · [Field](docs/componentes/field.md) · [FileDropzone](docs/componentes/file-dropzone.md) · [FormField](docs/componentes/form-field.md) · [InlineEdit](docs/componentes/inline-edit.md) · [Input](docs/componentes/input.md) · [InputGroup](docs/componentes/input-group.md) · [MentionInput](docs/componentes/mention-input.md) · [MoneyField](docs/componentes/money-field.md) · [MoneyInput](docs/componentes/money-input.md) · [NumberField](docs/componentes/number-field.md) · [OtpInput](docs/componentes/otp-input.md) · [PasswordField](docs/componentes/password-field.md) · [PasswordStrength](docs/componentes/password-strength.md) · [PhoneField](docs/componentes/phone-field.md) · [PhoneInput](docs/componentes/phone-input.md) · [RichTextEditor](docs/componentes/rich-text-editor.md) · [ScrubInput](docs/componentes/scrub-input.md) · [SearchField](docs/componentes/search-field.md) · [ShortcutRecorder](docs/componentes/shortcut-recorder.md) · [SignaturePad](docs/componentes/signature-pad.md) · [TagInput](docs/componentes/tag-input.md) · [Textarea](docs/componentes/textarea.md)
- **Escolhas:** [BillingToggle](docs/componentes/billing-toggle.md) · [Cascader](docs/componentes/cascader.md) · [Checkbox](docs/componentes/checkbox.md) · [ChipGroup](docs/componentes/chip-group.md) · [Combobox](docs/componentes/combobox.md) · [ElasticSlider](docs/componentes/elastic-slider.md) · [EmojiPicker](docs/componentes/emoji-picker.md) · [MorphSelect](docs/componentes/morph-select.md) · [MultiSelect](docs/componentes/multi-select.md) · [Questionnaire](docs/componentes/questionnaire.md) · [RadioCards](docs/componentes/radio-cards.md) · [RadioGroup](docs/componentes/radio-group.md) · [RangeHistogramSlider](docs/componentes/range-histogram-slider.md) · [Rating](docs/componentes/rating.md) · [RulerSlider](docs/componentes/ruler-slider.md) · [SegmentedControl](docs/componentes/segmented-control.md) · [Select](docs/componentes/select.md) · [Slider](docs/componentes/slider.md) · [Switch](docs/componentes/switch.md) · [ToggleGroup](docs/componentes/toggle-group.md)
- **Datas:** [Calendar](docs/componentes/calendar.md) · [DatePicker](docs/componentes/date-picker.md) · [DateRangePicker](docs/componentes/date-range-picker.md) · [EventCalendar](docs/componentes/event-calendar.md) · [TimePicker](docs/componentes/time-picker.md)
- **Estrutura:** [Accordion](docs/componentes/accordion.md) · [Breadcrumb](docs/componentes/breadcrumb.md) · [ExpandableCard](docs/componentes/expandable-card.md) · [ExpandableText](docs/componentes/expandable-text.md) · [ResizablePanels](docs/componentes/resizable-panels.md) · [ScrollArea](docs/componentes/scroll-area.md) · [Separator](docs/componentes/separator.md) · [Sidebar](docs/componentes/sidebar.md) · [SplitView](docs/componentes/split-view.md) · [Tabs](docs/componentes/tabs.md)
- **Camadas:** [BottomSheet](docs/componentes/bottom-sheet.md) · [CommandPalette](docs/componentes/command-palette.md) · [Dialog](docs/componentes/dialog.md) · [Drawer](docs/componentes/drawer.md) · [HoverCard](docs/componentes/hover-card.md) · [NotificationCenter](docs/componentes/notification-center.md) · [Popover](docs/componentes/popover.md) · [Tooltip](docs/componentes/tooltip.md)
- **Retorno:** [Alert](docs/componentes/alert.md) · [AnnouncementBar](docs/componentes/announcement-bar.md) · [CookieConsent](docs/componentes/cookie-consent.md) · [Countdown](docs/componentes/countdown.md) · [EmptyState](docs/componentes/empty-state.md) · [OnboardingChecklist](docs/componentes/onboarding-checklist.md) · [Progress](docs/componentes/progress.md) · [Skeleton](docs/componentes/skeleton.md) · [Spinner](docs/componentes/spinner.md) · [Stepper](docs/componentes/stepper.md) · [Toaster e toast](docs/componentes/toast.md) · [ToastStack](docs/componentes/toast-stack.md) · [UsageMeter](docs/componentes/usage-meter.md)
- **Dados:** [AnimatedCounter](docs/componentes/animated-counter.md) · [Avatar](docs/componentes/avatar.md) · [AvatarGroup](docs/componentes/avatar-group.md) · [Badge](docs/componentes/badge.md) · [Card](docs/componentes/card.md) · [CardStack](docs/componentes/card-stack.md) · [Carousel](docs/componentes/carousel.md) · [ChatThread](docs/componentes/chat-thread.md) · [CodeBlock](docs/componentes/code-block.md) · [DataGrid](docs/componentes/data-grid.md) · [DataTable](docs/componentes/data-table.md) · [FileType](docs/componentes/file-type.md) · [FilterToolbar](docs/componentes/filter-toolbar.md) · [ImageCompare](docs/componentes/image-compare.md) · [Item](docs/componentes/item.md) · [JsonViewer](docs/componentes/json-viewer.md) · [Kanban](docs/componentes/kanban.md) · [Kbd](docs/componentes/kbd.md) · [MetricCard](docs/componentes/metric-card.md) · [Pagination](docs/componentes/pagination.md) · [ReorderableList](docs/componentes/reorderable-list.md) · [SortableDataTable](docs/componentes/sortable-data-table.md) · [StatusDot](docs/componentes/status-dot.md) · [Timeline](docs/componentes/timeline.md) · [TreeTable](docs/componentes/tree-table.md) · [TreeView](docs/componentes/tree-view.md)
- **Gráficos:** [ActivityHeatmap](docs/componentes/activity-heatmap.md) · [BarChart](docs/componentes/bar-chart.md) · [BrushChart](docs/componentes/brush-chart.md) · [CohortChart](docs/componentes/cohort-chart.md) · [DonutChart](docs/componentes/donut-chart.md) · [ForecastChart](docs/componentes/forecast-chart.md) · [FunnelChart](docs/componentes/funnel-chart.md) · [Gauge](docs/componentes/gauge.md) · [LineChart](docs/componentes/line-chart.md) · [Ridgeline](docs/componentes/ridgeline.md) · [SankeyChart](docs/componentes/sankey-chart.md) · [SlopeChart](docs/componentes/slope-chart.md) · [Sparkline](docs/componentes/sparkline.md) · [StatusGrid](docs/componentes/status-grid.md) · [Streamgraph](docs/componentes/streamgraph.md) · [Treemap](docs/componentes/treemap.md) · [WaffleChart](docs/componentes/waffle-chart.md) · [WaterfallChart](docs/componentes/waterfall-chart.md)
- **IA:** [Approval](docs/componentes/approval.md) · [Conversation](docs/componentes/conversation.md) · [MessageInput](docs/componentes/message-input.md) · [Sources e Citation](docs/componentes/sources.md) · [StreamingResponse](docs/componentes/streaming-response.md) · [Trace](docs/componentes/trace.md)
- **Texto:** [InViewTitle](docs/componentes/in-view-title.md) · [SlotText](docs/componentes/slot-text.md) · [TextMorph](docs/componentes/text-morph.md) · [TextReveal](docs/componentes/text-reveal.md) · [TextShimmer](docs/componentes/text-shimmer.md) · [WaveText](docs/componentes/wave-text.md)
- **Blocos:** [ComparisonTable](docs/componentes/comparison-table.md) · [ContactSection](docs/componentes/contact-section.md) · [CtaSection](docs/componentes/cta-section.md) · [EmptyStates](docs/componentes/empty-states.md) · [FaqSection](docs/componentes/faq-section.md) · [LoginCentered](docs/componentes/login-centered.md) · [LogoMarquee](docs/componentes/logo-marquee.md) · [PageHeader](docs/componentes/page-header.md) · [PlanComparison](docs/componentes/plan-comparison.md) · [SignupForm](docs/componentes/signup-form.md) · [SiteFooter](docs/componentes/site-footer.md) · [StatsBand](docs/componentes/stats-band.md)

- **Peso:** o `estilos.css` tem cerca de 78 KB comprimidos e vale para todos. O JavaScript só entra para o que você importa.
- **Cores e fonte:** todos usam as variáveis `--g-*` do tema e seguem `data-theme` e `data-accent`. `data-density` muda a altura de botões, campos, tabelas e itens da barra lateral.
- **Next.js:** `<PingaProvider link={Link} image={Image}>` troca os links e imagens pelos do framework.
- **Blocos:** vêm com dados de exemplo. Passe os seus antes de publicar.

## Formatos
`formatCpf`, `formatCnpj`, `formatPhone`, `formatCep`, `formatMoney`, `isValidCpf`, `isValidCnpj`, `isValidPhone`, `isValidCep` e `parsePhone` seguem as regras dos campos e rodam também no servidor. A página Formatos da vitrine mostra cada uma.

## Agentes (MCP)
O `pingaui-mcp` ensina um agente de código a montar telas com o pingaUI: guia em passos, busca de componentes, propriedades exatas e conferência do TSX. Roda na máquina de quem usa, sem rede nem chave. Ele sai junto com a biblioteca, com o mesmo número de versão. No projeto:

```bash
npm i -D pingaui-mcp
```

Depois, ponha a configuração do seu agente no repositório, e quem baixar o projeto já recebe o servidor. No Windows, o Claude Code pede `"command": "cmd"` e `"/c", "npx"` no começo de `args`.

| Onde | Arquivo na raiz do projeto | A skill `usar-pinga-ui` |
|---|---|---|
| Claude Code | `.mcp.json`: `{ "mcpServers": { "pinga": { "command": "npx", "args": ["--no", "pingaui-mcp"] } } }` | carrega na sessão interativa, como `/pinga:usar-pinga-ui`; em `claude -p` e no Agent SDK, não |
| Codex | `.codex/config.toml`: `mcp_servers.pinga = { command = "npx", args = ["--no", "pingaui-mcp"] }` | não carrega |
| OpenCode | `opencode.json`: `{ "mcp": { "pinga": { "type": "local", "command": ["npx", "--no", "pingaui-mcp"] } } }` | carrega |

O `--no` impede o `npx` de baixar outra versão quando o pacote não está instalado. Onde a skill não carrega, o mesmo texto chega pela tool `guia`, que o servidor manda chamar primeiro.

### Manter e publicar o MCP
O catálogo sai dos documentos, dos exemplos e dos tipos. Mudou um deles? Rode `go generate ./... && go test ./...` em `mcp/`; o teste falha se o catálogo ficar para trás.

Com Go 1.26+, `node mcp/npm/montar.mjs` monta os pacotes para macOS, Linux e Windows, instala e testa o do sistema em que roda e mostra os comandos para publicar. Nome e versão saem do `package.json` da raiz.

## Desenvolvimento
```bash
npm ci
npm run build && npm test   # o teste de pacote usa o dist/
npm run size                # limites de peso, e o peso com dependências
npm run test:e2e            # monta a vitrine e testa no navegador
npm --prefix vitrine run dev # abre a vitrine (depois de ./scripts/preparar-vitrine.sh)
./scripts/testar-next.sh    # instala num app Next novo
node scripts/docs-propriedades.mjs # reescreve as tabelas de propriedades a partir dos tipos
node scripts/medir-tabela.mjs <dist antigo> <dist novo>
```

## Pôr um componente na vitrine
1. Escreva `docs/componentes/<nome>.md` com o título, uma frase de resumo e seções `##`, incluindo "Uso" (com o `import`), "Propriedades" e "Estados". Abaixo do resumo, `<!-- busca: ... -->` lista outros nomes pelos quais alguém procuraria o componente.
2. Crie `vitrine/src/exemplos/<nome>/1.tsx`, `2.tsx`… A primeira linha é um comentário com o título do exemplo; o primeiro arquivo é o principal.

O menu, a página, a miniatura e a busca saem desses arquivos.

## Documentos
[Regras de interface](docs/regras-de-interface.md) · [Avisos de terceiros](THIRD_PARTY_NOTICES.md)

## Licença
[MIT](LICENSE), de Abner Siqueira.

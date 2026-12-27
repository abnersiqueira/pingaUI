import "./tema/tema.css";
import "./tema/cores.css";

export { applyTheme, type Accent, type Density, type Material, type Shape, type Theme, type ThemeColors, type ThemeOptions } from "./tema/applyTheme";
export { themeAttributes } from "./tema/opcoes";
export { contrastRatio, type HexColor } from "./tema/cor";
export { PingaTheme, type PingaThemeProps } from "./tema/PingaTheme";
export { Button, type ButtonProps, type IconOnlyProps } from "./componentes/button/Button";
export { ActionButton, type ActionButtonHandle, type ActionButtonProps } from "./componentes/action-button/ActionButton";
export { ActionSwap, type ActionSwapProps, type ActionSwapState } from "./componentes/action-swap/ActionSwap";
export { CopyButton, type CopyButtonProps } from "./componentes/copy-button/CopyButton";
export { ThemeSwitch, type ThemeSwitchProps } from "./componentes/theme-switch/ThemeSwitch";
export { useAction, type UseActionOptions, type UseActionResult } from "./ganchos/useAction";
export type { ActionStatus } from "./estados/acao";
export type { DataStatus } from "./estados/dados";
export type { AgentStatus, ResponseStatus } from "./ia/situacao";
export type { Appearance } from "./pecas/aparencia";
export type { ChartBaseProps, ChartLabels, ChartPart } from "./graficos/Moldura";
export { Field, type FieldProps } from "./componentes/field/Field";
export { CpfField, type CpfFieldProps } from "./componentes/cpf-field/CpfField";
export { CnpjField, type CnpjFieldProps } from "./componentes/cnpj-field/CnpjField";
export { CepField, type CepFieldProps } from "./componentes/cep-field/CepField";
export { PhoneField, type PhoneFieldProps } from "./componentes/phone-field/PhoneField";
export { MoneyField, type MoneyDetails, type MoneyFieldProps } from "./componentes/money-field/MoneyField";
export type { FormattedDetails, FormattedFieldProps } from "./pecas/CampoFormatado";
export { Dialog, DialogClose, type DialogProps } from "./componentes/dialog/Dialog";
export { Toaster, type ToasterProps } from "./componentes/toast/Toaster";
export { toast, type ToastOptions, type ToastTone } from "./componentes/toast/toast";
export { DataTable, type Column, type DataTableLabels, type DataTableProps, type Sort } from "./componentes/data-table/DataTable";
export { DataGrid, type DataGridCell, type DataGridChange, type DataGridColumn, type DataGridColumnType, type DataGridEditor, type DataGridFailure, type DataGridLabels, type DataGridPart, type DataGridProps, type DataGridSource } from "./componentes/data-grid/DataGrid";
export { SelectionBar, type SelectionBarAction, type SelectionBarContext, type SelectionBarItem, type SelectionBarLabels, type SelectionBarPart, type SelectionBarProps, type SelectionBarResult } from "./componentes/selection-bar/SelectionBar";
export * from "./lib/pinga-provider";

// Formatos: rodam também no servidor
export { formatCpf, isValidCpf } from "./formatos/cpf";
export { formatCnpj, isValidCnpj } from "./formatos/cnpj";
export { formatCep, isValidCep } from "./formatos/cep";
export { formatMoney } from "./formatos/reais";
export { formatPhone, isValidPhone, parsePhone } from "./formatos/telefone";

// Ações
export * from "./componentes/button-group/button-group";
export * from "./componentes/confirm-morph/confirm-morph";
export { Approval, type ApprovalChange, type ApprovalLabels, type ApprovalPart, type ApprovalProps, type ApprovalRisk, type ApprovalStatus } from "./componentes/approval/Approval";
export * from "./componentes/context-menu/context-menu";
export * from "./componentes/dropdown-menu/dropdown-menu";
export * from "./componentes/floating-button-group/floating-button-group";
export * from "./componentes/hold-to-confirm/hold-to-confirm";
export * from "./componentes/icon-morph/icon-morph";
export * from "./componentes/reactions/reactions";
export * from "./componentes/split-button/split-button";
export * from "./componentes/swipe-actions/swipe-actions";
export { Toolbar, ToolbarButton, ToolbarGroup, ToolbarPanel, ToolbarSeparator, type ToolbarButtonProps, type ToolbarGroupProps, type ToolbarLabels, type ToolbarPanelProps, type ToolbarPart, type ToolbarProps, type ToolbarSide } from "./componentes/toolbar/Toolbar";
export * from "./componentes/user-menu/user-menu";

// Campos
export { InputGroup, type InputGroupProps } from "./componentes/input-group/InputGroup";
export * from "./componentes/color-picker/color-picker";
export * from "./componentes/expanding-search/expanding-search";
export * from "./componentes/file-dropzone/file-dropzone";
export * from "./componentes/form-field/form-field";
export * from "./componentes/inline-edit/inline-edit";
export * from "./componentes/input/input";
export * from "./componentes/mention-input/mention-input";
export { MessageInput, type MessageAttachment, type MessageDraft, type MessageInputHandle, type MessageInputLabels, type MessageInputPart, type MessageInputProps, type MessageMention, type MessageRejection, type MessageTrigger, type MessageTriggerItem } from "./componentes/message-input/MessageInput";
export * from "./componentes/money-input/money-input";
export * from "./componentes/number-field/number-field";
export * from "./componentes/otp-input/otp-input";
export * from "./componentes/password-field/password-field";
export * from "./componentes/password-strength/password-strength";
export * from "./componentes/phone-input/phone-input";
export * from "./componentes/rich-text-editor/rich-text-editor";
export * from "./componentes/scrub-input/scrub-input";
export * from "./componentes/search-field/search-field";
export * from "./componentes/shortcut-recorder/shortcut-recorder";
export * from "./componentes/signature-pad/signature-pad";
export * from "./componentes/tag-input/tag-input";
export * from "./componentes/textarea/textarea";

// Escolhas
export { Cascader, type CascaderLabels, type CascaderOption, type CascaderProps } from "./componentes/cascader/Cascader";
export { EmojiPicker, type EmojiPickerLabels, type EmojiPickerProps } from "./componentes/emoji-picker/EmojiPicker";
export type { EmojiSkinTone } from "./componentes/emoji-picker/emojis-busca";
export { Questionnaire, type Question, type QuestionnaireAnswers, type QuestionnaireLabels, type QuestionnaireProps, type QuestionOption } from "./componentes/questionnaire/Questionnaire";
export * from "./componentes/billing-toggle/billing-toggle";
export * from "./componentes/checkbox/checkbox";
export * from "./componentes/chip-group/chip-group";
export * from "./componentes/combobox/combobox";
export * from "./componentes/elastic-slider/elastic-slider";
export * from "./componentes/morph-select/morph-select";
export * from "./componentes/multi-select/multi-select";
export * from "./componentes/radio-cards/radio-cards";
export * from "./componentes/radio-group/radio-group";
export * from "./componentes/range-histogram-slider/range-histogram-slider";
export * from "./componentes/rating/rating";
export * from "./componentes/ruler-slider/ruler-slider";
export * from "./componentes/segmented-control/segmented-control";
export { default as SegmentedControl } from "./componentes/segmented-control/segmented-control";
export { ControlChoice, ControlPanel, ControlRange, ControlSection, ControlToggle, type ControlChoiceProps, type ControlOption, type ControlPanelLabels, type ControlPanelPart, type ControlPanelProps, type ControlPart, type ControlRangeProps, type ControlSectionProps, type ControlToggleProps } from "./componentes/control-panel/ControlPanel";
export * from "./componentes/select/select";
export * from "./componentes/slider/slider";
export * from "./componentes/switch/switch";
export * from "./componentes/toggle-group/toggle-group";

// Datas
export { EventCalendar, type CalendarEvent, type CalendarEventChange, type CalendarSlot, type CalendarView, type EventCalendarLabels, type EventCalendarProps } from "./componentes/event-calendar/EventCalendar";
export * from "./componentes/calendar/calendar";
export * from "./componentes/date-picker/date-picker";
export * from "./componentes/date-range-picker/date-range-picker";
export * from "./componentes/time-picker/time-picker";

// Estrutura
export {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarHeader, SidebarItem, SidebarProvider, SidebarSubmenu, SidebarTrigger, useSidebar,
  type SidebarGroupProps, type SidebarItemProps, type SidebarProps, type SidebarProviderProps, type SidebarSubmenuProps, type SidebarTriggerProps,
} from "./componentes/sidebar/Sidebar";
export { StickyBar, type StickyBarLabels, type StickyBarPart, type StickyBarProps, type StickyBarStatus, type StickyBarTone } from "./componentes/sticky-bar/StickyBar";
export { Separator, type SeparatorProps } from "./componentes/separator/Separator";
export * from "./componentes/accordion/accordion";
export * from "./componentes/breadcrumb/breadcrumb";
export * from "./componentes/expandable-card/expandable-card";
export * from "./componentes/expandable-text/expandable-text";
export * from "./componentes/resizable-panels/resizable-panels";
export { SplitView, type SplitViewArea, type SplitViewControls, type SplitViewLabels, type SplitViewMode, type SplitViewPart, type SplitViewProps } from "./componentes/split-view/SplitView";
export * from "./componentes/scroll-area/scroll-area";
export * from "./componentes/tabs/tabs";

// Camadas
export * from "./componentes/bottom-sheet/bottom-sheet";
export * from "./componentes/command-palette/command-palette";
export * from "./componentes/drawer/drawer";
export * from "./componentes/hover-card/hover-card";
export { Peek, type PeekLabels, type PeekPart, type PeekProps, type PeekStatus } from "./componentes/peek/Peek";
export * from "./componentes/notification-center/notification-center";
export { TaskActivity, type TaskActivityEvent, type TaskActivityLabels, type TaskActivityPart, type TaskActivityProps, type TaskActivityStatus, type TaskActivityItem } from "./componentes/task-activity/TaskActivity";
export * from "./componentes/popover/popover";
export * from "./componentes/tooltip/tooltip";

// Retorno
export { Trace, type TraceLabels, type TracePart, type TraceProps, type TraceStatus, type TraceStep } from "./componentes/trace/Trace";
export { formatDuration } from "./componentes/trace/duracao";
export { Sources, type Source, type SourcesLabels, type SourcesPart, type SourcesProps, type SourceStatus } from "./componentes/sources/Sources";
export { Citation, type CitationProps } from "./componentes/sources/Citation";
export { Spinner, type SpinnerProps } from "./componentes/spinner/Spinner";
export * from "./componentes/alert/alert";
export * from "./componentes/announcement-bar/announcement-bar";
export * from "./componentes/cookie-consent/cookie-consent";
export * from "./componentes/countdown/countdown";
export * from "./componentes/empty-state/empty-state";
export * from "./componentes/onboarding-checklist/onboarding-checklist";
export * from "./componentes/progress/progress";
export * from "./componentes/skeleton/skeleton";
export * from "./componentes/stepper/stepper";
export * from "./componentes/toast-stack/toast-stack";
export * from "./componentes/usage-meter/usage-meter";

// Dados
export { Kanban, type KanbanColumn, type KanbanLabels, type KanbanMove, type KanbanPart, type KanbanPlace, type KanbanProps, type KanbanSuggestion, type KanbanSummary } from "./componentes/kanban/Kanban";
export { KanbanCard, type KanbanCardNote, type KanbanCardOwner, type KanbanCardPart, type KanbanCardProps, type KanbanCardTag, type KanbanCardTone } from "./componentes/kanban/KanbanCard";
export { FileType, type FileTypeProps } from "./componentes/file-type/FileType";
export { fileExtension, fileFamily, type FileFamily } from "./componentes/file-type/familias";
export { Item, ItemGroup, type ItemGroupProps, type ItemProps } from "./componentes/item/Item";
export * from "./componentes/animated-counter/animated-counter";
export * from "./componentes/avatar/avatar";
export * from "./componentes/avatar-group/avatar-group";
export * from "./componentes/badge/badge";
export * from "./componentes/card/card";
export * from "./componentes/card-stack/card-stack";
export * from "./componentes/carousel/carousel";
export * from "./componentes/chat-thread/chat-thread";
export { Conversation } from "./componentes/conversation/Conversation";
export type { ConversationHandle, ConversationLabels, ConversationMessage, ConversationMoment, ConversationMomentKind, ConversationPart, ConversationProps, ConversationRole, ConversationSide } from "./componentes/conversation/tipos";
export * from "./componentes/code-block/code-block";
export * from "./componentes/streaming-response/StreamingResponse";
export * from "./componentes/filter-toolbar/filter-toolbar";
export * from "./componentes/image-compare/image-compare";
export * from "./componentes/json-viewer/json-viewer";
export * from "./componentes/kbd/kbd";
export * from "./componentes/metric-card/metric-card";
export * from "./componentes/pagination/pagination";
export * from "./componentes/reorderable-list/reorderable-list";
export * from "./componentes/sortable-data-table/sortable-data-table";
export * from "./componentes/status-dot/status-dot";
export * from "./componentes/timeline/timeline";
export * from "./componentes/tree-table/tree-table";
export * from "./componentes/tree-view/tree-view";

// Gráficos
export * from "./componentes/activity-heatmap/activity-heatmap";
export * from "./componentes/bar-chart/bar-chart";
export * from "./componentes/brush-chart/brush-chart";
export {
  CohortChart, type Cohort, type CohortCell, type CohortChartProps, type CohortLabels, type CohortPart, type CohortView,
} from "./componentes/cohort-chart/CohortChart";
export * from "./componentes/donut-chart/donut-chart";
export * from "./componentes/forecast-chart/forecast-chart";
export * from "./componentes/gauge/gauge";
export * from "./componentes/funnel-chart/funnel-chart";
export * from "./componentes/line-chart/line-chart";
export * from "./componentes/ridgeline/ridgeline";
export * from "./componentes/sankey-chart/SankeyChart";
export * from "./componentes/slope-chart/slope-chart";
export * from "./componentes/sparkline/sparkline";
export { StatusGrid, type StatusGridItem, type StatusGridLabels, type StatusGridPart, type StatusGridProps, type StatusGridStatus, type StatusGridTone } from "./componentes/status-grid/StatusGrid";
export * from "./componentes/streamgraph/streamgraph";
export * from "./componentes/treemap/treemap";
export * from "./componentes/waffle-chart/waffle-chart";
export { WaterfallChart, type WaterfallBaseline, type WaterfallChartLabels, type WaterfallChartPart, type WaterfallChartProps, type WaterfallStep } from "./componentes/waterfall-chart/WaterfallChart";

// Texto
export * from "./componentes/in-view-title/in-view-title";
export * from "./componentes/slot-text/slot-text";
export * from "./componentes/text-morph/text-morph";
export * from "./componentes/text-reveal/text-reveal";
export * from "./componentes/text-shimmer/text-shimmer";
export * from "./componentes/wave-text/wave-text";

// Blocos
export * from "./componentes/comparison-table/comparison-table";
export * from "./componentes/contact-section/contact-section";
export * from "./componentes/cta-section/cta-section";
export * from "./componentes/empty-states/empty-states";
export * from "./componentes/faq-section/faq-section";
export * from "./componentes/login-centered/login-centered";
export * from "./componentes/logo-marquee/logo-marquee";
export * from "./componentes/page-header/page-header";
export * from "./componentes/plan-comparison/plan-comparison";
export * from "./componentes/signup-form/signup-form";
export * from "./componentes/site-footer/site-footer";
export * from "./componentes/stats-band/stats-band";

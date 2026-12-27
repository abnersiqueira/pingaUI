# Regras de uma tela

- **Botão forte:** um `primary` por área. É o padrão de `Button` e `ActionButton`, então os outros precisam de `variant="secondary"` ou `"ghost"`.
- **Ação que espera:** `ActionButton` com `onAction` devolvendo a promessa. Para falhar, lance um erro. Ao lado de Cancelar, use `reserveWidth`. Em formulário, `type="submit"` valida e chama `onAction`; o `onSubmit` do `<form>` não é chamado.
- **Formulário:** campo obrigatório leva `required`. Valide ao enviar, com a mensagem no `error` de cada campo; onde não há `error`, como em `Select` e `DatePicker`, ponha a mensagem logo abaixo, com `role="alert"`.
- **Tabela:** `columns`, `getRowId` e `rowActions` fora do componente ou em `useMemo`/`useCallback`. Passe `loading`, `error`, `onRetry` e `emptyMessage`. Valores com `align: "end"`. Texto longo é cortado: dê um caminho até o registro.
- **Vazio:** a lista sem registros convida a criar o primeiro; a lista sem resultado oferece limpar o filtro.
- **Excluir:** `Dialog` com o nome do registro no título, `variant="danger"` no botão e `autoFocus` em Cancelar.
- **Retorno:** `toast({ title, tone })`, sem `toast.success`. Um aviso por ação em lote.
- **Acessível:** botão só com ícone tem `aria-label`; ação em linha diz de quem é ("Excluir Ana").
- **Formatos:** `formatMoney`, `formatCpf`, `formatCnpj`, `formatPhone` e `formatCep`; datas com `"pt-BR"`.
- **Tela estreita:** a página não rola para o lado em 390 px. Em grade, `repeat(auto-fit, minmax(min(100%, 200px), 1fr))`; em linha, `flexWrap: "wrap"`. A `DataTable` já rola dentro dela.
- **Ícones:** `lucide-react`, com `size={16} strokeWidth={1.75} absoluteStrokeWidth`. Confira se está no `package.json` do sistema; se ele já usa outra biblioteca, siga a dele.
- **Movimento:** os componentes já trazem o deles. Não anime linhas, cartões nem a entrada da página. No que for seu, só cor ao passar o mouse, com `var(--g-fast)`.
- **Sem** `alert`, `confirm`, `prompt` nem elemento nativo que o pingaUI já tem.

## Variáveis do tema
Use em `style` ou no CSS do sistema, como `var(--g-muted)`:
- fundo `--g-bg`, `--g-surface`, `--g-surface-2`; borda `--g-border`; texto `--g-text`, `--g-muted`;
- papéis `--g-action` com `--g-on-action`, `--g-accent`, `--g-accent-soft`, `--g-success`, `--g-warning`, `--g-danger`, `--g-info`;
- espaço `--g-space-1`, `2`, `3`, `4`, `5`, `6`, `8` e `12` (4, 8, 12, 16, 20, 24, 32 e 48 px); canto `--g-radius`, `--g-radius-sm`, `--g-radius-lg`;
- letra `--g-fs-xs`, `sm`, `md`, `lg`, `xl`, `2xl` e `3xl` (12, 13, 14, 16, 18, 24 e 32 px).

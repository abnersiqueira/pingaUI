/** `true` tem, `false` não tem, `"partial"` tem em parte, e um texto aparece como está. */
export type ComparisonValue = boolean | "partial" | string | { value: boolean | "partial" | string; note?: string };
export type ComparisonColumn = {
  id: string;
  name: string;
  /** Uma linha embaixo do nome, como o preço. */
  caption?: string;
  /** O seu produto: ganha a faixa colorida e fica à vista no celular. */
  highlight?: boolean;
};
export type ComparisonRow = {
  id: string;
  feature: string;
  hint?: string;
  /** Um valor para o `id` de cada coluna. */
  values: Record<string, ComparisonValue>;
};
export type ComparisonSection = { id: string; title: string; rows: ComparisonRow[] };

/** Os outros são tipos de solução, e não produtos de verdade. */
export const comparisonColumns: ComparisonColumn[] = [
  { id: "pinga", name: "pingaUI", caption: "R$ 59 por pessoa", highlight: true },
  { id: "caixa", name: "E-mail da equipe", caption: "R$ 28 por pessoa" },
  { id: "planilha", name: "Planilha", caption: "Grátis" },
  { id: "avulsos", name: "Programas separados", caption: "R$ 96 por pessoa" },
];
const linha = (id: string, feature: string, valores: ComparisonValue[], hint?: string): ComparisonRow => ({ id, feature, hint, values: Object.fromEntries(comparisonColumns.map((c, i) => [c.id, valores[i]!])) });
const parte = (note: string): ComparisonValue => ({ value: "partial", note });
export const comparisonSections: ComparisonSection[] = [
  { id: "atender", title: "Atendimento", rows: [
    linha("canais", "Canais na mesma tela", ["Todos", "Só e-mail", "Nenhum", "Um por programa"]),
    linha("fila", "Fila por prioridade", [true, false, parte("Feita à mão"), true]),
    linha("notas", "Notas internas", [true, parte("Por encaminhamento"), true, true], "O cliente não vê"),
    linha("prazos", "Prazo de resposta", [true, false, false, parte("Cada um com o seu")]),
  ] },
  { id: "equipe", title: "Equipe", rows: [
    linha("junto", "Duas pessoas na mesma conversa", [true, false, true, false]),
    linha("funcoes", "Permissões por função", [true, parte("Só dono e membro"), parte("Ver ou editar"), true]),
    linha("celular", "Aplicativo no celular", [true, true, true, true]),
  ] },
  { id: "ligar", title: "Automação", rows: [
    linha("fluxos", "Fluxos sem código", [true, parte("Regras simples"), false, parte("Cobrado à parte")], "Passa a conversa para a pessoa certa"),
    linha("ia", "Resumo da conversa", [true, false, false, false]),
    linha("api", "API aberta", [true, true, true, true]),
  ] },
  { id: "seguro", title: "Segurança", rows: [
    linha("registro", "Registro de quem fez o quê", [true, false, parte("Por arquivo"), false]),
    linha("brasil", "Dados guardados no Brasil", [true, parte("No plano maior"), false, parte("Depende de cada um")]),
  ] },
];

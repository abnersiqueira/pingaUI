/** `panel`: um plano, separado pelo tom. `flat`: superfície com contorno. `none`: sem fundo nem borda, para encaixar em outra caixa. */
export type Appearance = "panel" | "flat" | "none";
export const juntar = (...classes: (string | false | null | undefined)[]) => classes.filter(Boolean).join(" ") || undefined;

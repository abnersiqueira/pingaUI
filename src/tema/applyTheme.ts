import type { HexColor } from "./cor";
import { traduzir, type ThemeOptions } from "./opcoes";

export type { Accent, Density, Material, Shape, Theme, ThemeColors, ThemeOptions } from "./opcoes";

/** Escreve as opções no <html>. Guardar a preferência da pessoa fica com o sistema. */
export function applyTheme(options: ThemeOptions) {
  const root = document.documentElement, escrita = (nome: string) => root.style.getPropertyValue(nome), { colors } = options;
  // Cor da marca e painel podem chegar em chamadas separadas: o que falta em uma vem do que já está no <html>.
  const accent = options.accent ?? (colors !== undefined && root.dataset.accent === "custom" ? escrita("--_g-marca") as HexColor || undefined : undefined);
  const { dados, vars } = traduzir({ ...options, accent }, colors === undefined ? [escrita("--g-surface"), escrita("--g-bg")] : undefined);
  // Sem isto, cada controle mudaria de cor no próprio ritmo.
  root.dataset.gSwitching = "";
  Object.assign(root.dataset, dados);
  for (const [nome, valor] of Object.entries(vars)) if (valor === undefined) root.style.removeProperty(nome); else root.style.setProperty(nome, valor);
  // Força o navegador a calcular as cores novas ainda sem transição.
  void document.body.offsetHeight;
  delete root.dataset.gSwitching;
}

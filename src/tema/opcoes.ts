import type { CSSProperties } from "react";
import { marca, type HexColor } from "./cor";

export type Theme = "dark" | "light";
export type Accent = "blue" | "neutral" | "violet" | "green" | "amber" | "orange" | "coral" | "rose";
export type Density = "comfortable" | "compact";
/** `solid`: menus, janelas e barras flutuantes sem transparência. */
export type Material = "glass" | "solid";
export type Shape = "square" | "soft" | "round";

/** Uma cor CSS para cada papel. As que ficarem de fora seguem o tema. */
export interface ThemeColors {
  background?: string; surface?: string; surfaceAlt?: string; border?: string; controlBorder?: string;
  text?: string; muted?: string; success?: string; warning?: string; danger?: string; info?: string;
}
export interface ThemeOptions {
  theme?: Theme;
  /** Um destaque pronto, ou a cor da marca em #rrggbb: texto, hover e links saem dela, com contraste de leitura. Se `colors` traz painel próprio, em #rrggbb, a conta é sobre ele. */
  accent?: Accent | HexColor;
  density?: Density;
  /** Cantos: retos, suaves (padrão), redondos, ou o raio dos botões em px. Os outros raios acompanham. */
  shape?: Shape | number;
  /** O que flutua é de vidro (padrão) ou sólido. Quem pede menos transparência no sistema já recebe o sólido; Firefox e Safari ainda não avisam esse pedido, então vale oferecer a escolha. */
  material?: Material;
  /** `null` volta às do tema. Valem para o tema atual: troque junto com ele. */
  colors?: ThemeColors | null;
  /** Cores das séries dos gráficos, em ordem. `null` volta às do tema. */
  chart?: string[] | null;
  /** Família de letra, como em `font-family`. */
  font?: string | null;
}

const papeis: Record<keyof ThemeColors, string> = {
  background: "--g-bg", surface: "--g-surface", surfaceAlt: "--g-surface-2", border: "--g-border", controlBorder: "--g-control-border",
  text: "--g-text", muted: "--g-muted", success: "--g-success", warning: "--g-warning", danger: "--g-danger", info: "--g-info",
};
const series = [1, 2, 3, 4].map(n => `--pinga-series-${n}`);
const daMarca = ["--_g-marca", "--_g-marca-texto", "--_g-marca-passo", "--_g-marca-escuro", "--_g-marca-claro", "--g-danger-fill"];

/** Atributos e variáveis de cada opção. `undefined` em uma variável quer dizer apagar. */
export function traduzir({ theme, accent, density, shape, material, colors, chart, font }: ThemeOptions, paineis = [colors?.surface, colors?.background]) {
  const dados: Record<string, string> = {}, vars: Record<string, string | undefined> = {};
  if (theme) dados.theme = theme;
  if (density) dados.density = density;
  if (material) dados.material = material;
  if (accent) {
    for (const nome of daMarca) vars[nome] = undefined;
    if (accent.startsWith("#")) { dados.accent = "custom"; Object.assign(vars, marca(accent, paineis)); } else dados.accent = accent;
  }
  if (shape !== undefined) {
    dados.shape = typeof shape === "number" ? "custom" : shape;
    vars["--g-round"] = typeof shape === "number" ? String(Math.max(0, shape) / 12) : undefined;
  }
  if (colors !== undefined) for (const [papel, nome] of Object.entries(papeis)) vars[nome] = colors?.[papel as keyof ThemeColors];
  if (chart !== undefined) series.forEach((nome, i) => { vars[nome] = chart?.[i]; });
  if (font !== undefined) vars["--g-font"] = font ?? undefined;
  return { dados, vars };
}

/** O mesmo que `applyTheme`, para escrever no `<html>` já no servidor: `<html {...themeAttributes({ accent: "#ff5a00" })}>`. */
export function themeAttributes(options: ThemeOptions): { style: CSSProperties } & Record<`data-${string}`, string> {
  const { dados, vars } = traduzir(options);
  return {
    ...Object.fromEntries(Object.entries(dados).map(([nome, valor]) => [`data-${nome}`, valor])),
    style: Object.fromEntries(Object.entries(vars).filter(([, valor]) => valor !== undefined)) as CSSProperties,
  };
}

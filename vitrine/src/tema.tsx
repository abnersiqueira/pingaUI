import { applyTheme, type Accent, type Density, type Material, type Shape, type Theme, type ThemeOptions } from "pingaui";
import { useSyncExternalStore } from "react";
import { montar, type Cores, type Hex, type Lido } from "./marca";

export const destaques: { accent: Accent; nome: string; cor: string }[] = [
  { accent: "blue", nome: "Azul", cor: "#2067da" }, { accent: "neutral", nome: "Neutro", cor: "#a2a5aa" },
  { accent: "violet", nome: "Violeta", cor: "#7a48f0" }, { accent: "green", nome: "Verde", cor: "#0f8254" },
  { accent: "amber", nome: "Âmbar", cor: "#f5b83d" }, { accent: "orange", nome: "Laranja", cor: "#c44f08" },
  { accent: "coral", nome: "Coral", cor: "#d43f34" }, { accent: "rose", nome: "Rosa", cor: "#d02c80" },
];

// O <html> é a fonte: topo, página Tema e exemplos leem e escrevem no mesmo lugar.
const html = document.documentElement;
const observar = (mudou: () => void) => {
  const observador = new MutationObserver(mudou);
  observador.observe(html, { attributes: true, attributeFilter: ["data-theme", "data-accent", "data-density", "data-shape", "data-material", "style"] });
  return () => observador.disconnect();
};
/** Superfícies próprias, uma família para cada tema: as cores de `applyTheme` valem só para o tema atual. */
let familias: Record<Theme, Cores> | null = null;
/** Claro ou escuro, como estava antes da marca. */
let antes: Theme | null = null;

export function useTema() {
  useSyncExternalStore(observar, () => [html.dataset.theme, html.dataset.accent, html.dataset.density, html.dataset.shape, html.dataset.material, html.style.cssText].join("|"));
  const { theme: t, accent: a, density, shape: s, material } = html.dataset, marca = html.style.getPropertyValue("--_g-marca");
  const theme = (t ?? "dark") as Theme, accent = (a ?? "blue") as Accent;
  const shape: Shape | number = s === "custom" ? Math.round(Number(html.style.getPropertyValue("--g-round")) * 12) : ((s ?? "soft") as Shape);
  const opcoes = {
    theme, accent: marca ? (marca as Hex) : accent, shape, density: (density ?? "comfortable") as Density, material: (material ?? "glass") as Material,
    colors: familias?.[theme] ?? null, font: html.style.getPropertyValue("--g-font") || null,
  } satisfies ThemeOptions;
  // Fora de `opcoes`, uma cor ou um canto sob medida aparece como "custom".
  return { ...opcoes, accent, shape: (s ?? "soft") as Shape, marca: marca || "#2067da", opcoes };
}

export const trocarTema = (theme: Theme) => {
  // Escolha feita já com a marca: é ela que fica.
  if (antes) antes = theme;
  applyTheme(familias ? { theme, colors: familias[theme] } : { theme });
};
export const trocarFundo = (fundo: Hex) => vestir({ fundo });
/** Aplica o que foi lido da marca. O que não veio continua como está. */
export function vestir(lido: Lido, resto: ThemeOptions = {}) {
  const { opcoes, familias: novas } = montar(lido);
  antes ??= (html.dataset.theme ?? "dark") as Theme;
  if (novas) familias = novas;
  applyTheme({ ...(opcoes as ThemeOptions), ...resto });
}
export function despir() {
  familias = null;
  applyTheme({ theme: antes ?? ((html.dataset.theme ?? "dark") as Theme), accent: "blue", shape: "soft", density: "comfortable", material: "glass", colors: null, chart: null, font: null });
  antes = null;
}

export function SeletorDestaque() {
  const { accent } = useTema();
  return (
    <select className="seletor-destaque so-largo" aria-label="Cor de destaque" value={accent} onChange={e => applyTheme({ accent: e.target.value as Accent })}>
      {destaques.map(d => <option key={d.accent} value={d.accent}>{d.nome}</option>)}
      {(accent as string) === "custom" ? <option value="custom" disabled>Sua marca</option> : null}
    </select>
  );
}

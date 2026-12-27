// Trocar o tema da página
import { ThemeSwitch, applyTheme, type Theme } from "pingaui";
import { useState } from "react";

export default function Exemplo() {
  const [theme, setTheme] = useState<Theme>(document.documentElement.dataset.theme === "light" ? "light" : "dark");
  const trocar = (novo: Theme) => { applyTheme({ theme: novo }); setTheme(novo); };
  return <ThemeSwitch theme={theme} onThemeChange={trocar} variant="secondary" />;
}

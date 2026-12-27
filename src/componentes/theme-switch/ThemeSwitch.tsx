"use client";

import { Moon, Sun } from "lucide-react";
import { forwardRef } from "react";
import faces from "../../pecas/faces.module.css";
import { traco } from "../../pecas/icone";
import type { Theme } from "../../tema/applyTheme";
import { Button, type ButtonProps } from "../button/Button";
import styles from "./theme-switch.module.css";

export interface ThemeSwitchProps extends Omit<ButtonProps, "children" | "asChild" | "loading" | "showSpinner" | "onClick" | "aria-label"> {
  theme: Theme;
  onThemeChange: (theme: Theme) => void;
  /** Nome acessível. O padrão diz o tema que virá. */
  label?: string;
}

export const ThemeSwitch = forwardRef<HTMLButtonElement, ThemeSwitchProps>(function ThemeSwitch(
  { theme, onThemeChange, label, variant = "ghost", ...props }, ref,
) {
  const next = theme === "light" ? "dark" : "light";
  return (
    <Button
      {...props} ref={ref} variant={variant} iconOnly
      aria-label={label ?? (next === "light" ? "Usar tema claro" : "Usar tema escuro")}
      onClick={() => onThemeChange(next)}
    >
      <span className={faces.faces} data-reserve="" data-g-keep-motion="" aria-hidden="true">
        {([["light", Sun], ["dark", Moon]] as const).map(([name, Icon]) => (
          <span key={name} className={`${faces.face} ${styles.face}`} data-current={name === next || undefined}><Icon size={18} {...traco} /></span>
        ))}
      </span>
    </Button>
  );
});

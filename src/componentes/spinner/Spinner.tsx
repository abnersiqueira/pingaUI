import { forwardRef, type HTMLAttributes } from "react";
import leitor from "../../pecas/so-leitor.module.css";
import indicador from "../../pecas/indicador.module.css";
import styles from "./spinner.module.css";

export interface SpinnerProps extends Omit<HTMLAttributes<HTMLSpanElement>, "children"> {
  size?: "sm" | "md" | "lg";
  /** O que o leitor de tela ouve. Sem ele, o indicador é só decoração. */
  label?: string;
}

export const Spinner = forwardRef<HTMLSpanElement, SpinnerProps>(function Spinner({ size = "md", label, className, ...props }, ref) {
  return (
    <span ref={ref} className={[styles.spinner, styles[size], className].filter(Boolean).join(" ")} role={label ? "status" : undefined} aria-hidden={label ? undefined : true} {...props}>
      <span className={indicador.spinner} data-spinning="" aria-hidden="true" />
      {label ? <span className={leitor.srOnly}>{label}</span> : null}
    </span>
  );
});

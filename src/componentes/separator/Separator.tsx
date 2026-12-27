import { forwardRef, type HTMLAttributes } from "react";
import styles from "./separator.module.css";

export interface SeparatorProps extends HTMLAttributes<HTMLDivElement> {
  orientation?: "horizontal" | "vertical";
  /** `false` quando a divisão importa para quem ouve a página. Com texto no meio, é o texto que a diz. */
  decorative?: boolean;
}

export const Separator = forwardRef<HTMLDivElement, SeparatorProps>(function Separator(
  { orientation = "horizontal", decorative = true, className, children, ...props }, ref,
) {
  const papel = children ? {} : decorative ? { "aria-hidden": true } : { role: "separator", "aria-orientation": orientation };
  return (
    <div ref={ref} className={[styles.separator, className].filter(Boolean).join(" ")} data-orientation={orientation} {...papel} {...props}>
      {children ? <span className={styles.texto}>{children}</span> : null}
    </div>
  );
});

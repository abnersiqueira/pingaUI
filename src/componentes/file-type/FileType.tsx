import { forwardRef, type HTMLAttributes } from "react";
import { fileExtension, fileFamily } from "./familias";
import styles from "./file-type.module.css";

export interface FileTypeProps extends Omit<HTMLAttributes<HTMLSpanElement>, "children"> {
  /** Nome ou endereço do arquivo. */
  name?: string;
  /** A extensão, quando não há nome. Vence `name`. */
  extension?: string;
  size?: "sm" | "md" | "lg";
  /** Nome para o leitor de tela. Vazio quando o nome do arquivo já está escrito ao lado. */
  label?: string;
}

/** Uma folha com a extensão escrita. A cor da família só reforça. */
export const FileType = forwardRef<HTMLSpanElement, FileTypeProps>(function FileType({ name = "", extension, size = "md", label, className, ...props }, ref) {
  const arquivo = extension === undefined ? name : `a.${extension.replace(/^\./, "")}`;
  const sigla = fileExtension(arquivo).toUpperCase(), nome = label ?? `Arquivo ${sigla}`.trim();
  return (
    <span ref={ref} className={[styles.folha, styles[size], className].filter(Boolean).join(" ")} data-family={fileFamily(arquivo)} {...(nome ? { role: "img", "aria-label": nome } : { "aria-hidden": true })} {...props}>
      <span>{sigla.slice(0, 4)}</span>
    </span>
  );
});

"use client";

import { Search, X } from "lucide-react";
import { forwardRef, useRef, type InputHTMLAttributes } from "react";
import { juntar } from "../../pecas/aparencia";
import { Campo } from "../../pecas/Campo";
import fechar from "../../pecas/fechar.module.css";
import { traco } from "../../pecas/icone";
import { juntarRefs } from "../../pecas/juntarRefs";
import toque from "../../pecas/toque.module.css";
import styles from "./search-field.module.css";

export interface SearchFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
}

export const SearchField = forwardRef<HTMLInputElement, SearchFieldProps>(function SearchField({ onValueChange, onChange, className, ...props }, ref) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <Campo
      {...props} ref={juntarRefs(input, ref)} type="search" grupo classeDoInput={juntar(styles.busca, className)} onChange={event => { onChange?.(event); onValueChange(event.target.value); }}
      antes={<Search {...traco} size={16} className={styles.lupa} />}
      depois={<button type="button" className={juntar(fechar.fechar, toque.toque, styles.limpar)} hidden={!props.value || props.disabled || props.readOnly} aria-label="Limpar busca" onMouseDown={event => event.preventDefault()} onClick={() => { onValueChange(""); input.current?.focus(); }}><X {...traco} size={14} /></button>}
    />
  );
});

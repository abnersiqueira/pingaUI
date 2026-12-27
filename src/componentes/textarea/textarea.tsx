"use client";

import { forwardRef, useId, type TextareaHTMLAttributes } from "react";
import { juntar } from "../../pecas/aparencia";
import { Casca, descrito } from "../../pecas/Campo";
import campo from "../../pecas/campo.module.css";
import styles from "./textarea.module.css";

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  description?: string;
  error?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea({ label, description, error, id, className, rows = 4, "aria-describedby": describedBy, ...props }, ref) {
  const auto = useId(), meu = id ?? auto;
  return (
    <Casca id={meu} label={label} help={description} error={error} required={props.required}>
      <textarea {...props} ref={ref} id={meu} rows={rows} className={juntar(campo.input, styles.texto, className)} aria-invalid={error ? true : props["aria-invalid"]} aria-describedby={descrito(meu, { help: description, error }, describedBy)} />
    </Casca>
  );
});

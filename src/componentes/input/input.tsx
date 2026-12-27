"use client";

import { forwardRef, type InputHTMLAttributes } from "react";
import { Campo } from "../../pecas/Campo";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  description?: string;
  error?: string;
}

/** O Field com os nomes de propriedade desta família. */
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input({ description, className, ...props }, ref) {
  return <Campo {...props} ref={ref} help={description} classeDoInput={className} />;
});

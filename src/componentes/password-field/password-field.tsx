"use client";

import { forwardRef, useState, type InputHTMLAttributes } from "react";
import { Campo } from "../../pecas/Campo";
import { Olho } from "../../pecas/Olho";

export interface PasswordFieldMessages { showPassword: string; hidePassword: string }
export const defaultPasswordFieldMessages: PasswordFieldMessages = { showPassword: "Mostrar senha", hidePassword: "Ocultar senha" };

export interface PasswordFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: string;
  description?: string;
  messages?: Partial<PasswordFieldMessages>;
}

export const PasswordField = forwardRef<HTMLInputElement, PasswordFieldProps>(function PasswordField({ description, messages, className, ...props }, ref) {
  const [visivel, setVisivel] = useState(false), textos = { ...defaultPasswordFieldMessages, ...messages };
  return (
    <Campo
      {...props} ref={ref} type={visivel ? "text" : "password"} help={description} classeDoInput={className} grupo
      depois={<Olho visivel={visivel} aoMudar={setVisivel} rotulo={visivel ? textos.hidePassword : textos.showPassword} disabled={props.disabled} />}
    />
  );
});

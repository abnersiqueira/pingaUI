"use client";

import { forwardRef } from "react";
import { telefone } from "../../formatos/edicao/telefone";
import { CampoFormatado, detalhesDeTexto, type FormattedTextFieldProps } from "../../pecas/CampoFormatado";

export interface PhoneFieldProps extends FormattedTextFieldProps {}

const detalhes = detalhesDeTexto(telefone);

export const PhoneField = forwardRef<HTMLInputElement, PhoneFieldProps>(function PhoneField({ invalidMessage = "Telefone inválido. Confira o DDD e o número.", ...props }, ref) {
  return <CampoFormatado tipo="tel" autoComplete="tel" placeholder="(11) 90000-0000" {...props} formato={telefone} detalhes={detalhes} invalidMessage={invalidMessage} campoRef={ref} />;
});

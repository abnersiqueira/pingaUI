"use client";

import { forwardRef } from "react";
import { cpf } from "../../formatos/edicao/mascarados";
import { CampoFormatado, detalhesDeTexto, type FormattedTextFieldProps } from "../../pecas/CampoFormatado";

export interface CpfFieldProps extends FormattedTextFieldProps {}

const detalhes = detalhesDeTexto(cpf);

export const CpfField = forwardRef<HTMLInputElement, CpfFieldProps>(function CpfField({ invalidMessage = "CPF inválido. Confira os números.", ...props }, ref) {
  return <CampoFormatado inputMode="numeric" placeholder="000.000.000-00" {...props} formato={cpf} detalhes={detalhes} visto invalidMessage={invalidMessage} campoRef={ref} />;
});

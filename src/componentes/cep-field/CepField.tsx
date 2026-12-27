"use client";

import { forwardRef } from "react";
import { cep } from "../../formatos/edicao/mascarados";
import { CampoFormatado, detalhesDeTexto, type FormattedTextFieldProps } from "../../pecas/CampoFormatado";

export interface CepFieldProps extends FormattedTextFieldProps {}

const detalhes = detalhesDeTexto(cep);

export const CepField = forwardRef<HTMLInputElement, CepFieldProps>(function CepField({ invalidMessage = "CEP inválido. São 8 números.", ...props }, ref) {
  return <CampoFormatado inputMode="numeric" placeholder="00000-000" {...props} formato={cep} detalhes={detalhes} invalidMessage={invalidMessage} campoRef={ref} />;
});

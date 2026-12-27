"use client";

import { forwardRef } from "react";
import { cnpj } from "../../formatos/edicao/mascarados";
import { CampoFormatado, detalhesDeTexto, type FormattedTextFieldProps } from "../../pecas/CampoFormatado";

export interface CnpjFieldProps extends FormattedTextFieldProps {}

const detalhes = detalhesDeTexto(cnpj);

export const CnpjField = forwardRef<HTMLInputElement, CnpjFieldProps>(function CnpjField({ invalidMessage = "CNPJ inválido. Confira letras e números.", ...props }, ref) {
  return <CampoFormatado inputMode="text" autoCapitalize="characters" autoCorrect="off" spellCheck={false} placeholder="00.000.000/0000-00" {...props} formato={cnpj} detalhes={detalhes} visto invalidMessage={invalidMessage} campoRef={ref} />;
});

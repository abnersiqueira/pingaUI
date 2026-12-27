"use client";

import { forwardRef, useId } from "react";
import { reais } from "../../formatos/edicao/reais";
import { emCentavos, formatMoney } from "../../formatos/reais";
import { CampoFormatado, type FormattedFieldProps } from "../../pecas/CampoFormatado";
import styles from "../../pecas/campo.module.css";

export interface MoneyDetails {
  /** O valor com `R$`. */
  formatted: string;
  /** Inteiro, para somar sem erro de arredondamento. */
  cents: number | null;
}
export interface MoneyFieldProps extends FormattedFieldProps<number | null, MoneyDetails> {}

const detalhes = (value: number | null): MoneyDetails => ({ formatted: formatMoney(value), cents: emCentavos(value) });
const envio = (value: number | null) => value?.toFixed(2) ?? "";

export const MoneyField = forwardRef<HTMLInputElement, MoneyFieldProps>(function MoneyField({ "aria-describedby": describedBy, ...props }, ref) {
  const id = useId();
  return (
    <CampoFormatado
      inputMode="decimal"
      placeholder="0,00"
      {...props}
      aria-describedby={describedBy ? `${id} ${describedBy}` : id}
      antes={<span id={id} className={styles.antes}>R$</span>}
      formato={reais}
      detalhes={detalhes}
      envio={envio}
      campoRef={ref}
    />
  );
});

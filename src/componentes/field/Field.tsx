"use client";

import { forwardRef } from "react";
import { Campo, type FieldProps } from "../../pecas/Campo";

export type { FieldProps };

export const Field = forwardRef<HTMLInputElement, FieldProps>(function Field(props, ref) {
  return <Campo {...props} ref={ref} />;
});

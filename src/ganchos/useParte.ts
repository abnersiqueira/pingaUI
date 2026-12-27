import { useEffect, useState } from "react";

/** Baixa uma parte da peça só para quem a usa. Enquanto ela não chega, ou sem rede, a peça funciona sem ela. */
export function useParte<T>(precisa: boolean, baixar: () => Promise<T>): T | undefined {
  const [parte, setParte] = useState<T>();
  useEffect(() => { if (precisa) baixar().then(p => setParte(() => p), () => {}); }, [precisa, baixar]);
  return parte;
}

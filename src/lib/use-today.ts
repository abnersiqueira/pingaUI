"use client";

import { useEffect, useState } from "react";
import { inicioDoDia, mesmoDia, somarDias } from "../pecas/calendario";

/** O dia de hoje, no fuso de quem vê, trocado à meia-noite. `undefined` no servidor e até a página acordar: a hora do servidor é outra, e o texto dos dois não bateria. */
export function useToday(): Date | undefined {
  const [hoje, setHoje] = useState<Date>();
  useEffect(() => {
    let espera: ReturnType<typeof setTimeout>;
    const ver = () => {
      const agora = new Date();
      setHoje(antes => (mesmoDia(antes, agora) ? antes : inicioDoDia(agora)));
      clearTimeout(espera);
      espera = setTimeout(ver, +somarDias(inicioDoDia(agora), 1) - +agora + 50);
    };
    // Com o computador dormindo, a espera para: confere de novo quando a aba volta.
    const voltou = () => { if (!document.hidden) ver(); };
    ver();
    document.addEventListener("visibilitychange", voltou);
    return () => { clearTimeout(espera); document.removeEventListener("visibilitychange", voltou); };
  }, []);
  return hoje;
}

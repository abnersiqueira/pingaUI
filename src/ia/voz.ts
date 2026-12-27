import { createContext, useContext, useState } from "react";
import { useEvento } from "../ganchos/useEvento";

/** Quem já anuncia as novidades em volta. Com uma função, a peça de dentro fala por ela; com `true`, fica calada. Assim há uma região viva só, e o leitor de tela não ouve em dobro. */
export const VozContexto = createContext<boolean | ((texto: string) => void)>(false);

/** A voz de uma peça: `dizer` vai para quem está em volta ou, sem ninguém, para `fala`, que ela põe na própria região `status`. */
export function useVoz() {
  const calado = useContext(VozContexto), [fala, setFala] = useState("");
  const dizer = useEvento((texto: string) => {
    if (typeof calado === "function") calado(texto);
    // O espaço muda o texto quando a mesma frase se repete: sem mudança, o leitor não fala.
    else if (!calado) setFala(f => (f === texto ? texto + "\u00a0" : texto));
  });
  return { fala, dizer, calado };
}

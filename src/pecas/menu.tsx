import type { ReactNode } from "react";
import camada from "./camada.module.css";
import menu from "./menu.module.css";

/** Entrada e saída de quem nasce de um botão. O Radix espera a saída. */
export const nasce = `${camada.flutua} ${camada.espera}`;

/** Ícone e texto de uma linha. `reserva`: outra linha do menu tem ícone, e esta guarda o lugar. */
export const Linha = ({ icon, reserva, children }: { icon?: ReactNode; reserva?: boolean; children: ReactNode }) => <>
  {icon || reserva ? <span className={menu.icon} data-icone="" aria-hidden="true">{icon}</span> : null}
  <span className={menu.label}>{children}</span>
</>;

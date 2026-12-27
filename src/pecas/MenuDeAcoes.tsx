"use client";

import * as Radix from "@radix-ui/react-dropdown-menu";
import { Check } from "lucide-react";
import { forwardRef, Fragment, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { PingaLink } from "../lib/pinga-provider";
import { useCamada } from "../tema/PingaTheme";
import { juntar } from "./aparencia";
import { guardarDuploClique } from "./duploClique";
import { traco } from "./icone";
import { Linha, nasce } from "./menu";
import menu from "./menu.module.css";
import { DentroDoVidro, useVidro } from "./vidro";

export interface ItemDeMenu {
  id?: string;
  label: string;
  icon?: ReactNode;
  onSelect?: () => void;
  href?: string;
  disabled?: boolean;
  destructive?: boolean;
  /** Com ela, a linha marca e desmarca. */
  checked?: boolean;
  separatorBefore?: boolean;
  /** No fim da linha, como um atalho. */
  fim?: ReactNode;
}

/** As linhas de um menu do Radix. `reserva`: outra parte do mesmo menu tem ícone. */
export function Itens({ itens, reserva = itens.some(i => i.icon) }: { itens: readonly ItemDeMenu[]; reserva?: boolean }) {
  return itens.map((item, i) => {
    const comum = { className: menu.item, disabled: item.disabled, "data-tone": item.destructive ? "danger" : undefined, onSelect: () => { guardarDuploClique(window.event); item.onSelect?.(); } };
    const linha = <><Linha icon={item.icon} reserva={reserva}>{item.label}</Linha>{item.fim}</>;
    return (
      <Fragment key={item.id ?? i}>
        {item.separatorBefore ? <Radix.Separator className={menu.separator} /> : null}
        {item.checked !== undefined
          ? <Radix.CheckboxItem {...comum} checked={item.checked}>{linha}<Radix.ItemIndicator className={menu.end}><Check size={16} {...traco} /></Radix.ItemIndicator></Radix.CheckboxItem>
          : item.href && !item.disabled ? <Radix.Item {...comum} asChild><PingaLink href={item.href}>{linha}</PingaLink></Radix.Item>
          : <Radix.Item {...comum}>{linha}</Radix.Item>}
      </Fragment>
    );
  });
}

/** A caixa de vidro do menu, na camada do tema. `solto`: no lugar em que foi escrita. */
export const CaixaDeMenu = forwardRef<HTMLDivElement, ComponentPropsWithoutRef<typeof Radix.Content> & { solto?: boolean }>(function CaixaDeMenu({ solto, className, ...props }, ref) {
  const vidro = useVidro(), camada = useCamada();
  const caixa = <Radix.Content ref={ref} sideOffset={6} collisionPadding={12} loop {...vidro.atributos} {...props} className={juntar(vidro.classe, nasce, menu.menu, className)} />;
  return <DentroDoVidro>{solto ? caixa : <Radix.Portal container={camada}>{caixa}</Radix.Portal>}</DentroDoVidro>;
});

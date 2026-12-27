"use client";

import * as Radix from "@radix-ui/react-select";
import { Check, ChevronDown } from "lucide-react";
import { forwardRef, useId, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { juntar } from "../../pecas/aparencia";
import campo from "../../pecas/campo.module.css";
import { traco } from "../../pecas/icone";
import { Linha, nasce } from "../../pecas/menu";
import menu from "../../pecas/menu.module.css";
import seletor from "../../pecas/seletor.module.css";
import { DentroDoVidro, useVidro } from "../../pecas/vidro";
import { useCamada } from "../../tema/PingaTheme";
import styles from "./select.module.css";

export interface SelectProps extends Omit<ComponentPropsWithoutRef<typeof Radix.Root>, "children"> {
  label: string;
  description?: string;
  placeholder?: string;
  id?: string;
  className?: string;
  options: { value: string; label: string; icon?: ReactNode; disabled?: boolean }[];
}

export const Select = forwardRef<HTMLButtonElement, SelectProps>(function Select({ label, description, placeholder = "Selecione uma opção", id, className, options, ...props }, ref) {
  const auto = useId(), meu = id ?? auto, ajuda = `${meu}-description`, vidro = useVidro("regular"), camada = useCamada(), comIcone = options.some(o => o.icon);
  return (
    <div className={juntar(campo.field, className)}>
      <label className={campo.label} htmlFor={meu}>{label}</label>
      <Radix.Root {...props}>
        <Radix.Trigger ref={ref} id={meu} className={juntar(campo.input, seletor.gatilho)} aria-describedby={description ? ajuda : undefined}>
          <span className={seletor.texto}><Radix.Value placeholder={<span className={seletor.vazio}>{placeholder}</span>} /></span>
          <ChevronDown {...traco} size={16} className={seletor.seta} />
        </Radix.Trigger>
        <Radix.Portal container={camada}>
          <Radix.Content {...vidro.atributos} position="popper" sideOffset={6} collisionPadding={8} className={juntar(menu.menu, styles.lista, nasce, vidro.classe)}>
            <DentroDoVidro>
              <Radix.Viewport>
                {options.map(opcao => (
                  <Radix.Item key={opcao.value} value={opcao.value} disabled={opcao.disabled} textValue={opcao.label} className={juntar(menu.item, styles.linha)}>
                    <Linha icon={opcao.icon} reserva={comIcone}><Radix.ItemText>{opcao.label}</Radix.ItemText></Linha>
                    <Radix.ItemIndicator className={menu.end}><Check {...traco} size={16} /></Radix.ItemIndicator>
                  </Radix.Item>
                ))}
              </Radix.Viewport>
            </DentroDoVidro>
          </Radix.Content>
        </Radix.Portal>
      </Radix.Root>
      {description ? <span id={ajuda} className={campo.help}>{description}</span> : null}
    </div>
  );
});

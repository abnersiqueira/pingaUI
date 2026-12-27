"use client";

import * as Radix from "@radix-ui/react-dropdown-menu";
import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import gatilho from "../../pecas/gatilho.module.css";
import { traco } from "../../pecas/icone";
import { CaixaDeMenu, Itens } from "../../pecas/MenuDeAcoes";
import { Button } from "../button/Button";

export interface DropdownItem {
  label: string;
  onSelect?: () => void;
  disabled?: boolean;
  icon?: ReactNode;
  destructive?: boolean;
  /** Uma linha antes deste item. */
  separatorBefore?: boolean;
}
export interface DropdownMenuProps {
  /** Texto do botão. */
  label: string;
  items: DropdownItem[];
  icon?: ReactNode;
}

export function DropdownMenu({ label, items, icon }: DropdownMenuProps) {
  return (
    <Radix.Root>
      <Radix.Trigger asChild><Button variant="secondary" size="sm" className={gatilho.gatilho}>{icon}{label}<ChevronDown size={16} {...traco} className={gatilho.seta} /></Button></Radix.Trigger>
      <CaixaDeMenu align="end"><Itens itens={items} /></CaixaDeMenu>
    </Radix.Root>
  );
}

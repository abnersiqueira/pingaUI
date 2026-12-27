"use client";

import * as Radix from "@radix-ui/react-tooltip";
import type { ReactElement, ReactNode } from "react";
import { nasce } from "../../pecas/menu";
import { useCamada } from "../../tema/PingaTheme";
import styles from "./tooltip.module.css";

export interface TooltipProps {
  content: ReactNode;
  /** Um elemento só, que aceite foco. */
  children: ReactElement;
  side?: "top" | "bottom" | "left" | "right";
  disabled?: boolean;
}

export function Tooltip({ content, children, side = "top", disabled = false }: TooltipProps) {
  const camada = useCamada();
  return (
    <Radix.Provider delayDuration={400}>
      <Radix.Root open={disabled ? false : undefined}>
        <Radix.Trigger asChild>{children}</Radix.Trigger>
        <Radix.Portal container={camada}>
          <Radix.Content side={side} sideOffset={6} collisionPadding={8} className={`${nasce} ${styles.dica}`}>{content}</Radix.Content>
        </Radix.Portal>
      </Radix.Root>
    </Radix.Provider>
  );
}

export default Tooltip;

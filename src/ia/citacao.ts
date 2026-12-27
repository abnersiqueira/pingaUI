"use client";

import { createContext, type ReactNode } from "react";

/** Quem mostra a resposta escreve a citação `[1](#fonte-<id>)`; quem tem as fontes diz como ela aparece. Sem fonte, sai o texto. */
export const CitacaoContexto = createContext<((id: string, texto: string) => ReactNode) | null>(null);

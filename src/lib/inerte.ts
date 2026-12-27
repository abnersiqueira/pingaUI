import { version } from "react";

const novo = Number.parseInt(version) >= 19;

/** O React 18 só escreve `inert` com texto vazio; o 19, só com `true`. O tipo segue o do 19. */
export const inerte = (ligado: boolean | undefined) => (ligado ? (novo ? true : "") : undefined) as true | undefined;

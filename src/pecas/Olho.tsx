import { Eye, EyeOff } from "lucide-react";
import fechar from "./fechar.module.css";
import { traco } from "./icone";
import styles from "./olho.module.css";
import toque from "./toque.module.css";

/** Mostra e esconde a senha. O foco e o cursor ficam no campo. */
export function Olho({ visivel, aoMudar, rotulo, disabled }: { visivel: boolean; aoMudar: (visivel: boolean) => void; rotulo: string; disabled?: boolean }) {
  const Icone = visivel ? EyeOff : Eye;
  return <button type="button" className={`${fechar.fechar} ${toque.toque} ${styles.olho}`} aria-label={rotulo} disabled={disabled} onMouseDown={event => event.preventDefault()} onClick={() => aoMudar(!visivel)}><Icone {...traco} size={16} /></button>;
}

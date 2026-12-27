import { acharTrecho } from "./busca";
import styles from "./realce.module.css";

/** O texto com o trecho procurado em destaque. */
export function Realce({ texto, quer }: { texto: string; quer: string }) {
  const trecho = acharTrecho(texto, quer);
  return trecho ? <>{texto.slice(0, trecho[0])}<mark className={styles.realce}>{texto.slice(...trecho)}</mark>{texto.slice(trecho[1])}</> : <>{texto}</>;
}

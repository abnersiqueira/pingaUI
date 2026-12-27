import styles from "./reservado.module.css";

/** Um texto que muda sem o botão mudar de largura: `outros` são os que ele ainda pode mostrar. */
export const Reservado = ({ texto, outros = [] }: { texto: string; outros?: readonly string[] }) => outros.length ? (
  <span className={styles.reservado}>{texto}{outros.map(o => <span key={o} aria-hidden="true" data-largo={o} />)}</span>
) : <span>{texto}</span>;

"use client";

import leitor from "./so-leitor.module.css";
import styles from "./leitura.module.css";

const algarismos = Array.from({ length: 10 }, (_, n) => <i key={n}>{n}</i>);

/** Um valor em que só os algarismos que mudaram rolam. As casas contam da direita, para as unidades não trocarem de lugar. */
export function Leitura({ children, className }: { children: string; className?: string }) {
  const letras = [...children];
  return (
    <span className={className}>
      <span className={leitor.srOnly} data-texto="">{children}</span>
      <span className={styles.casas} aria-hidden="true">
        {letras.map((letra, i) => {
          const casa = letras.length - i;
          return letra >= "0" && letra <= "9"
            ? <span key={`n${casa}`} className={styles.casa} data-casa=""><span className={styles.rolo} style={{ transform: `translateY(${-Number(letra) * 10}%)` }}>{algarismos}</span></span>
            : <span key={`t${casa}`} className={styles.letra}>{letra}</span>;
        })}
      </span>
    </span>
  );
}

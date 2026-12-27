"use client";

import { Pause, Play } from "lucide-react";
import { useId, useState, type CSSProperties } from "react";
import { traco } from "../../pecas/icone";
import { Button } from "../button/Button";
import styles from "./logo-marquee.module.css";

export interface LogoMarqueeBrand {
  name: string;
  /** Endereço do símbolo de uma cor só. */
  icon?: string;
  /** A cor da marca, para pintar `icon`. */
  color?: string;
  /** Endereço do símbolo já colorido. */
  colorIcon?: string;
}
export type LogoMarqueeTone = "color" | "mono";
export interface LogoMarqueeProps {
  title?: string;
  description?: string;
  brands?: LogoMarqueeBrand[];
  tone?: LogoMarqueeTone;
}

const exampleBrands: LogoMarqueeBrand[] = ["Figma", "Linear", "Notion", "Slack", "GitHub", "Stripe", "Vercel"].map(name => ({ name }));

function Marca({ marca: { name, icon, color, colorIcon }, tone }: { marca: LogoMarqueeBrand; tone: LogoMarqueeTone }) {
  return (
    <li>
      {tone === "color" && colorIcon ? <img src={colorIcon} alt="" width={22} height={22} /> : icon ? <span className={styles.simbolo} style={{ "--_icone": `url("${encodeURI(icon).replaceAll('"', "%22")}")`, color: tone === "color" ? color : undefined } as CSSProperties} aria-hidden="true" /> : null}
      <span className={styles.nome}>{name}</span>
    </li>
  );
}

export function LogoMarquee({
  title = "Ferramentas conectadas",
  description = "Crie, converse e entregue com os aplicativos do dia a dia.",
  brands = exampleBrands,
  tone = "color",
}: LogoMarqueeProps) {
  const titulo = useId(), [parado, setParado] = useState(false);
  const lista = (copia: boolean) => <ul aria-hidden={copia || undefined}>{brands.map((b, i) => <Marca key={i} marca={b} tone={tone} />)}</ul>;
  return (
    <section className={styles.bloco} aria-labelledby={titulo}>
      <div className={styles.topo}>
        <h2 id={titulo}>{title}</h2>
        {description ? <p>{description}</p> : null}
        <Button variant="ghost" size="sm" iconOnly className={styles.pausa} aria-label={parado ? "Continuar o movimento" : "Parar o movimento"} onClick={() => setParado(!parado)}>{parado ? <Play size={16} {...traco} /> : <Pause size={16} {...traco} />}</Button>
      </div>
      <div className={styles.janela} data-parado={parado || undefined}>
        <div className={styles.esteira} style={{ "--_tempo": `${Math.max(12, brands.length * 4)}s` } as CSSProperties}>{lista(false)}{lista(true)}</div>
      </div>
    </section>
  );
}

export default LogoMarquee;

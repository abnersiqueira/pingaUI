import { useRef, useState, type Key, type ReactNode } from "react";
import { useIsoLayoutEffect } from "../ganchos/useIsoLayoutEffect";
import { inerte } from "../lib/inerte";
import { aoParar, ritmo } from "./ritmo";
import styles from "./troca.module.css";

/** Um conteúdo dá lugar ao outro quando `chave` muda, e a largura ou a altura acompanha. `seco`: o que sai deixa a página na hora. */
export function Troca({ chave, eixo = "width", seco, className, children }: { chave: Key; eixo?: "width" | "height"; seco?: boolean; className?: string; children: ReactNode }) {
  const caixa = useRef<HTMLSpanElement>(null), sai = useRef<HTMLSpanElement>(null), ultimo = useRef(children);
  const [v, setV] = useState<{ chave: Key; vez: number; velho?: ReactNode }>({ chave, vez: 0 });
  if (v.chave !== chave) setV({ chave, vez: v.vez + 1, velho: seco ? undefined : ultimo.current });
  useIsoLayoutEffect(() => { ultimo.current = children; });
  useIsoLayoutEffect(() => {
    const el = caixa.current!, velho = sai.current;
    if (!velho) return;
    const lado = eixo === "width" ? "offsetWidth" : "offsetHeight", tempo = ritmo(el, "--g-spring"), de = velho[lado], ate = el[lado];
    // Em tabela, uma coluna inteira mudando de largura chama atenção demais.
    if (el.animate && tempo.duration > 0 && de !== ate && !el.closest("[role=row]")) {
      el.dataset.moving = "";
      const a = el.animate({ [eixo]: [`${de}px`, `${ate}px`] }, tempo);
      a.onfinish = a.oncancel = () => { delete el.dataset.moving; };
    }
    return aoParar(velho, () => setV(a => ({ ...a, velho: undefined })));
  }, [v.vez, eixo]);
  return (
    <span ref={caixa} className={[styles.caixa, className].filter(Boolean).join(" ")} data-eixo={eixo}>
      <span key={v.vez} className={styles.fica} data-entra={v.vez ? "" : undefined}>{children}</span>
      {v.velho !== undefined ? <span ref={sai} className={styles.sai} aria-hidden="true" inert={inerte(true)}>{v.velho}</span> : null}
    </span>
  );
}

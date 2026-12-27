import { useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { useEsc } from "../ganchos/useEsc";
import { useIsoLayoutEffect } from "../ganchos/useIsoLayoutEffect";
import { juntar } from "./aparencia";
import { encaixar, limitar, porTecla, type Degraus } from "./degraus";
import styles from "./faixa.module.css";

export interface FaixaProps extends Degraus {
  /** Um botão por valor, em ordem crescente. */
  valores: readonly number[];
  mudar: (valores: number[]) => void;
  /** Ao soltar ou a cada tecla. */
  firmar: (valores: number[]) => void;
  /** Quem dá nome ao botão único. Com dois, `nomes`. */
  rotulo: string;
  nomes?: readonly string[];
  format: (valor: number) => string;
  largeStep?: number;
  /** A menor distância entre dois botões. */
  folga?: number;
  /** Onde soltar encaixa, quando é mais grosso que o passo. */
  aoSoltar?: (valor: number) => number;
  disabled?: boolean;
  /** Pontos no trilho. */
  marcas?: readonly number[];
  /** Traços no trilho: onde o valor estava. */
  tracos?: readonly number[];
  /** O valor em cima do botão enquanto ele anda. */
  balao?: boolean;
  /** Passar do fim estica o trilho. */
  elastica?: boolean;
  className?: string;
  /** Em cima do trilho, dentro da área que se arrasta. */
  children?: ReactNode;
}

interface Gesto { id: number; i: number; desvio: number; de: readonly number[]; mudou: boolean }

/** O trilho e os botões de um controle deslizante. Os lugares são frações em CSS: a peça muda de largura sem medir nada. */
export function Faixa({ valores, mudar, firmar, rotulo, nomes, format, min, max, step, largeStep, folga = 0, aoSoltar, disabled, marcas = [], tracos = [], balao, elastica, className, children }: FaixaProps) {
  const pista = useRef<HTMLDivElement>(null), trilho = useRef<HTMLDivElement>(null), gesto = useRef<Gesto | null>(null), atual = useRef(valores);
  const [pega, setPega] = useState<number | null>(null), degraus = { min, max, step };
  useIsoLayoutEffect(() => { atual.current = valores; });
  const fracao = (v: number) => max > min ? limitar((v - min) / (max - min), 0, 1) : 0, em = (v: number) => ({ "--_em": fracao(v) }) as CSSProperties;
  const limites = (i: number, todos: readonly number[]) => [i ? todos[i - 1]! + folga : min, i < todos.length - 1 ? todos[i + 1]! - folga : max] as const;

  const por = (i: number, v: number, de = atual.current) => {
    const valor = limitar(v, ...limites(i, de));
    if (valor === de[i]) return false;
    const novos = de.map((x, j) => j === i ? valor : x);
    atual.current = novos;
    mudar(novos);
    return true;
  };
  const esticar = (px: number, largura: number) => {
    const el = pista.current!, quanto = Math.sign(px) * 22 * (1 - Math.exp(-Math.abs(px) / 90));
    el.style.setProperty("--_puxa", `${quanto}px`);
    el.style.setProperty("--_largo", String(1 + Math.abs(quanto) / largura));
    el.style.setProperty("--_fino", String(1 - Math.abs(quanto) / 70));
    el.dataset.estica = quanto < 0 ? "esquerda" : "direita";
  };
  const seguir = (event: PointerEvent) => {
    const g = gesto.current!, r = trilho.current!.getBoundingClientRect(), largura = r.width || 1, px = event.clientX - g.desvio - r.left;
    const parte = getComputedStyle(trilho.current!).direction === "rtl" ? 1 - px / largura : px / largura, v = encaixar(min + parte * (max - min), degraus);
    // Dois botões no mesmo lugar: quem anda é o que tem para onde ir.
    if (!g.mudou && g.de.length > 1 && g.de[1]! - g.de[0]! <= folga && v !== g.de[g.i]) { g.i = v > g.de[0]! ? 1 : 0; setPega(g.i); }
    if (por(g.i, v)) g.mudou = true;
    if (elastica) esticar(px < 0 ? px : Math.max(0, px - largura), largura);
  };
  const largar = () => {
    gesto.current = null;
    setPega(null);
    for (const nome of ["--_puxa", "--_largo", "--_fino"]) pista.current!.style.removeProperty(nome);
  };
  const desistir = () => {
    const g = gesto.current;
    if (!g) return;
    largar();
    if (g.mudou) { atual.current = g.de; mudar([...g.de]); }
  };
  useEsc(pega !== null, desistir);

  return (
    <div
      ref={pista} data-slider="" className={juntar(styles.pista, elastica && styles.elastica, className)} data-pega={pega ?? undefined} data-disabled={disabled || undefined}
      // O trilho não aceita foco: sem isto, tocar nele tiraria o foco do botão.
      onMouseDown={event => event.preventDefault()}
      onPointerDown={event => {
        if (disabled || event.button || !event.isPrimary || gesto.current) return;
        const r = trilho.current!.getBoundingClientRect(), botoes = [...event.currentTarget.querySelectorAll<HTMLElement>("[role=slider]")];
        const meio = (el: Element) => { const { left, width } = el.getBoundingClientRect(); return left + width / 2; };
        const tocado = botoes.findIndex(b => b.contains(event.target as Node)), longe = botoes.map(b => Math.abs(meio(b) - event.clientX));
        const i = tocado >= 0 ? tocado : longe.indexOf(Math.min(...longe));
        gesto.current = { id: event.pointerId, i, desvio: tocado >= 0 && r.width ? event.clientX - meio(botoes[i]!) : 0, de: valores, mudou: false };
        event.currentTarget.setPointerCapture?.(event.pointerId);
        botoes[i]!.focus({ preventScroll: true });
        setPega(i);
        if (tocado < 0) seguir(event);
      }}
      onPointerMove={event => { if (gesto.current?.id === event.pointerId) seguir(event); }}
      onPointerUp={event => {
        const g = gesto.current;
        if (g?.id !== event.pointerId) return;
        if (aoSoltar) por(g.i, encaixar(aoSoltar(atual.current[g.i]!), degraus));
        largar();
        firmar([...atual.current]);
      }}
      onPointerCancel={event => { if (gesto.current?.id === event.pointerId) desistir(); }}
    >
      {children}
      <div ref={trilho} className={styles.trilho}>
        <div className={styles.barra} style={{ "--_a": valores.length > 1 ? fracao(valores[0]!) : 0, "--_b": fracao(valores.at(-1)!) } as CSSProperties}><span className={styles.cheio} /></div>
        {/* Nas pontas, o fim do trilho já diz. */}
        {marcas.filter(v => v > min && v < max).map(v => <span key={v} data-marca="" className={styles.marca} style={em(v)} data-on={(valores.length > 1 ? v >= valores[0]! : true) && v <= valores.at(-1)! ? "" : undefined} />)}
        {tracos.map((v, i) => <span key={i} data-marca="" className={styles.traco} style={em(v)} />)}
        {valores.map((v, i) => {
          const [de, ate] = limites(i, valores);
          return (
            <div
              key={i} role="slider" className={styles.botao} style={em(v)} tabIndex={disabled ? -1 : 0} data-pega={pega === i || undefined}
              {...(nomes ? { "aria-label": nomes[i] } : { "aria-labelledby": rotulo })} aria-valuemin={de} aria-valuemax={ate} aria-valuenow={v} aria-valuetext={format(v)} aria-orientation="horizontal" aria-disabled={disabled || undefined}
              onKeyDown={event => {
                const novo = event.ctrlKey || event.metaKey || event.altKey || disabled ? undefined : porTecla(event.key, v, degraus, largeStep);
                if (novo === undefined) return;
                event.preventDefault();
                if (por(i, novo, valores)) firmar([...atual.current]);
              }}
            >
              {balao ? <span className={styles.balao} aria-hidden="true">{format(v)}</span> : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

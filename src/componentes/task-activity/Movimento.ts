import { Component, type RefObject } from "react";
import { deslizar } from "../../pecas/deslizar";
import { ritmo } from "../../pecas/ritmo";

const lados = ["top", "right", "bottom", "left"] as const;
/** Para dentro da caixa é positivo nos quatro lados, como em `inset`. */
const sentido = (lado: typeof lados[number]) => (lado === "right" || lado === "bottom" ? -1 : 1);

interface Props {
  caixa: RefObject<HTMLElement | null>;
  palco: RefObject<HTMLElement | null>;
  lista: RefObject<HTMLElement | null>;
  /** Muda quando a forma da peça pode mudar. Uma porcentagem nova não entra aqui: medir custa caro. */
  chave: string;
  aberto: boolean;
  /** O ponteiro ou o foco está na peça: as linhas ficam no lugar. */
  emUso: () => boolean;
  /** Estas linhas saíram de onde estavam. */
  aoAndar: (ids: string[]) => void;
}
interface Antes { bordas: number[] | null; linhas: Map<HTMLElement, number> }

/**
 * O tamanho novo vale na hora; só o desenho do vidro e o recorte do conteúdo andam até ele, de onde estão. Nada é esticado.
 * É uma classe porque só getSnapshotBeforeUpdate vê a tela de antes, inclusive no meio de outra mudança.
 */
export class Movimento extends Component<Props> {
  vivas: Animation[] = [];

  bordas() {
    const no = this.props.caixa.current;
    if (!no) return null;
    const r = no.getBoundingClientRect(), falta = getComputedStyle(no, "::before");
    return lados.map(l => r[l] * sentido(l) + (parseFloat(falta[l]) || 0));
  }
  /** Distância de cada linha até o pé da lista, que não sai do lugar. */
  linhas() {
    const ul = this.props.lista.current;
    return new Map((ul ? [...ul.children] as HTMLElement[] : []).map(li => [li, li.offsetTop + li.offsetHeight - ul!.scrollTop - ul!.clientHeight]));
  }

  override getSnapshotBeforeUpdate(antes: Props): Antes | null {
    return antes.chave === this.props.chave ? null : { bordas: this.bordas(), linhas: this.linhas() };
  }

  override componentDidUpdate(antes: Props, _estado: unknown, foto: Antes | null) {
    if (!foto) return;
    const { caixa, palco, lista, aberto, emUso, aoAndar } = this.props, no = caixa.current, ul = lista.current;
    this.vivas.forEach(a => a.cancel());
    this.vivas = [];
    const ate = this.bordas(), tempo = no && ritmo(no, antes.aberto === aberto ? "--g-spring-slow" : "--g-spring");
    if (no?.animate && ate && foto.bordas && tempo!.duration > 0) {
      const falta = foto.bordas.map((v, i) => v - ate[i]!), raio = getComputedStyle(no).borderTopLeftRadius, recorte = (v: number[]) => `inset(${v.map(n => `${n}px`).join(" ")} round ${raio})`;
      if (falta.some(v => Math.abs(v) >= 0.5)) this.vivas = [
        no.animate(Object.fromEntries(lados.map((l, i) => [l, [`${falta[i]}px`, "0px"]])), { ...tempo!, pseudoElement: "::before" }),
        palco.current!.animate({ clipPath: [recorte(falta), recorte([0, 0, 0, 0])] }, tempo!),
      ];
    }
    if (!ul) return;
    let agora = this.linhas();
    // Numa lista que rola, quem está lendo não vê nada andar.
    const fica = [...agora.keys()].find(li => foto.linhas.has(li));
    if (fica && (ul.scrollTop > 0 || emUso())) { ul.scrollTop += agora.get(fica)! - foto.linhas.get(fica)!; agora = this.linhas(); }
    const andaram = [...agora].map(([li, y]): [HTMLElement, number] => [li, (foto.linhas.get(li) ?? y) - y]).filter(([, y]) => Math.abs(y) >= 1);
    if (!andaram.length) return;
    aoAndar(andaram.map(([li]) => li.dataset.id!));
    const [primeira] = deslizar(andaram);
    if (!primeira || ul.scrollHeight > ul.clientHeight) return;
    // Sem o que rolar, a lista não pode cortar as linhas que ainda vêm de cima.
    ul.style.overflow = "visible";
    const soltar = () => { ul.style.overflow = ""; };
    primeira.finished.then(soltar, soltar);
  }

  override render() { return null; }
}

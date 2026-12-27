import { Component, type ReactNode, type RefObject } from "react";
import { ritmo } from "./ritmo";

interface Props { node: RefObject<HTMLElement | null>; texto: unknown; eixo?: "width" | "height"; children: ReactNode }

/**
 * Quando `texto` muda, leva a largura (ou a altura) do elemento da atual até a nova; em repouso ela volta a ser automática.
 * É uma classe porque só getSnapshotBeforeUpdate lê a tela entre a renderização e a gravação.
 */
export class Moldura extends Component<Props> {
  animation?: Animation;

  get eixo() { return this.props.eixo ?? "width"; }
  medida(node: Element) { return parseFloat(getComputedStyle(node)[this.eixo]); }

  override getSnapshotBeforeUpdate(antes: Props) {
    const node = this.props.node.current;
    // No meio de uma animação, esta é a medida do instante: a próxima parte daqui.
    return node && antes.texto !== this.props.texto ? this.medida(node) : null;
  }

  override componentDidUpdate(_props: Props, _state: unknown, de: number | null) {
    const node = this.props.node.current;
    if (de === null || !node?.animate) return;
    this.animation?.cancel();
    delete node.dataset.moving;
    const tempo = ritmo(node, "--g-spring-slow"), para = this.medida(node);
    if (!(tempo.duration > 0) || Math.abs(para - de) < 1) return;
    const conteudo = node.firstElementChild as HTMLElement | null, altura = conteudo?.offsetHeight;
    // data-moving põe o texto em uma linha. Se isso muda a altura, ele não cabia em uma, e a troca é seca.
    node.dataset.moving = "";
    if (this.eixo === "width" && conteudo?.offsetHeight !== altura) { delete node.dataset.moving; return; }
    const animation = node.animate({ [this.eixo]: [`${de}px`, `${para}px`] }, tempo);
    animation.onfinish = () => { delete node.dataset.moving; };
    this.animation = animation;
  }

  override render() { return this.props.children; }
}

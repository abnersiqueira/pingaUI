import { useRef } from "react";
import { useIsoLayoutEffect } from "../ganchos/useIsoLayoutEffect";
import styles from "./numero.module.css";
import { ritmo } from "./ritmo";

const digito = /\d/;
const criar = (pai: Element, nome: "camada" | "coluna" | "entra" | "sai" | "resto", texto = "") => {
  const node = document.createElement("span");
  node.className = styles[nome]!;
  node.dataset[nome] = "";
  node.textContent = texto;
  return pai.appendChild(node);
};

/**
 * Rola os dígitos que mudaram, sem passar pelos do meio. Parado, é texto comum: dá para selecionar, copiar e achar.
 * A camada do giro é montada fora do React e fica por cima do texto final, que já está na página para o leitor de tela.
 */
export function Numero({ texto, valor }: { texto: string; valor: number }) {
  const caixa = useRef<HTMLSpanElement>(null), antes = useRef({ texto, valor }), largura = useRef<Animation>(undefined);
  useIsoLayoutEffect(() => {
    const node = caixa.current!, de = antes.current;
    antes.current = { texto, valor };
    if (de.texto === texto || !node.animate) return;
    const frase = node.firstElementChild!, letras = frase.firstChild as Text;
    const medir = () => ({ px: parseFloat(getComputedStyle(node).width), linhas: frase.getClientRects().length });
    const velha = node.querySelector("[data-camada]"), onde = new Map<number, { translate: string; opacity: string }>();
    let inicio;
    if (velha) {
      // Interrompido: a largura e cada dígito partem de onde estão.
      inicio = medir();
      [...velha.querySelectorAll("[data-coluna]")].reverse().forEach((coluna, casa) => {
        const { translate, opacity } = getComputedStyle(coluna.querySelector("[data-entra]")!);
        onde.set(casa, { translate, opacity });
      });
      largura.current?.cancel();
      velha.remove();
      delete node.dataset.moving;
    } else {
      letras.data = de.texto;
      inicio = medir();
      letras.data = texto;
    }
    const fim = medir(), tempo = ritmo(node, "--g-spring-slow");
    if (!(tempo.duration > 0)) {
      const { duration } = ritmo(node, "--g-fast");
      if (duration > 0) frase.animate({ opacity: [0, 1] }, duration);
      return;
    }
    // Quebrado em duas linhas, os dígitos não ficam alinhados pela direita: a troca é seca.
    if (inicio.linhas > 1 || fim.linhas > 1) return;

    const velhos = [...de.texto], novos = [...texto], passo = valor < de.valor ? -100 : 100;
    const camada = criar(node, "camada");
    camada.setAttribute("aria-hidden", "true");
    if (velhos.length > novos.length) criar(camada, "resto", velhos.slice(0, velhos.length - novos.length).join("")).animate({ opacity: [1, 0] }, tempo);
    novos.forEach((novo, i) => {
      const casa = novos.length - 1 - i, velho = velhos[velhos.length - 1 - casa];
      const coluna = criar(camada, "coluna"), entra = criar(coluna, "entra", novo), estava = onde.get(casa) ?? { translate: "0 0", opacity: "1" };
      if (novo === velho) return;
      const gira = velho !== undefined && digito.test(novo) && digito.test(velho);
      entra.animate({ opacity: [0, 1], ...(gira && { translate: [`0 ${passo}%`, "0 0"] }) }, tempo);
      if (velho !== undefined) criar(coluna, "sai", velho).animate({ opacity: [estava.opacity, "0"], ...(gira && { translate: [estava.translate, `0 ${-passo}%`] }) }, tempo);
    });
    node.dataset.moving = "";
    largura.current = node.animate({ width: [`${inicio.px}px`, `${fim.px}px`] }, tempo);
    largura.current.onfinish = () => { camada.remove(); delete node.dataset.moving; };
  }, [texto, valor]);
  return <span ref={caixa} className={styles.caixa}><span>{texto}</span></span>;
}

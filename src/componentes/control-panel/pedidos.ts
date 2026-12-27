import { useEffect, useSyncExternalStore } from "react";
import { useEvento } from "../../ganchos/useEvento";
import { mensagemDaFalha } from "../../pecas/falha";
import { usePainel } from "./contexto";

/** O que uma linha mostra no lugar do valor de quem usa. */
interface Pedido {
  mostra?: { valor: unknown };
  /** O valor de quem usa quando a resposta chegou. Se ele muda depois, é ele que vale. */
  de?: unknown;
  enviando?: boolean;
  /** Escolhido enquanto o anterior ainda está no servidor. */
  proximo?: { valor: unknown };
  /** A espera passou de 150 ms e merece ser dita. */
  lento?: boolean;
  motivo?: string;
}
const parado: Pedido = {};
const AVISAR = 150, MINIMO = 400;

/** Mora no painel, e não na linha: fechar o painel ou trocar de seção desmonta a linha, e a resposta ainda vem. */
export class Pedidos {
  private linhas = new Map<string, Pedido>();
  private ouvintes = new Set<() => void>();
  ouvir = (fn: () => void) => { this.ouvintes.add(fn); return () => { this.ouvintes.delete(fn); }; };
  ler = (linha: string) => this.linhas.get(linha) ?? parado;
  mudar(linha: string, pedido: Pedido) { this.linhas.set(linha, pedido); this.ouvintes.forEach(fn => fn()); }
  /** O painel fechou: os motivos já foram lidos. */
  esquecer() { this.linhas.forEach((p, linha) => { if (p.motivo) this.mudar(linha, { ...p, motivo: undefined }); }); }
}

/**
 * O valor novo aparece na hora. Se `aplicar` devolve uma promessa, a linha diz que está aplicando; se ela falha, volta ao valor anterior, com o motivo.
 * Um pedido por vez: do que a pessoa muda enquanto espera, só o último é enviado. `null`: misto.
 */
export function useValor<T>(linha: string, nome: string, valor: T | null, aplicar?: (valor: T) => unknown, aoVoltar?: (valor: T) => void) {
  const { pedidos, labels, avisar } = usePainel();
  const p = useSyncExternalStore(pedidos.ouvir, () => pedidos.ler(linha), () => parado);
  const vale = p.enviando || Object.is(p.de, valor), mostrado = vale && p.mostra ? p.mostra.valor as T | null : valor;
  // O valor de quem usa mudou depois da resposta: o guardado não vale mais, nem se ele voltar ao que era.
  useEffect(() => { if (p !== parado && !p.enviando && !vale) pedidos.mudar(linha, parado); }, [p, vale, linha, pedidos]);
  const enviar = useEvento((v: T) => aplicar?.(v)), atual = useEvento(() => valor), voltar = useEvento((v: T) => aoVoltar?.(v));

  /** `base`: para onde voltar se falhar. */
  const pedir = async (novo: T, base = mostrado) => {
    const mudar = (pedido: Pedido) => pedidos.mudar(linha, pedido), antes = pedidos.ler(linha);
    if (antes.enviando) { mudar({ ...antes, mostra: { valor: novo }, proximo: { valor: novo } }); return; }
    let resposta = enviar(novo) as Promise<unknown> | undefined;
    if (typeof resposta?.then !== "function") { mudar(parado); return; }
    mudar({ mostra: { valor: novo }, enviando: true });
    let desde = 0, motivo: string | undefined;
    const relogio = setTimeout(() => { desde = performance.now(); mudar({ ...pedidos.ler(linha), lento: true }); }, AVISAR);
    for (;;) {
      try { await resposta; base = novo; motivo = undefined; } catch (erro) { motivo = mensagemDaFalha(erro, labels.retry); }
      // Um "Aplicando…" que pisca não se lê.
      if (desde) await new Promise(fim => setTimeout(fim, desde + MINIMO - performance.now()));
      const { proximo, ...resto } = pedidos.ler(linha);
      if (!proximo) break;
      // A pessoa já desfez o que falhou, ou voltou ao que vale.
      if (Object.is(proximo.valor, base)) { motivo = undefined; break; }
      mudar(resto);
      resposta = enviar(novo = proximo.valor as T) as Promise<unknown>;
    }
    clearTimeout(relogio);
    mudar({ mostra: { valor: base }, de: atual(), motivo });
    if (!motivo) return;
    if (base !== null) voltar(base);
    avisar(`${nome}: ${labels.failed} ${motivo}`);
  };
  return { mostrado, pedir, lento: p.lento, motivo: vale ? p.motivo : undefined };
}

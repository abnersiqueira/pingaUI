"use client";

import { isValidElement, useMemo } from "react";
import { juntar } from "../../pecas/aparencia";
import type { Textos } from "./tipos";
import styles from "./trace.module.css";

/** Acima disto a tela trava ao abrir: 1 MB de texto leva 0,6 s, e 3 s em máquina lenta. */
const LIMITE = 20_000;
// Sem ponto de milhar: 1042 costuma ser um código.
const numero = new Intl.NumberFormat("pt-BR", { useGrouping: false, maximumFractionDigits: 20 });

function escrever(valor: unknown) {
  if (typeof valor === "string") return valor;
  try { return JSON.stringify(valor, null, 2) ?? String(valor); } catch { return String(valor); }
}
/** Poucos campos, sem nada dentro: dá para ler sem chaves nem aspas. */
function campos(valor: unknown) {
  if (typeof valor !== "object" || !valor || Array.isArray(valor)) return null;
  const pares = Object.entries(valor);
  return pares.length && pares.length <= 12 && pares.every(([, v]) => v === null || typeof v === "number" || typeof v === "boolean" || (typeof v === "string" && v.length <= 200)) ? pares as [string, string | number | boolean | null][] : null;
}

/** O que a ferramenta recebeu ou devolveu. É montado só ao abrir, porque o texto pode ser grande. */
export function Valor({ valor, nome, textos: t, className }: { valor: unknown; nome: string; textos: Textos; className?: string }) {
  const elemento = isValidElement(valor);
  const [pares, texto] = useMemo(() => { const c = elemento ? null : campos(valor); return [c, elemento || c ? "" : escrever(valor)]; }, [valor, elemento]);
  // Só o que rola precisa entrar no Tab.
  const rola = texto.length > 400 || texto.split("\n", 13).length > 12;
  const ler = (v: string | number | boolean | null) => v === null || v === "" ? t.empty : typeof v === "boolean" ? (v ? t.yes : t.no) : typeof v === "number" ? numero.format(v) : v;
  return (
    <div className={juntar(styles.dados, className)}>
      <div className={styles.rotulo}>{nome}</div>
      {elemento ? valor : pares ? (
        <dl>{pares.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{ler(v)}</dd></div>)}</dl>
      ) : (
        <>
          <pre data-texto={typeof valor === "string" || undefined} {...(rola ? { tabIndex: 0, role: "group", "aria-label": nome, "data-rola": "" } : null)}>{texto.slice(0, LIMITE)}</pre>
          {texto.length > LIMITE ? <div className={styles.rotulo}>{t.truncated}</div> : null}
        </>
      )}
    </div>
  );
}

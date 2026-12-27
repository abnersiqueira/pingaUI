"use client";

import { forwardRef, useId, useImperativeHandle, useMemo, useRef, useState } from "react";
import { useGuardarFoco } from "../../ganchos/useGuardarFoco";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { CitacaoContexto } from "../../ia/citacao";
import { juntar } from "../../pecas/aparencia";
import painel from "../../pecas/painel.module.css";
import { Citation } from "./Citation";
import { Fonte } from "./Fonte";
import { criarMesa, FontesContexto, type Fontes, type Item } from "./mesa";
import { Painel } from "./Painel";
import type { SourcesLabels, SourcesProps } from "./tipos";
import styles from "./sources.module.css";

export type { Source, SourcesLabels, SourcesPart, SourcesProps, SourceStatus } from "./tipos";

const textosPadrao: SourcesLabels = {
  ready: "Disponível", loading: "Buscando a fonte…", forbidden: "Sem acesso", unavailable: "Fora do ar", outdated: "Desatualizada",
  sources: "Fontes", close: "Fechar", newTab: "abre em outra aba", more: n => `Ver mais ${n}`, less: "Ver menos",
  citation: (texto, nomes) => `${texto}, ${nomes.length > 1 ? "fontes" : "fonte"}: ${nomes.join("; ")}`,
};

const iguais = (a: object, b: object) => {
  const chaves = Object.keys(a) as (keyof typeof a)[];
  return chaves.length === Object.keys(b).length && chaves.every(c => a[c] === b[c]);
};
const mesmosItens = (a: Item[], b: Item[]) => a.length === b.length && a.every((x, i) => x.text === b[i]!.text && iguais(x.source, b[i]!.source));
/** Guarda o objeto anterior enquanto o conteúdo for igual: o que é escrito na hora não redesenha as citações a cada pedaço da resposta. */
function useEstavel<T extends object>(valor: T, mesmo: (a: T, b: T) => boolean): T {
  const guardado = useRef(valor);
  if (!mesmo(guardado.current, valor)) guardado.current = valor;
  return guardado.current;
}

export const Sources = forwardRef<HTMLDivElement, SourcesProps>(function Sources(
  { sources, children, citationFormat = "number", groupCitations = true, list = true, max = 5, renderSource, onOpen, appearance = "flat", labels, classNames, className, ...props },
  ref,
) {
  const raiz = useRef<HTMLDivElement>(null), titulo = useId(), [mesa] = useState(criarMesa), [todas, setTodas] = useState(false);
  useImperativeHandle(ref, () => raiz.current!, []);
  useGuardarFoco(raiz);

  const unicas = sources.filter((s, i) => sources.findIndex(x => x.id === s.id) === i);
  const lista = useEstavel(unicas.map((source, i): Item => ({
    source, number: i + 1, text: citationFormat === "number" ? `${i + 1}` : citationFormat === "name" ? source.shortTitle ?? source.title : citationFormat(source, i + 1),
  })), mesmosItens);
  const textos = useEstavel<SourcesLabels>({ ...textosPadrao, ...labels }, iguais), classes = useEstavel(classNames ?? {}, iguais), numeros = citationFormat !== "name";
  const fontes = useMemo<Fontes>(() => ({ mesa, itens: new Map(lista.map(i => [i.source.id, i])), textos, classes, numeros }), [mesa, lista, textos, classes, numeros]);
  // Muda só quando uma fonte entra ou sai: a resposta não é refeita porque uma situação mudou.
  const ids = JSON.stringify(unicas.map(s => s.id));
  const citar = useMemo(() => { const ha = new Set<string>(JSON.parse(ids)); return (id: string, texto: string) => ha.has(id) ? <Citation sourceId={id}>{texto}</Citation> : texto; }, [ids]);

  // Sem lista de dependências: a cada pedaço da resposta, uma citação pode ter ganhado vizinha.
  useIsoLayoutEffect(() => mesa.agrupar(groupCitations));

  const desenho = { fontes, renderSource, onOpen }, sobram = lista.length - max;
  return (
    <div tabIndex={-1} {...props} ref={raiz} className={juntar(styles.raiz, className)}>
      <FontesContexto.Provider value={fontes}>
        <CitacaoContexto.Provider value={citar}>
          {children === undefined ? null : <div className={classes.content}>{children}</div>}
        </CitacaoContexto.Provider>
      </FontesContexto.Provider>
      {list && lista.length ? (
        <div className={juntar(painel.painel, styles.lista, classes.list)} data-appearance={appearance}>
          <div id={titulo} className={styles.rotulo}>{textos.sources}</div>
          <ol role="list" aria-labelledby={titulo}>
            {(todas ? lista : lista.slice(0, max)).map(item => <li key={item.source.id}><Fonte {...desenho} item={item} place="list" /></li>)}
          </ol>
          {sobram > 0 ? <button type="button" className={juntar(styles.mais, classes.more)} aria-expanded={todas} onClick={() => setTodas(!todas)}>{todas ? textos.less : textos.more(sobram)}</button> : null}
        </div>
      ) : null}
      <Painel {...desenho} raiz={raiz} />
    </div>
  );
});
